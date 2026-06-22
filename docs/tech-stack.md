# Doctor_Child — Tech Stack & Architecture

A backend API for a **pediatric health platform** whose defining feature is an
**AI-to-Doctor escalation system**: a child's growth/health is managed by an AI
guidance engine until clinical thresholds are met, at which point the case
escalates to a human physician.

---

## Tech Stack

| Layer | Choice |
|---|---|
| Runtime / Language | Node.js + **TypeScript** (strict mode, ES2020, CommonJS) |
| Web framework | **Express 4** (+ `express-async-errors`, `cors`) |
| ORM / DB | **Prisma 5** → **PostgreSQL** |
| Auth | **JWT** (`jsonwebtoken`), passwords via `bcryptjs` |
| Validation | **Zod** (per-route schemas) |
| Dev tooling | `ts-node-dev` (hot reload), `tsc` build, Prisma CLI |

There is **no test suite, no auth/registration routes, and no UI** — it is a
backend scaffold. Several core pieces are deliberately stubbed (see Gaps below).

---

## Architecture

A clean, layered Express monolith:

```
HTTP → Routes (Zod validation) → Middleware (auth + RBAC) → Services (business logic) → Prisma → PostgreSQL
```

- **Routes** (`src/routes/`) — HTTP concerns + input validation only.
- **Middleware** (`src/middleware/`) — JWT authentication and role/ownership enforcement.
- **Services** (`src/services/`) — pure business logic, including the consultation state machine.
- **Config** — a single shared Prisma client (`src/config/prisma.ts`) to avoid pool exhaustion.
- **Types** (`src/types/index.ts`) — shared DTOs + an `Express.Request.user` augmentation.

### The central abstraction: the Consultation state machine

Every care episode is a `Consultation` row whose `status` field is a state
machine (documented in [state-transition.md](./state-transition.md)):

```
AI_MANAGED ──escalate()──► ESCALATING ──accept()──► DOCTOR_MANAGED ──close()──► CLOSED
```

Transitions are guarded (e.g. only `AI_MANAGED`/`ESCALATING` can escalate; only
the *assigned* doctor can accept) and timestamps (`escalatedAt`,
`doctorAcceptedAt`, `closedAt`) are append-only for audit. `CLOSED` is terminal.

### RBAC — two-tier visibility model

Three roles: `PARENT`, `DOCTOR`, `ADMIN`. The core gate is
`HealthRecord.isVisibleToParent` (defaults to **false** — private to the
doctor). Enforced in `src/middleware/rbac.ts` via:

- `requireRole(...)` — role gating
- `requireChildAccess` / `requireConsultationAccess` — ownership checks (parent owns child/consult; assigned doctor; admin bypasses)
- `requireHealthRecordAuthor` — only the authoring doctor (or admin) may mutate a record
- `filterHealthRecordsForRole(...)` — strips invisible records before serializing parent responses

---

## Key Modules & Entry Points

**App entry:** `src/app.ts` — builds the Express app, mounts routers, global
error handler, `GET /health`, listens on `PORT`.

**Data model:** `prisma/schema.prisma` — `User`, `DoctorProfile`, `Child`,
`GrowthMetric`, `Consultation`, `ConsultationNote`, `HealthRecord` + enums
(`Role`, `ConsultationStatus`, `EscalationTrigger`, `HealthCondition`).

**Routers + notable endpoints:**

- `src/routes/metrics.ts` — `POST /api/metrics/calculate-percentile`, `GET /api/metrics/history/:childId`
- `src/routes/aiGuidance.ts` — `POST /api/ai-guidance/generate` (auto-creates a consultation, caches the AI snapshot)
- `src/routes/auth.ts` — `POST /register`, `POST /login`, `GET /me` (issues/consumes JWTs)
- `src/routes/consultations.ts` — `escalate`, `:id/accept`, `:id/close`, `GET /:id`, `GET /child/:childId`, plus `health-records` create + visibility toggle

**Services (the logic worth knowing):**

- `src/services/authService.ts` — `registerUser`, `loginUser`, `signToken`/`verifyToken` (JWT), `hashPassword`/`verifyPassword` (bcrypt)
- `src/services/consultationService.ts` — `escalateConsultation`, `acceptConsultation`, `closeConsultation`, `findAvailableDoctor` (regional, round-robin-ish)
- `src/services/aiGuidanceService.ts` — `generateAiGuidance`; **`runProprietaryModel` is the stubbed integration point** for the real pediatric model (returns nutrition/supplement recs + `escalationAdvised`)
- `src/services/percentileService.ts` — `calculatePercentiles`; a **simplified z-score stub** meant to be replaced with real WHO/CDC LMS tables ("not for clinical use as-is")

---

## Notable Gaps / Stubs

1. **Percentile + AI model are placeholder math** — flagged in-code as scaffolding.
2. **No background re-matching job** when no doctor is available (escalation stays `ESCALATING` with `doctorId = null`).

## Fixed

- **No registration/login routes (auth was verify-only)** — added a full auth
  module: `src/services/authService.ts` (bcrypt hashing + JWT signing/verifying)
  and `src/routes/auth.ts` (`POST /register`, `POST /login`, `GET /me`). The
  middleware now shares `verifyToken` with the issuer. Public registration is
  limited to PARENT/DOCTOR; DOCTOR also creates a linked `DoctorProfile`.
- **`escalateConsultation` overwrote `escalatedAt` on re-escalation** — it
  unconditionally set `escalatedAt: new Date()`, clobbering the original
  timestamp and violating Database Invariant #3 in `state-transition.md`. Fixed
  to `escalatedAt: consultation.escalatedAt ?? new Date()` (one-time write). The
  adjacent dead-code ternary (both branches returned `ESCALATING`) was removed at
  the same time.
