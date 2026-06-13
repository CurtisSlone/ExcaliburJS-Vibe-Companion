# Deployment — {{APP_NAME}}

How {{APP_NAME}} runs in production, and how to operate it.

## Infrastructure

```mermaid
flowchart LR
    User((User)) -->|HTTPS| DNS["DNS ({{domain}})"]
    DNS --> Droplet
    subgraph Droplet["DigitalOcean droplet"]
        Nginx["nginx (TLS, reverse proxy)"] --> App["app container (Docker)"]
        App --> DB[("Postgres")]
    end
    Nginx -.->|certs| LE["Let's Encrypt"]
```

## Provisioned with

- **Terraform** — droplet, firewall, SSH key. (`infra/`)
- **Docker** — multi-stage image; the app runs as a container.
- **nginx + systemd** — TLS termination, reverse proxy, keep-alive.
- **Let's Encrypt** — HTTPS certificates (auto-renew).

## Runbook

**Deploy:**
```bash
{{e.g. terraform apply  →  docker build/push  →  ssh deploy script}}
```

**Roll back:** {{how — previous image tag / git revert + redeploy}}

**Logs:** {{where — journalctl -u app / docker logs}}

**Restart:** {{command}}

## Environment variables

| Var | Purpose | Set where |
|---|---|---|
| `DATABASE_URL` | Postgres connection | server env (not the image) |
| `SESSION_SECRET` | signs sessions | server env |
| `{{VAR}}` | {{purpose}} | {{where}} |

## Pre-ship hygiene (verified at Stage 9)

- [ ] HTTPS on; HTTP redirects to HTTPS
- [ ] Secrets in server env, not baked into the image or committed
- [ ] Postgres not exposed to the public internet
- [ ] Default credentials changed

> Diagram regenerated from the Terraform + Docker config at Stage 9. Source of truth: the config.
