variable "subscription_id" {
  type        = string
  description = "Azure subscription (the same one as RentalOS; the website gets its own resource group)."
}

variable "environment" {
  type        = string
  description = "staging or production. Preview environments are per pull request and not defined here."
  validation {
    condition     = contains(["staging", "production"], var.environment)
    error_message = "environment must be staging or production."
  }
}

variable "location" {
  type        = string
  default     = "westeurope"
  description = "Azure West Europe, as SECURITY.md assumes (to be confirmed with Samarth)."
}

variable "postgres_admin_login" {
  type    = string
  default = "websiteadmin"
}

variable "postgres_admin_password" {
  type        = string
  sensitive   = true
  description = "Server administrator password. Supply from a secret store, never commit."
}

variable "postgres_sku" {
  type    = string
  default = "B_Standard_B1ms"
}

variable "front_door_sku" {
  type        = string
  default     = "Premium_AzureFrontDoor"
  description = "The managed WAF rule set needs Premium; Standard supports custom rules only (see README.md, Questions)."
}

variable "images" {
  type = object({
    site   = string
    api    = string
    worker = string
    umami  = string
  })
  description = "Container images (registry/name:tag) for each app."
}

variable "site_url" {
  type        = string
  description = "Public site URL (SITE_URL). The product name and domain are not final."
}
