# ER Diagram vs Architecture — What's the Difference?

Both [er-diagram.md](./er-diagram.md) and [architecture.md](./architecture.md) are
Mermaid-based docs, but they describe **different planes** of the system — one is
about *data at rest*, the other about *code and request flow*.

---

## er-diagram.md — the **data model** (what is stored)

- **Diagram type:** Mermaid `erDiagram`.
- **Answers:** "What entities exist in the database and how are they related?"
- **Source of truth:** [prisma/schema.prisma](../prisma/schema.prisma).
- **Shows:** the 7 tables (`User`, `DoctorProfile`, `Child`, `GrowthMetric`,
  `Consultation`, `ConsultationNote`, `HealthRecord`), their **columns** (with
  PK/FK/UK markers, nullability, enum hints), and **relationships with
  cardinality** (e.g. `User ||--o{ Child`, the dual parent/doctor links on
  `Consultation`).
- **Nature:** **static / structural.** It doesn't move — it's the shape of the
  persisted data. No HTTP, no functions, no runtime.

## architecture.md — the **system architecture** (how it runs)

- **Diagram type:** Mermaid `flowchart` (two of them: the layered system flow +
  the consultation state machine).
- **Answers:** "What are the software components and how does a request flow
  through them?"
- **Source of truth:** the code under [src/](../src/) (`app.ts`, routes,
  middleware, services, prisma client).
- **Shows:** the **runtime layers** — Client → Middleware (JWT/RBAC) → Routes →
  Services → Prisma → PostgreSQL — plus the stubbed AI-model integration hook and
  the global error handler. The second diagram shows the `Consultation` **status
  transitions** over time.
- **Nature:** **dynamic / behavioral.** It's about execution paths and component
  responsibilities.

---

## Side-by-side

| | er-diagram.md | architecture.md |
|---|---|---|
| Plane | Data (storage) | Code + runtime (behavior) |
| Mermaid type | `erDiagram` | `flowchart` (×2) |
| Derived from | `prisma/schema.prisma` | `src/` (app, routes, services) |
| Core unit | Tables, columns, relations | Layers, components, request flow |
| Question | "How is data structured?" | "How does a request move through the system?" |
| Time | Static snapshot | Flow over time (incl. state machine) |

---

## Where they touch

`PostgreSQL` is the one node they share. In **architecture.md** it's a single box
at the *end* of the flow (the destination of a request). In **er-diagram.md** that
same box is *exploded* into its full internal structure (all tables and their
links). So you can think of the ER diagram as a **zoom-in on the database node**
of the architecture diagram.

---

## Rule of thumb

- Reach for **architecture.md** to understand *how the app processes a call*.
- Reach for **er-diagram.md** to understand *what gets saved and how records relate*.
- The [sequence-escalation.md](./sequence-escalation.md) diagram is a third view —
  it traces *one specific journey* across the components that architecture.md
  lays out.
