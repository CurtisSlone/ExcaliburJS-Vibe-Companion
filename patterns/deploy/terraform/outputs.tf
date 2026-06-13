output "droplet_ip" {
  value       = digitalocean_droplet.app.ipv4_address
  description = "Public IPv4 of the droplet."
}

output "ssh" {
  value       = "ssh root@${digitalocean_droplet.app.ipv4_address}"
  description = "Copy-paste to connect."
}

output "url" {
  value       = var.domain == "" ? "http://${digitalocean_droplet.app.ipv4_address}" : "https://${var.domain}"
  description = "Where the app will be reachable once deployed."
}
