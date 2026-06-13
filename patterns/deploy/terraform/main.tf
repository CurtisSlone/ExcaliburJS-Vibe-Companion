# Provision a single DigitalOcean droplet to run the app, with a locked-down firewall and optional DNS.
#
# Authored from standard DigitalOcean Terraform conventions, informed by the MIT terraform-digitalocean-droplet
# and the Apache-2.0 DigitalOcean sample architectures.
# Beginner scope: ONE droplet (no VPC/bastion/managed-DB — that's the Premium/advanced path).

terraform {
  required_version = ">= 1.5"
  required_providers {
    digitalocean = {
      source  = "digitalocean/digitalocean"
      version = "~> 2.0"
    }
  }
}

provider "digitalocean" {
  token = var.do_token
}

# Reference an SSH key you already uploaded to DigitalOcean (Settings → Security → SSH Keys).
data "digitalocean_ssh_key" "main" {
  name = var.ssh_key_name
}

resource "digitalocean_droplet" "app" {
  name       = var.app_name
  region     = var.region
  size       = var.size
  image      = var.image
  ssh_keys   = [data.digitalocean_ssh_key.main.id]
  user_data  = file("${path.module}/cloud-init.yaml") # installs Docker on first boot
  monitoring = true
  tags       = [var.app_name]
}

# Firewall: allow only SSH (22), HTTP (80), HTTPS (443) inbound; all outbound.
resource "digitalocean_firewall" "app" {
  name        = "${var.app_name}-fw"
  droplet_ids = [digitalocean_droplet.app.id]

  dynamic "inbound_rule" {
    for_each = ["22", "80", "443"]
    content {
      protocol         = "tcp"
      port_range       = inbound_rule.value
      source_addresses = ["0.0.0.0/0", "::/0"]
    }
  }

  outbound_rule {
    protocol              = "tcp"
    port_range            = "1-65535"
    destination_addresses = ["0.0.0.0/0", "::/0"]
  }
  outbound_rule {
    protocol              = "udp"
    port_range            = "1-65535"
    destination_addresses = ["0.0.0.0/0", "::/0"]
  }
}

# Optional: point a domain you manage in DigitalOcean at the droplet. Skipped if var.domain is "".
resource "digitalocean_record" "app" {
  count  = var.domain == "" ? 0 : 1
  domain = var.domain
  type   = "A"
  name   = "@"
  value  = digitalocean_droplet.app.ipv4_address
  ttl    = 300
}
