# Doctor_Child — Top-Level Directory Guide

What each top-level entry in the repository is for.

---

## Directories

### `src/`
The application source code (TypeScript). This is where all the runtime logic
lives, organized into a layered structure:

- `src/app.ts` — **entry point**. Builds the Express app, mounts the routers,
  registers the global error handler and `GET /health`, and starts the server.
- `src/config/` — shared infrastructure. Holds `prisma.ts`, the single shared
  Prisma client instance (avoids connection-pool exhaustion).
- `src/middleware/` — Express middleware: `auth.ts` (JWT authentication) and
  `rbac.ts` (role + ownership/visibility enforcement).
- `src/routes/` — HTTP layer. One router per resource (`metrics`,
  `aiGuidance`, `consultations`). Handles validation (Zod) and request/response
  shaping only.
- `src/services/` — business logic, decoupled from HTTP: the percentile
  calculator, the AI guidance engine, and the consultation state machine.
- `src/types/` — shared TypeScript DTOs and the `Express.Request.user`
  type augmentation.

### `prisma/`
Database definition for Prisma. Contains `schema.prisma`, which declares the
PostgreSQL datasource, the Prisma client generator, all models (`User`,
`DoctorProfile`, `Child`, `GrowthMetric`, `Consultation`, `ConsultationNote`,
`HealthRecord`) and enums. Migrations would also live here (currently
gitignored). Commands like `prisma generate`, `db:push`, and `db:migrate`
read from this folder.

### `docs/`
Project documentation (Markdown). Not shipped or executed — reference material
for developers:

- `state-transition.md` — the consultation AI → Doctor state machine + RBAC rules.
- `tech-stack.md` — tech stack, architecture, and key modules.
- `top-level-directory.md` — this file.

---

## Generated / local-only directories (gitignored)

These are created by tooling and are **not** committed (see `.gitignore`):

- `node_modules/` — installed npm dependencies (created by `npm install`).
- `dist/` — compiled JavaScript output from `tsc` (created by `npm run build`).
- `prisma/migrations/` — Prisma migration history (excluded in this repo).

---

## Top-level files (for context)

- `package.json` — project metadata, dependencies, and npm scripts (`dev`,
  `build`, `start`, `db:*`).
- `tsconfig.json` — TypeScript compiler configuration (strict mode; `src/` → `dist/`).
- `.env.example` — template of required environment variables.
- `.env` — actual local secrets/config (gitignored; created from `.env.example`).
- `.gitignore` — files/folders excluded from version control.
- `README.md` — repository readme.
