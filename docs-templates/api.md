# API Reference — {{APP_NAME}}

Generated from the routes + Zod schemas. All `/{{resource}}` routes require a valid session and are scoped
to the logged-in user.

## Conventions

- **Auth:** session cookie required unless noted. Missing/expired → `401`.
- **Validation:** request bodies validated with Zod; invalid → `400`.
- **Ownership:** a row that isn't yours → `404` (not `403` — existence isn't leaked).

## Endpoints

| Method | Path | Auth | Request body | Success | Errors |
|---|---|---|---|---|---|
| POST | `/api/auth/signup` | no | `{ email, name, password }` | `201` session | `400`, `409` email taken |
| POST | `/api/auth/signin` | no | `{ email, password }` | `200` session | `400`, `401` |
| POST | `/api/auth/signout` | yes | — | `204` | `401` |
| GET | `/api/{{resource}}` | yes | — | `200` `{{Resource}}[]` | `401` |
| POST | `/api/{{resource}}` | yes | `{ {{createFields}} }` | `201` `{{Resource}}` | `400`, `401` |
| GET | `/api/{{resource}}/:id` | yes | — | `200` `{{Resource}}` | `401`, `404` |
| PATCH | `/api/{{resource}}/:id` | yes | `{ {{updateFields}} }` | `200` `{{Resource}}` | `400`, `401`, `404` |
| DELETE | `/api/{{resource}}/:id` | yes | — | `204` | `401`, `404` |

## Schemas

```ts
{{Resource}} = {
  id: string          // uuid
  user_id: string     // uuid, server-set
  {{fields}}
  created_at: string  // ISO timestamp
  updated_at: string  // ISO timestamp
}
```

> Level-up: `@hono/zod-openapi` emits a real OpenAPI spec from these same Zod schemas — single source of
> truth, plus a Swagger UI. Regenerated from the routes at Stage 6.
