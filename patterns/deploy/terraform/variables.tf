variable "do_token" {
  type        = string
  sensitive   = true
  description = "DigitalOcean API token (create one in API → Tokens). Pass via TF_VAR_do_token, never commit it."
}

variable "ssh_key_name" {
  type        = string
  description = "Name of an SSH key ALREADY uploaded to your DigitalOcean account."
}

variable "app_name" {
  type        = string
  default     = "my-app"
  description = "Used to name the droplet, firewall, and tag."
}

variable "region" {
  type        = string
  default     = "nyc3"
  description = "DO region slug (nyc3, sfo3, ams3, sgp1, …). Pick one near your users."
}

variable "size" {
  type        = string
  default     = "s-1vcpu-1gb" # ~$6/mo; the smallest that comfortably runs Postgres + the app
  description = "Droplet size slug."
}

variable "image" {
  type        = string
  default     = "ubuntu-24-04-x64"
  description = "Base OS image."
}

variable "domain" {
  type        = string
  default     = ""
  description = "Optional: a domain you manage in DigitalOcean to point at the droplet. Empty = skip DNS."
}
