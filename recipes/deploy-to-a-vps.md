# Recipe — Deploy to a VPS (Stage 9)

Get the app onto a real DigitalOcean droplet, at a real domain, over HTTPS. Uses the deploy pattern:
a production Dockerfile + Terraform + nginx + Let's Encrypt. The end state is one droplet running your app
container behind nginx with a TLS cert.

> Prereqs: a DigitalOcean account + API token, an SSH key uploaded to DO, a container registry (DO Container
> Registry or Docker Hub), and optionally a domain you manage in DO.

## Step 1 — Build & push the image

Pick a Dockerfile from `patterns/deploy/dockerfiles/` (default to `Dockerfile`), copy it + `.dockerignore`
to your repo root, then:

```bash
docker build -t registry.digitalocean.com/<you>/my-app:latest .
docker push registry.digitalocean.com/<you>/my-app:latest
```

- **Lesson (why):** the `hosting-ops/deploy` lesson on Skool (Docker on the server).
- **Verify:** the image runs locally — `docker run -p 3000:3000 --env-file .env my-app` → `/api/health` is 200.

## Step 2 — Provision the droplet (Terraform)

```bash
cd infra   # where you put patterns/deploy/terraform/*
export TF_VAR_do_token=dop_v1_xxx
terraform init
terraform apply -var ssh_key_name="my-laptop" -var domain="example.com"
terraform output ssh
```

- **Pattern (how):** `patterns/deploy/terraform/`.
- **Lesson (why):** the `hosting-ops/provisioning` lesson on Skool.
- **Verify:** `terraform output droplet_ip` returns an IP; you can `ssh root@<ip>`; the firewall allows only
  22/80/443.

## Step 3 — Run the app on the droplet

The database: simplest durable option is **DO Managed Postgres** (point `DATABASE_URL` at it); cheapest is a
`postgres` container with a volume. Then run the app:

```bash
ssh root@<ip>
# create /root/.env with DATABASE_URL, BETTER_AUTH_SECRET, BETTER_AUTH_URL, PORT=3000
docker login registry.digitalocean.com
docker run -d --name app --restart unless-stopped -p 127.0.0.1:3000:3000 \
  --env-file /root/.env registry.digitalocean.com/<you>/my-app:latest
docker exec app node server/dist/migrate.js   # or run drizzle-kit migrate against the prod DB
```

- **Security checkpoint:** bind the app to `127.0.0.1:3000` (not `0.0.0.0`) so only nginx reaches it; secrets
  live in `/root/.env`, never in the image; the DB isn't exposed publicly.
- **Verify:** `curl localhost:3000/api/health` on the droplet returns 200.

## Step 4 — nginx + HTTPS

```bash
# copy patterns/deploy/nginx.conf → /etc/nginx/sites-available/my-app (edit server_name)
ln -s /etc/nginx/sites-available/my-app /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx
certbot --nginx -d example.com         # provisions the cert + adds the http→https redirect
```

- **Lesson (why):** the `hosting-ops/domains` lesson on Skool (DNS + HTTPS with Let's Encrypt).
- **Verify:** `https://example.com` serves the app over HTTPS; HTTP redirects to HTTPS.

## Step 5 — Documentation (automatic)

Generate `docs/deployment.md` from the real config — the **Mermaid infra diagram**
(droplet → nginx → docker → DNS → HTTPS), the runbook (deploy / roll back / where logs are: `docker logs app`,
`journalctl -u nginx`), and the env-var table. Template: `docs-templates/deployment.md`.

## Updating & rolling back

- **Update:** rebuild + push a new tag, then on the droplet `docker pull … && docker stop app && docker rm app
  && docker run …` (or a 3-line deploy script).
- **Roll back:** `docker run …` the previous image tag. Keep the last few tags in your registry.

## Pre-ship hygiene pass (do once before sharing the URL)

- [ ] HTTPS on; HTTP redirects.
- [ ] Secrets in `/root/.env` / managed-DB, not in the image or git.
- [ ] App bound to `127.0.0.1`; Postgres not publicly reachable.
- [ ] `terraform destroy` is your off-switch — you know the monthly cost (`terraform output`, the droplet size).
