# Code-Path Trace — `POST /api/ai-guidance/generate`

A full trace of the request, from socket to response, with file paths and line
numbers. This is the core endpoint of the AI-managed flow: it validates input,
auto-creates a consultation, runs the percentile + model pipeline, caches the
guidance snapshot, and signals whether escalation is advised.

---

## 0. Mounting & app-level middleware

| Step | File | Line |
|---|---|---|
| Router mounted at `/api/ai-guidance` | `src/app.ts` | [18](../src/app.ts#L18) |
| JSON body parsing (`express.json()`) | `src/app.ts` | [14](../src/app.ts#L14) |
| CORS (`cors()`) | `src/app.ts` | [13](../src/app.ts#L13) |
| Async errors routed to error handler (`express-async-errors`) | `src/app.ts` | [1](../src/app.ts#L1) |
| Global error handler | `src/app.ts` | [24-30](../src/app.ts#L24-L30) |
| Route definition (middleware chain + handler) | `src/routes/aiGuidance.ts` | [39-44](../src/routes/aiGuidance.ts#L39-L44) |

The route is a chain of **3 middleware** followed by the handler.

---

## 1. `authenticate` — JWT auth

**File:** `src/middleware/auth.ts` — [5](../src/middleware/auth.ts#L5)

| Action | Line | Failure |
|---|---|---|
| Read `Authorization` header; require `Bearer ` prefix | [7-10](../src/middleware/auth.ts#L7-L10) | **401** |
| `jwt.verify(token, process.env.JWT_SECRET)` | [14](../src/middleware/auth.ts#L14) | **401** ([17-19](../src/middleware/auth.ts#L17-L19)) |
| Attach decoded payload `{ sub, role, email }` to `req.user`, call `next()` | [15-16](../src/middleware/auth.ts#L15-L16) | — |

---

## 2. `requireRole("PARENT", "ADMIN")` — role gate

**File:** `src/middleware/rbac.ts` — [8](../src/middleware/rbac.ts#L8)

| Action | Line | Failure |
|---|---|---|
| No `req.user` | [11-13](../src/middleware/rbac.ts#L11-L13) | **401** |
| Role not in `[PARENT, ADMIN]` (e.g. DOCTOR) | [14-17](../src/middleware/rbac.ts#L14-L17) | **403** |

> Doctors are intentionally excluded here — they reach records via consultation endpoints.

---

## 3. `requireChildAccess("childId")` — ownership gate

**File:** `src/middleware/rbac.ts` — [27](../src/middleware/rbac.ts#L27)

| Action | Line | Failure |
|---|---|---|
| Resolve `childId` from params/body/query (body for this POST) | [30-33](../src/middleware/rbac.ts#L30-L33) | **400** if missing |
| DOCTOR/ADMIN bypass | [40-43](../src/middleware/rbac.ts#L40-L43) | — |
| PARENT: `prisma.child.findUnique` + check `child.parentId === user.sub` | [46-51](../src/middleware/rbac.ts#L46-L51) | **403** |

> **First DB query** in the path (for parents), via the shared client in `src/config/prisma.ts` ([4-8](../src/config/prisma.ts#L4-L8)).

---

## 4. Handler

**File:** `src/routes/aiGuidance.ts` — [44-82](../src/routes/aiGuidance.ts#L44-L82)

### 4a. Validation
- `AiGuidanceSchema.safeParse(req.body)` — [45-49](../src/routes/aiGuidance.ts#L45-L49)
- Schema definition — [11-24](../src/routes/aiGuidance.ts#L11-L24) (childId cuid, optional consultationId, `latestMetrics` bounds, gender enum, `healthConditions` default `[]`, optional `parentConcerns`)
- Failure → **400** with `error.flatten()`

### 4b. Ensure a consultation exists — [54-70](../src/routes/aiGuidance.ts#L54-L70)
- If no `consultationId` supplied: re-fetch child (`findUnique`) — [56](../src/routes/aiGuidance.ts#L56), **404** if missing — [57-60](../src/routes/aiGuidance.ts#L57-L60)
- `prisma.consultation.create` with `parentId: child.parentId`, `status: "AI_MANAGED"` — [62-68](../src/routes/aiGuidance.ts#L62-L68)

### 4c. Run the AI pipeline — `generateAiGuidance(...)`
Call site — [72](../src/routes/aiGuidance.ts#L72)
**File:** `src/services/aiGuidanceService.ts` — [110](../src/services/aiGuidanceService.ts#L110)

1. `calculatePercentiles(...)` — call [113](../src/services/aiGuidanceService.ts#L113)
   - **File:** `src/services/percentileService.ts` — [83](../src/services/percentileService.ts#L83)
   - BMI + z-scores via **stub** `computeZScore` — [33](../src/services/percentileService.ts#L33)
   - z-score → percentile via `erf` normal CDF — [11-27](../src/services/percentileService.ts#L11-L27)
   - `interpretation` + `clinicalFlags` — [60-81](../src/services/percentileService.ts#L60-L81)
2. Map to `PediatricModelInput` — [120-128](../src/services/aiGuidanceService.ts#L120-L128)
3. `runProprietaryModel(modelInput)` — **integration stub** — [38](../src/services/aiGuidanceService.ts#L38)
   - Canned nutrition/supplement recs — [41-62](../src/services/aiGuidanceService.ts#L41-L62)
   - Condition-specific entries (B12, constipation) — [65-80](../src/services/aiGuidanceService.ts#L65-L80)
   - `escalationAdvised` thresholds (BMI >97, weight/height <3, THYROID, LIVER_DISEASE) — [83-88](../src/services/aiGuidanceService.ts#L83-L88)
   - `escalationReason` builder — [97-105](../src/services/aiGuidanceService.ts#L97-L105)
4. Assemble `AiGuidanceResult` (`modelVersion = "stub-v0.1.0"`, `generatedAt`) — [132-140](../src/services/aiGuidanceService.ts#L132-L140)

> The service performs **no DB writes**.

### 4d. Cache the guidance snapshot — [75-78](../src/routes/aiGuidance.ts#L75-L78)
`prisma.consultation.update(... { lastAiGuidanceSnapshot: guidance })` — gives a doctor AI context after escalation.

### 4e. Respond — [80](../src/routes/aiGuidance.ts#L80)
`200 { success: true, data: guidance }`. If `escalationAdvised: true`, the client is expected to call `POST /api/consultations/escalate`.

---

## Summary diagram

```
HTTP POST /api/ai-guidance/generate
 └─ express.json / cors            app.ts:13-14
 └─ authenticate (JWT)             auth.ts:5          → 401
 └─ requireRole(PARENT,ADMIN)      rbac.ts:8          → 401/403
 └─ requireChildAccess("childId")  rbac.ts:27  [DB]   → 400/403
 └─ handler                        aiGuidance.ts:44
      ├─ Zod validate              aiGuidance.ts:45   → 400
      ├─ create Consultation?      aiGuidance.ts:54  [DB] → 404
      ├─ generateAiGuidance        aiGuidanceService.ts:110
      │    ├─ calculatePercentiles percentileService.ts:83  (stub math)
      │    └─ runProprietaryModel  aiGuidanceService.ts:38  (stub) → escalationAdvised
      ├─ update snapshot           aiGuidance.ts:75  [DB]
      └─ 200 { data: guidance }    aiGuidance.ts:80
```

**DB touches:** up to 4 — child access check, optional child re-fetch, consultation create, snapshot update.
**Stubbed pieces in the path:** the percentile math (`percentileService.ts`) and the proprietary model (`runProprietaryModel`).

---

## Observations / potential cleanup

1. **Middleware runs before validation** — `requireChildAccess` ([aiGuidance.ts:43](../src/routes/aiGuidance.ts#L43)) executes before the Zod check ([aiGuidance.ts:45](../src/routes/aiGuidance.ts#L45)).
2. **Redundant child fetch** — the handler re-fetches the child at [aiGuidance.ts:56](../src/routes/aiGuidance.ts#L56) that `requireChildAccess` already loaded at [rbac.ts:46](../src/middleware/rbac.ts#L46).
