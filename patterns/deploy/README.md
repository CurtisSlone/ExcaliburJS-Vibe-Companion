# Deploy pattern (Stage 9)

Everything to put the app on a real server: production Docker images, Terraform for a DigitalOcean droplet,
and an nginx reverse-proxy config. The step-by-step that uses these is
[`../../recipes/deploy-to-a-vps.md`](../../recipes/deploy-to-a-vps.md).

```
deploy/
├── dockerfiles/     # 4 production Dockerfiles (default / alpine / distroless / api-only) + .dockerignore
├── terraform/       # a single DO droplet: provider, droplet, firewall, DNS, cloud-init
└── nginx.conf       # reverse proxy :80/:443 → app container on :3000 (certbot adds TLS)
```

Topology: **one droplet** running your app container (which serves API + frontend) behind nginx with a
Let's Encrypt cert. Beginner-scale and cheap (~$6/mo). VPC/bastion/managed-DB/load-balancer is the
advanced path — see Premium `production-engineering`
for the real thing.

Provenance: Dockerfiles + nginx authored from standard practice; Terraform informed by MIT/Apache DigitalOcean
sources (no code copied).
