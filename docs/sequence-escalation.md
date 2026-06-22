# Doctor_Child — Sequence Diagram: AI-to-Doctor Escalation

The key user flow: a parent gets AI guidance for their child, the AI flags
clinical escalation criteria, the case is escalated to a regional doctor, the
doctor accepts and authors a health record, and finally controls what the parent
can see.

```mermaid
sequenceDiagram
    autonumber
    actor Parent
    actor Doctor
    participant API as Express API
    participant MW as Auth + RBAC
    participant AISvc as aiGuidanceService
    participant Model as Proprietary Model (stub)
    participant ConSvc as consultationService
    participant DB as PostgreSQL (Prisma)

    Note over Parent,DB: Phase 1 — AI-Managed
    Parent->>API: POST /api/ai-guidance/generate<br/>(childId, metrics, conditions)
    API->>MW: authenticate (JWT) + requireRole(PARENT/ADMIN) + child access
    MW-->>API: ok
    API->>DB: create Consultation (status = AI_MANAGED) if none
    API->>AISvc: generateAiGuidance(input)
    AISvc->>AISvc: calculatePercentiles()
    AISvc->>Model: runProprietaryModel(percentiles, conditions)
    Model-->>AISvc: recommendations + escalationAdvised
    AISvc-->>API: guidance result
    API->>DB: cache lastAiGuidanceSnapshot on Consultation
    API-->>Parent: 200 { recommendations, escalationAdvised: true }

    Note over Parent,DB: Phase 2 — Escalation
    Parent->>API: POST /api/consultations/escalate<br/>(consultationId, trigger, preferredRegion)
    API->>MW: authenticate + requireRole(PARENT/ADMIN) + owns consultation
    MW-->>API: ok
    API->>ConSvc: escalateConsultation(input)
    ConSvc->>DB: validate status ∈ {AI_MANAGED, ESCALATING}
    ConSvc->>DB: findAvailableDoctor(region)
    DB-->>ConSvc: doctor (or null)
    ConSvc->>DB: update status = ESCALATING,<br/>set doctorId, escalatedAt, trigger
    ConSvc-->>API: assigned doctor info
    API-->>Parent: 200 { assignedDoctorName, message }

    Note over Doctor,DB: Phase 3 — Doctor-Managed
    Doctor->>API: POST /api/consultations/:id/accept
    API->>MW: authenticate + requireRole(DOCTOR)
    MW-->>API: ok
    API->>ConSvc: acceptConsultation(id, doctorId)
    ConSvc->>DB: validate status = ESCALATING & doctorId matches
    ConSvc->>DB: update status = DOCTOR_MANAGED, doctorAcceptedAt
    API-->>Doctor: 200 "You are now the managing physician"

    Doctor->>API: POST /api/consultations/health-records<br/>(condition, notes, isVisibleToParent=false)
    API->>DB: create HealthRecord (authorId = doctor)
    API-->>Doctor: 201 { record }

    Note over Parent,DB: Visibility gate
    Doctor->>API: PATCH /health-records/:id/visibility<br/>{ isVisibleToParent: true }
    API->>DB: verify author == doctor, update flag
    API-->>Doctor: 200 { updated }

    Parent->>API: GET /api/consultations/:id
    API->>MW: authenticate + owns consultation
    API->>DB: fetch consultation + healthRecords
    API->>API: filterHealthRecordsForRole(records, PARENT)<br/>(drops isVisibleToParent = false)
    API-->>Parent: 200 { consultation, visible records only }

    Note over Doctor,DB: Phase 4 — Close
    Doctor->>API: POST /api/consultations/:id/close
    API->>ConSvc: closeConsultation(id)
    ConSvc->>DB: update status = CLOSED, closedAt
    API-->>Doctor: 200 "Consultation closed"
```

---

## Flow at a glance

| Phase | Trigger | Status transition |
|---|---|---|
| AI-Managed | Parent requests guidance | (none) → `AI_MANAGED` |
| Escalation | AI flags criteria or parent requests | `AI_MANAGED` → `ESCALATING` |
| Doctor-Managed | Assigned doctor accepts | `ESCALATING` → `DOCTOR_MANAGED` |
| Close | Doctor/Admin resolves | `DOCTOR_MANAGED` → `CLOSED` |

The `isVisibleToParent` flag (default **false**) is the core RBAC gate: clinical
records stay private until the authoring doctor explicitly grants visibility.
