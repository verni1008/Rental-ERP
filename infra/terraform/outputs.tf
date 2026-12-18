output "resource_group" {
  value = azurerm_resource_group.main.name
}

output "front_door_hostname" {
  value = azurerm_cdn_frontdoor_endpoint.main.host_name
}

output "registry_login_server" {
  value = azurerm_container_registry.main.login_server
}

output "key_vault_uri" {
  value = azurerm_key_vault.main.vault_uri
}
