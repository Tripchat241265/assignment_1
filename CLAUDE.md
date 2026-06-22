# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

`doctor-child-backend` — a pediatric health backend whose defining feature is an
**AI-to-Doctor escalation system**: a child's care is handled by an AI guidance
engine until clinical thresholds are met, then escalates to a human physician.
TypeScript + Express 4 + Prisma 5 + PostgreSQL. No frontend, no test suite.

## Commands

```bash
npm run dev          # ts-node-dev hot-reload server (entry: src/app.ts), port 3000
npm run build        # tsc -> dist/
npm start            # node dist/app.js (run build first)
npm run db:generate  # prisma generate (regenerate client after schema edits)
npm run db:push      # sync schema to DB without migrations (dev)
npm run db:migrate   # prisma migrate dev (create + apply a migration)
npm run db:studio    # Prisma Studio DB browser
```

There is **no test runner configured** — `npm test` does not exist. "Verifying" a
change means `npm run build` (type-check) plus, when behavior matters, running the
server and hitting endpoints with curl.

## Required setup

- A running **PostgreSQL** instance; `.env` (copy from `.env.example`) must set
  `DATABASE_URL` and `JWT_SECRET`. After editing `prisma/schema.prisma`, run
  `npm run db:push` (or `db:migrate`) **and** `db:generate`.
- Other env: `JWT_EXPIRES_IN`, `PORT`, `NODE_ENV`, `CORS_ORIGIN` (comma-separated
  allowlist; unset = allow all, dev only).

## Architecture

Layered Express monolith — keep concerns in their layer:

```
HTTP -> routes (Zod validation) -> middleware (auth + RBAC) -> services (logic) -> Prisma -> PostgreSQL
```

- **routes/** — HTTP + Zod validation only; mounted in `src/app.ts`.
- **middleware/** — `auth.ts` (JWT) and `rbac.ts` (roles + ownership/visibility).
- **services/** — all business logic; no Express types leak in here.
- **config/prisma.ts** — the single shared `PrismaClient` (import this, never `new PrismaClient()`).

### The central abstraction: the Consultation state machine

A `Consultation` row's `status` field is a state machine driving the whole app:
`AI_MANAGED -> ESCALATING -> DOCTOR_MANAGED -> CLOSED` (CLOSED is terminal).
Transitions live in `services/consultationService.ts` and are **guarded** — each
validates the current status before moving (mirror this pattern for any new
transition). The documented rules and invariants are in
`docs/state-transition.md` (e.g. `escalatedAt` is a one-time write; `parentId` is
immutable). Timestamps (`escalatedAt`, `doctorAcceptedAt`, `closedAt`) are
append-only for audit.

### RBAC — two-tier visibility

Roles: `PARENT`, `DOCTOR`, `ADMIN`. The core gate is
`HealthRecord.isVisibleToParent` (default **false** = private to the doctor).
Enforcement helpers in `middleware/rbac.ts`: `requireRole`, `requireChildAccess`,
`requireConsultationAccess`, `requireHealthRecordAuthor`, and
`filterHealthRecordsForRole` (strips invisible records before any PARENT
response). When adding endpoints that return clinical data, apply the matching
guard — authorization is **not** uniformly applied today (see Known gaps).

### Stubbed integration points (not real implementations)

- `services/aiGuidanceService.ts` → `runProprietaryModel` returns canned data; it
  is the designated hook for the real pediatric model. Keep its input/output
  contract stable.
- `services/percentileService.ts` → `calculatePercentiles` is a simplified
  z-score stub, explicitly **not for clinical use**; replace with WHO/CDC LMS
  tables when integrating real data.

## Conventions

- **Errors:** services throw `Object.assign(new Error("msg"), { statusCode: 4xx })`;
  the global handler in `src/app.ts` maps them. It returns a generic message for
  `>= 500` (never leak internals) and the thrown message for 4xx.
- **Validation:** every route uses Zod `.safeParse` and returns
  `400 { error: "Validation failed", details: error.flatten() }` on failure — use
  `safeParse`, not `.parse` (the latter escapes to a 500).
- **Prisma named relations:** `Consultation` references `User` twice (parent via
  `"ParentConsultations"`, doctor via `"DoctorConsultations"`) — relation names
  are required when touching these.
- **Async routes:** `express-async-errors` is imported first in `app.ts`, so
  thrown errors in async handlers reach the global handler — no manual try/catch
  needed for that.

## Docs

`docs/` contains extensive generated documentation; start at `docs/README.md`.
Notably `docs/code-inventory.md` (all files/functions/endpoints with line links),
`docs/state-transition.md` (state machine + RBAC), and `docs/tech-stack.md`
(includes a **Notable Gaps** section — e.g. health-record creation lacks an
ownership check, and deactivated users' JWTs stay valid until expiry).
