# Doctor_Child — Architecture Flowchart

A Mermaid diagram of the request flow through the layered Express monolith,
plus the consultation state machine.

---

## System Architecture

```mermaid
flowchart TD
    Client["Client App<br/>(Parent / Doctor / Admin)"]

    subgraph App["Express Application — src/app.ts"]
        direction TB

        MW["Middleware<br/>auth.ts (JWT) · rbac.ts (roles + ownership)"]

        subgraph Routes["Routes (HTTP + Zod validation)"]
            direction LR
            RM["metrics.ts<br/>/api/metrics"]
            RA["aiGuidance.ts<br/>/api/ai-guidance"]
            RC["consultations.ts<br/>/api/consultations"]
        end

        subgraph Services["Services (business logic)"]
            direction LR
            SP["percentileService.ts<br/>calculatePercentiles()"]
            SA["aiGuidanceService.ts<br/>generateAiGuidance()"]
            SC["consultationService.ts<br/>escalate / accept / close"]
        end

        Health["GET /health"]
        ErrH["Global Error Handler"]
    end

    Prisma["Prisma Client<br/>src/config/prisma.ts"]
    DB[("PostgreSQL")]
    Model["Proprietary Pediatric Model<br/>(stub: runProprietaryModel)"]

    Client -->|"HTTP + Bearer JWT"| MW
    MW --> Routes

    RM --> SP
    RA --> SA
    RC --> SC

    SA --> SP
    SA -.->|"integration hook"| Model

    SP --> Prisma
    SA --> Prisma
    SC --> Prisma
    RM --> Prisma
    RA --> Prisma
    RC --> Prisma

    Prisma --> DB

    Routes -.->|"errors"| ErrH
    ErrH --> Client
    Health --> Client

    classDef ext fill:#fde2e2,stroke:#c0392b,color:#000;
    classDef store fill:#e2f0fd,stroke:#2980b9,color:#000;
    class Model,DB ext;
    class Prisma store;
```

---

## Consultation State Machine

```mermaid
flowchart LR
    AI["AI_MANAGED"] -->|"escalate()"| ESC["ESCALATING"]
    ESC -->|"doctor accept()"| DOC["DOCTOR_MANAGED"]
    DOC -->|"close()"| CLOSED["CLOSED"]
    ESC -.->|"no doctor available<br/>(doctorId = null)"| ESC

    classDef terminal fill:#d5f5e3,stroke:#27ae60,color:#000;
    class CLOSED terminal;
```

---

## Layer Responsibilities

| Layer | Path | Responsibility |
|---|---|---|
| Routes | `src/routes/` | HTTP concerns + Zod validation only |
| Middleware | `src/middleware/` | JWT auth + RBAC / ownership enforcement |
| Services | `src/services/` | Business logic + consultation state machine |
| Data access | `src/config/prisma.ts` | Shared Prisma client |
| Database | PostgreSQL | Persistence |
| AI model | `runProprietaryModel` (stub) | External pediatric model integration point |
