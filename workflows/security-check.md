# Workflow — Security check (hygiene, not academic OWASP)

**Run when:** before deploy, before committing anything secrets-adjacent, and any time the student asks "is
this safe?". Free scope is **hygiene** — the short list of what actually breaks vibe-coded apps. (Threat
modeling, ZAP, full OWASP are Premium `advanced-security`.)

This walks the five things from the `security-basics` classroom on Skool plus a dependency audit. For each: how to check,
and what to do.

## 1. Leaked secrets

```bash
git check-ignore .env && echo ".env is ignored ✓" || echo "DANGER: .env not gitignored"

# Prefer gitleaks (a real secret scanner — install via setup-workbench.sh --with-security).
# Falls back to grep if it isn't installed.
if command -v gitleaks >/dev/null; then
  gitleaks detect --no-banner            # scans the whole git history for known secret patterns
else
  git log --all -p | grep -iE 'API_KEY|SECRET|PASSWORD|TOKEN|BEGIN .*PRIVATE KEY' | head
  grep -rInE '(sk-[a-zA-Z0-9]{20,}|AKIA[0-9A-Z]{16}|dop_v1_)' --exclude-dir=node_modules .
fi
```

> gitleaks is **hygiene, not SAST** — it finds committed secrets (Free's threat #1), not code
> vulnerabilities. Deeper static analysis (Semgrep/CodeQL) is Premium `advanced-security`.
- `.env` must be gitignored; `.env.example` must have **placeholders, not real values**.
- If a secret was ever committed: **rotate it** (the git history keeps it forever) and remove it. A secret in
  history is a leaked secret even after deletion.

## 2. Secrets in the browser

- Anything in `web/` ships to users. The only env vars the frontend may use are `VITE_`-prefixed — **and those
  are public** (baked into the bundle). No API keys, DB URLs, or `BETTER_AUTH_SECRET` in `web/`.
```bash
grep -rInE 'SECRET|API_KEY|DATABASE_URL|sk-' web/src && echo "DANGER: secret in frontend" || echo "frontend clean ✓"
```

## 3. Untrusted input

- **Every** route validates its body/params with Zod (`zValidator` / the validated-hono-route pattern). No
  raw `c.req.json()` used unchecked.
- DB queries go through Drizzle (parameterized — no string-concatenated SQL).
- No `dangerouslySetInnerHTML` with user data in React (XSS). React escapes by default — keep it that way.

## 4. No HTTPS

- Production serves HTTPS (the deploy recipe's nginx + certbot). Session cookies are `secure` + `httpOnly` +
  `sameSite` (better-auth defaults handle this).

## 5. Naive auth

- Passwords handled by **better-auth**, never hand-rolled hashing. (`grep -rn "crypto.createHash\|md5\|sha1"
  server/src` should find nothing for passwords.)
- **Owner scoping:** every query on a user-owned table filters by the logged-in user's id; protected routes
  sit behind `requireUser`; someone else's row returns **404, not 403**.

## 6. Dependency audit

```bash
pnpm audit --prod        # known vulnerabilities in production deps
```
- Fix high/critical (`pnpm update <pkg>`); note (don't panic over) low-severity dev-only advisories.

## Pass when

All five hygiene checks are clean and `pnpm audit --prod` has no unaddressed high/critical findings.

## On failure

Fix it, or if it's genuinely beyond Free scope, say so and name the limit — don't wave it through. A leaked
secret or a missing owner-scope is **ship-blocking**.

## Related

- Lessons: the `security-basics` classroom on Skool (the five threats). Patterns: `validated-hono-route` (validation +
  owner-scope), `session-auth-better-auth` (auth), `snippets/backend/env.ts` (secrets out of code).
