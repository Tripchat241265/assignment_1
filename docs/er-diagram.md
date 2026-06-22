# Doctor_Child — Entity-Relationship Diagram

Generated from `prisma/schema.prisma`. Shows the seven models, their key
fields, and the relationships between them.

```mermaid
erDiagram
    User ||--o| DoctorProfile : "has (if DOCTOR)"
    User ||--o{ Child : "parents"
    User ||--o{ Consultation : "parentConsultations"
    User |o--o{ Consultation : "doctorConsultations"
    User ||--o{ HealthRecord : "authors"

    Child ||--o{ GrowthMetric : "has"
    Child ||--o{ Consultation : "subject of"
    Child ||--o{ HealthRecord : "subject of"

    Consultation ||--o{ ConsultationNote : "has"
    Consultation |o--o{ HealthRecord : "has"

    User {
        string id PK
        string email UK
        string passwordHash
        string firstName
        string lastName
        Role role "PARENT|DOCTOR|ADMIN"
        boolean isActive
        datetime createdAt
        datetime updatedAt
    }

    DoctorProfile {
        string id PK
        string userId FK,UK
        string licenseNumber UK
        string specialisation "nullable"
        string region "used for escalation routing"
        boolean isAcceptingCases
        datetime createdAt
        datetime updatedAt
    }

    Child {
        string id PK
        string parentId FK
        string firstName
        datetime dateOfBirth
        string gender
        datetime createdAt
        datetime updatedAt
    }

    GrowthMetric {
        string id PK
        string childId FK
        datetime recordedAt
        int ageMonths
        float heightCm
        float weightKg
        float heightPercentile "nullable"
        float weightPercentile "nullable"
        float bmiPercentile "nullable"
        datetime createdAt
        datetime updatedAt
    }

    Consultation {
        string id PK
        string childId FK
        string parentId FK
        string doctorId FK "nullable"
        ConsultationStatus status "AI_MANAGED|ESCALATING|DOCTOR_MANAGED|CLOSED"
        EscalationTrigger escalationTrigger "nullable"
        datetime escalatedAt "nullable"
        datetime doctorAcceptedAt "nullable"
        datetime closedAt "nullable"
        json lastAiGuidanceSnapshot "nullable"
        datetime createdAt
        datetime updatedAt
    }

    ConsultationNote {
        string id PK
        string consultationId FK
        string authorId
        string content
        boolean isVisibleToParent
        datetime createdAt
    }

    HealthRecord {
        string id PK
        string childId FK
        string consultationId FK "nullable"
        string authorId FK "DOCTOR or ADMIN"
        HealthCondition condition
        string conditionDetail "nullable"
        string notes "nullable"
        datetime diagnosedAt "nullable"
        boolean isVisibleToParent "RBAC gate, default false"
        datetime createdAt
        datetime updatedAt
    }
```

---

## Relationship summary

| From | To | Cardinality | Notes |
|---|---|---|---|
| User | DoctorProfile | 1 : 0..1 | Only DOCTOR users have a profile; cascade on delete |
| User | Child | 1 : N | Parent owns children; cascade on delete |
| User | Consultation (parent) | 1 : N | `parentConsultations` relation; `parentId` immutable |
| User | Consultation (doctor) | 0..1 : N | `doctorConsultations`; nullable until assigned |
| User | HealthRecord | 1 : N | Author must be DOCTOR or ADMIN |
| Child | GrowthMetric | 1 : N | Append-only history (no update endpoint) |
| Child | Consultation | 1 : N | One care episode per Consultation |
| Child | HealthRecord | 1 : N | Clinical records for the child |
| Consultation | ConsultationNote | 1 : N | Cascade on delete |
| Consultation | HealthRecord | 0..1 : N | A record may be tied to a consultation |

## Enums

- **Role:** `PARENT`, `DOCTOR`, `ADMIN`
- **ConsultationStatus:** `AI_MANAGED`, `ESCALATING`, `DOCTOR_MANAGED`, `CLOSED`
- **EscalationTrigger:** `USER_REQUESTED`, `AI_THRESHOLD_MET`, `ADMIN_OVERRIDE`
- **HealthCondition:** `CHRONIC_CONSTIPATION`, `THYROID`, `B12_DEFICIENCY`, `LIVER_DISEASE`, `OTHER`
