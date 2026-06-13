# Data Model — {{APP_NAME}}

The entities, their fields, and who owns what. The ER diagram is generated from the Drizzle schema; if they
disagree, the schema wins — regenerate.

## Diagram

```mermaid
erDiagram
    USER ||--o{ {{RESOURCE_UPPER}} : owns
    USER {
        uuid id PK
        text email UK
        text name
        text password_hash
        timestamptz created_at
    }
    {{RESOURCE_UPPER}} {
        uuid id PK
        uuid user_id FK
        text title
        boolean completed
        timestamptz created_at
        timestamptz updated_at
    }
```

## Owner rules

- A `{{RESOURCE}}` belongs to exactly one `User` (`user_id` is required).
- A user only ever sees and edits **their own** rows. The server enforces this on every read and write.
- `user_id` is set from the session on create — **never** accepted from the client.

## Field notes

- `{{FIELD}}` — {{constraint / why it exists}}.

> Regenerated from `src/schema.ts` at Stage 4. Source of truth: the schema.
