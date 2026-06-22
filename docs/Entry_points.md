# Doctor_Child — Entry Points & External Dependencies

---

## Main Entry Points

### Process entry point
- **`src/app.ts`** — the single application bootstrap. It loads env vars
  (`dotenv`), builds the Express app, applies `cors` + JSON body parsing, mounts
  the routers, registers the global error handler, and calls `app.listen(PORT)`.
  Compiled output `dist/app.js` is the production entry (`package.json` →
  `"main"` and the `start` script).

### npm script entry points
Defined in `package.json`:

| Script | Command | Purpose |
|---|---|---|
| `npm run dev` | `ts-node-dev ... src/app.ts` | Run in dev with hot reload (entry: `src/app.ts`) |
| `npm run build` | `tsc` | Compile `src/` → `dist/` |
| `npm start` | `node dist/app.js` | Run the compiled server (production entry) |
| `npm run db:generate` | `prisma generate` | Regenerate the Prisma client |
| `npm run db:migrate` | `prisma migrate dev` | Create/apply a dev migration |
| `npm run db:push` | `prisma db push` | Sync schema to the DB without migrations |
| `npm run db:studio` | `prisma studio` | Open Prisma Studio (DB browser) |

### HTTP entry points (API routes)
Mounted in `src/app.ts`; each router is a logical entry point into the system:

- `GET  /health` — liveness probe.
- **`/api/auth`** (`src/routes/auth.ts`)
  - `POST /api/auth/register` (PARENT or DOCTOR; ADMIN cannot self-register)
  - `POST /api/auth/login`
  - `GET  /api/auth/me` (authenticated)
- **`/api/metrics`** (`src/routes/metrics.ts`)
  - `POST /api/metrics/calculate-percentile`
  - `GET  /api/metrics/history/:childId`
- **`/api/ai-guidance`** (`src/routes/aiGuidance.ts`)
  - `POST /api/ai-guidance/generate`
- **`/api/consultations`** (`src/routes/consultations.ts`)
  - `POST  /api/consultations/escalate`
  - `POST  /api/consultations/:consultationId/accept`
  - `POST  /api/consultations/:consultationId/close`
  - `GET   /api/consultations/:consultationId`
  - `GET   /api/consultations/child/:childId`
  - `POST  /api/consultations/health-records`
  - `PATCH /api/consultations/health-records/:recordId/visibility`

### Internal integration entry point (stub)
- **`runProprietaryModel`** in `src/services/aiGuidanceService.ts` — the
  designated hook for plugging in the real pediatric AI model (HTTP/gRPC/local
  inference). Currently a stub; the function contract is meant to stay stable.

---

## External Dependencies

### Runtime dependencies (`dependencies`)
| Package | Role |
|---|---|
| `express` | HTTP server / routing framework |
| `express-async-errors` | Lets async route handlers throw to the error middleware |
| `cors` | Cross-origin request handling |
| `@prisma/client` | Generated DB client (query layer) |
| `jsonwebtoken` | Issue/verify JWT auth tokens |
| `bcryptjs` | Password hashing |
| `zod` | Request payload validation |
| `dotenv` | Loads `.env` configuration |

### Dev dependencies (`devDependencies`)
| Package | Role |
|---|---|
| `typescript` | Language / compiler (`tsc`) |
| `ts-node-dev` | Dev runner with hot reload |
| `prisma` | Prisma CLI (generate, migrate, studio) |
| `@types/*` | Type definitions for `express`, `cors`, `jsonwebtoken`, `bcryptjs`, `node` |

### External services / system requirements
- **PostgreSQL** — the database engine (connected via `DATABASE_URL`). Required
  for the app to run; not an npm package.
- **Node.js** runtime.
- **Proprietary pediatric model** — an external model is expected to be wired in
  behind `runProprietaryModel` (not yet present).

### Required environment variables (`.env`, see `.env.example`)
| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Secret used to sign/verify JWTs |
| `JWT_EXPIRES_IN` | Token lifetime (e.g. `7d`) |
| `PORT` | HTTP listen port (default 3000) |
| `NODE_ENV` | Environment mode (controls Prisma query logging) |
