# Terraform — a DigitalOcean droplet (Stage 9)

Provisions **one droplet** to run the app, plus a locked-down firewall (SSH/HTTP/HTTPS only), optional DNS,
and Docker installed on first boot. Beginner scope — a single VPS, not a VPC/bastion/managed-DB architecture.

## Files

- `main.tf` — provider, droplet, SSH-key data source, firewall, optional DNS A record.
- `variables.tf` — token, SSH key name, region, size, image, optional domain.
- `outputs.tf` — the droplet IP, an `ssh` command, the URL.
- `cloud-init.yaml` — first-boot setup (Docker, nginx, certbot).

## Use it

```bash
# 1. Create a DO API token (DigitalOcean → API → Tokens) and upload an SSH key (Settings → Security).
export TF_VAR_do_token=dop_v1_xxx           # never commit this
terraform init
terraform plan  -var ssh_key_name="my-laptop" -var domain="example.com"
terraform apply -var ssh_key_name="my-laptop" -var domain="example.com"
terraform output ssh                         # → ssh root@<ip>
```

Cost: the default `s-1vcpu-1gb` is ~$6/mo (new accounts get a $200 credit). `terraform destroy` tears it all
down when you're done.

## What this does NOT do

It provisions the box; it doesn't put your app on it. That's the deploy recipe
([`../../../recipes/deploy-to-a-vps.md`](../../../recipes/deploy-to-a-vps.md)): build + push the image, run
the container, point nginx at it, and get HTTPS with certbot.

## Provenance

Authored from standard DigitalOcean Terraform conventions, informed by **terraform-digitalocean-droplet**
(MIT) and the **DigitalOcean sample architectures** (Apache-2.0, © Mason Egger / DigitalOcean). No code
copied.
