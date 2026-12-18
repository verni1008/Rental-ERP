# Container Apps for site, api, worker and umami. One user-assigned identity is used for registry pull,
# Key Vault and Blob access (SECURITY.md: Managed Identity from Container Apps).

resource "azurerm_user_assigned_identity" "apps" {
  name                = "id-${local.name}"
  location            = azurerm_resource_group.main.location
  resource_group_name = azurerm_resource_group.main.name
  tags                = local.tags
}

resource "azurerm_role_assignment" "acr_pull" {
  scope                = azurerm_container_registry.main.id
  role_definition_name = "AcrPull"
  principal_id         = azurerm_user_assigned_identity.apps.principal_id
}

resource "azurerm_role_assignment" "key_vault_secrets" {
  scope                = azurerm_key_vault.main.id
  role_definition_name = "Key Vault Secrets User"
  principal_id         = azurerm_user_assigned_identity.apps.principal_id
}

resource "azurerm_role_assignment" "blob" {
  scope                = azurerm_storage_account.main.id
  role_definition_name = "Storage Blob Data Contributor"
  principal_id         = azurerm_user_assigned_identity.apps.principal_id
}

resource "azurerm_container_app_environment" "main" {
  name                       = "cae-${local.name}"
  location                   = azurerm_resource_group.main.location
  resource_group_name        = azurerm_resource_group.main.name
  log_analytics_workspace_id = azurerm_log_analytics_workspace.main.id
  tags                       = local.tags
}

locals {
  apps = {
    site   = { image = var.images.site, port = 3100, external = true, env = { SITE_PORT = "3100" } }
    api    = { image = var.images.api, port = 3200, external = true, env = { API_PORT = "3200" } }
    worker = { image = var.images.worker, port = 3202, external = false, env = { WORKER_PORT = "3202" } }
    umami  = { image = var.images.umami, port = 3000, external = true, env = {} }
  }

  # Non-secret settings shared by the website apps. Secrets (see .env.example) are Key Vault
  # references and are NOT wired yet: see README.md, "Missing".
  common_env = {
    NODE_ENV                              = "production"
    APP_ENV                               = var.environment
    SITE_URL                              = var.site_url
    BLOB_CONTAINER                        = azurerm_storage_container.media.name
    APPLICATIONINSIGHTS_CONNECTION_STRING = azurerm_application_insights.main.connection_string
  }
}

resource "azurerm_container_app" "app" {
  for_each = local.apps

  name                         = "ca-${each.key}-${var.environment}"
  container_app_environment_id = azurerm_container_app_environment.main.id
  resource_group_name          = azurerm_resource_group.main.name
  revision_mode                = "Multiple"
  tags                         = local.tags

  identity {
    type         = "UserAssigned"
    identity_ids = [azurerm_user_assigned_identity.apps.id]
  }

  registry {
    server   = azurerm_container_registry.main.login_server
    identity = azurerm_user_assigned_identity.apps.id
  }

  ingress {
    external_enabled = each.value.external
    target_port      = each.value.port
    transport        = "http"

    traffic_weight {
      latest_revision = true
      percentage      = 100
    }
  }

  template {
    min_replicas = 1
    max_replicas = 3

    container {
      name   = each.key
      image  = each.value.image
      cpu    = 0.5
      memory = "1Gi"

      dynamic "env" {
        for_each = merge(each.key == "umami" ? {} : local.common_env, each.value.env)
        content {
          name  = env.key
          value = env.value
        }
      }

      liveness_probe {
        transport = "HTTP"
        port      = each.value.port
        path      = each.key == "api" || each.key == "worker" ? "/health/live" : "/"
      }
    }
  }

  depends_on = [azurerm_role_assignment.acr_pull]
}
