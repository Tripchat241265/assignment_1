# Doctor_Child — Code Inventory

A complete index of files, exported/internal functions, and HTTP endpoints.

---

## API Endpoints

| Method | Path | Auth | Defined in |
|---|---|---|---|
| GET | `/health` | — | [app.ts:21](../src/app.ts#L21) |
| POST | `/api/auth/register` | public | [routes/auth.ts:38](../src/routes/auth.ts#L38) |
| POST | `/api/auth/login` | public | [routes/auth.ts:64](../src/routes/auth.ts#L64) |
| GET | `/api/auth/me` | JWT | [routes/auth.ts:81](../src/routes/auth.ts#L81) |
| POST | `/api/metrics/calculate-percentile` | JWT | [routes/metrics.ts:25](../src/routes/metrics.ts#L25) |
| GET | `/api/metrics/history/:childId` | JWT + child access | [routes/metrics.ts:80](../src/routes/metrics.ts#L80) |
| POST | `/api/ai-guidance/generate` | JWT + role + child access | [routes/aiGuidance.ts:39](../src/routes/aiGuidance.ts#L39) |
| POST | `/api/consultations/escalate` | JWT + role(PARENT/ADMIN) | [routes/consultations.ts:30](../src/routes/consultations.ts#L30) |
| POST | `/api/consultations/:consultationId/accept` | JWT + role(DOCTOR) | [routes/consultations.ts:65](../src/routes/consultations.ts#L65) |
| POST | `/api/consultations/:consultationId/close` | JWT + role + consult access | [routes/consultations.ts:82](../src/routes/consultations.ts#L82) |
| GET | `/api/consultations/:consultationId` | JWT + consult access | [routes/consultations.ts:101](../src/routes/consultations.ts#L101) |
| GET | `/api/consultations/child/:childId` | JWT | [routes/consultations.ts:149](../src/routes/consultations.ts#L149) |
| POST | `/api/consultations/health-records` | JWT + role(DOCTOR/ADMIN) | [routes/consultations.ts:199](../src/routes/consultations.ts#L199) |
| PATCH | `/api/consultations/health-records/:recordId/visibility` | JWT + role(DOCTOR/ADMIN) | [routes/consultations.ts:228](../src/routes/consultations.ts#L228) |

---

## Functions by File

### Entry / config
- **[src/app.ts](../src/app.ts)** — app bootstrap; mounts routers, `/health`, global error handler, `app.listen`.
- **[src/config/prisma.ts](../src/config/prisma.ts)** — exports a shared `prisma` client (default export).

### Middleware
- **[src/middleware/auth.ts](../src/middleware/auth.ts)** — `authenticate`
- **[src/middleware/rbac.ts](../src/middleware/rbac.ts)** — `requireRole`, `requireChildAccess`, `filterHealthRecordsForRole`, `requireHealthRecordAuthor`, `requireConsultationAccess`

### Services
- **[src/services/authService.ts](../src/services/authService.ts)**
  - Exported: `signToken`, `verifyToken`, `hashPassword`, `verifyPassword`, `registerUser`, `loginUser`
  - Internal: `getJwtSecret`, `toSafeUser`
- **[src/services/consultationService.ts](../src/services/consultationService.ts)**
  - Exported: `escalateConsultation`, `acceptConsultation`, `closeConsultation`
  - Internal: `findAvailableDoctor`
- **[src/services/aiGuidanceService.ts](../src/services/aiGuidanceService.ts)**
  - Exported: `generateAiGuidance`
  - Internal: `runProprietaryModel` (stub), `buildEscalationReason`
- **[src/services/percentileService.ts](../src/services/percentileService.ts)**
  - Exported: `calculatePercentiles`
  - Internal: `erf`, `zScoreToPercentile`, `computeZScore`, `classifyPercentile`, `buildInterpretation`

### Routes (each exports a `Router` default + Zod schemas)
- **[src/routes/auth.ts](../src/routes/auth.ts)** — `RegisterSchema`, `LoginSchema`
- **[src/routes/metrics.ts](../src/routes/metrics.ts)** — `CalculatePercentileSchema`
- **[src/routes/aiGuidance.ts](../src/routes/aiGuidance.ts)** — `AiGuidanceSchema`
- **[src/routes/consultations.ts](../src/routes/consultations.ts)** — `EscalateSchema`, `HealthRecordSchema`

### Types
- **[src/types/index.ts](../src/types/index.ts)**
  - Interfaces: `JwtPayload`, `CalculatePercentileInput`, `PercentileResult`, `PercentileInterpretation`, `AiGuidanceInput`, `AiGuidanceResult`, `NutritionRecommendation`, `SupplementRecommendation`, `EscalateInput`, `EscalateResult`
  - Type aliases: `GrowthStatus`
  - Augments `Express.Request` with `user?: JwtPayload`
- Auth-related types (`DoctorProfileInput`, `RegisterInput`, `SafeUser`, `AuthResult`) live in [src/services/authService.ts](../src/services/authService.ts).

---

## Data Model

**[prisma/schema.prisma](../prisma/schema.prisma)**

- Models: `User`, `DoctorProfile`, `Child`, `GrowthMetric`, `Consultation`, `ConsultationNote`, `HealthRecord`
- Enums: `Role`, `ConsultationStatus`, `EscalationTrigger`, `HealthCondition`

See [er-diagram.md](./er-diagram.md) for the relationships.
