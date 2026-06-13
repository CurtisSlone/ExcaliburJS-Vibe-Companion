# Auth — {{APP_NAME}}

Session-based auth. Cookie holds a session id; the session lives server-side.

## Sign-up / sign-in flow

```mermaid
sequenceDiagram
    actor U as User
    participant FE as Frontend
    participant API as Hono API
    participant DB as Postgres

    U->>FE: enter email + password
    FE->>API: POST /api/auth/signin
    API->>DB: look up user by email
    DB-->>API: user row (with password_hash)
    API->>API: verify password (Argon2/bcrypt)
    API->>DB: create session
    API-->>FE: Set-Cookie: session (httpOnly, secure, sameSite)
    FE-->>U: logged in

    Note over FE,API: every later request sends the cookie
    FE->>API: GET /api/{{resource}} (cookie)
    API->>API: requireUser → validate session
    API-->>FE: 200 or 401
```

## Settings

- **Hashing:** {{Argon2 | bcrypt}}. Password hashes are never logged.
- **Cookie:** `httpOnly`, `secure`, `sameSite={{lax|strict}}`.
- **Expiry:** sessions expire after {{N}} days; sign-out invalidates immediately.

## `requireUser`

Middleware on every protected route. Validates the session, sets `c.var.userId`, or returns `401`.

> Regenerated from the auth code at Stage 5. Source of truth: the code.
