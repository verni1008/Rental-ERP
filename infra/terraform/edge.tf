# Azure Front Door in front of the site and the API, with a WAF (SECURITY.md, ADR-017).

resource "azurerm_cdn_frontdoor_profile" "main" {
  name                = "afd-${local.name}"
  resource_group_name = azurerm_resource_group.main.name
  sku_name            = var.front_door_sku
  tags                = local.tags
}

resource "azurerm_cdn_frontdoor_endpoint" "main" {
  name                     = "fde-${local.name}"
  cdn_frontdoor_profile_id = azurerm_cdn_frontdoor_profile.main.id
  tags                     = local.tags
}

resource "azurerm_cdn_frontdoor_origin_group" "app" {
  for_each = toset(["site", "api"])

  name                     = "og-${each.key}"
  cdn_frontdoor_profile_id = azurerm_cdn_frontdoor_profile.main.id

  load_balancing {}

  health_probe {
    path                = each.key == "api" ? "/health/live" : "/"
    protocol            = "Https"
    interval_in_seconds = 60
    request_type        = "GET"
  }
}

resource "azurerm_cdn_frontdoor_origin" "app" {
  for_each = toset(["site", "api"])

  name                           = "origin-${each.key}"
  cdn_frontdoor_origin_group_id  = azurerm_cdn_frontdoor_origin_group.app[each.key].id
  enabled                        = true
  host_name                      = azurerm_container_app.app[each.key].ingress[0].fqdn
  origin_host_header             = azurerm_container_app.app[each.key].ingress[0].fqdn
  certificate_name_check_enabled = true
  https_port                     = 443
}

resource "azurerm_cdn_frontdoor_route" "api" {
  name                          = "route-api"
  cdn_frontdoor_endpoint_id     = azurerm_cdn_frontdoor_endpoint.main.id
  cdn_frontdoor_origin_group_id = azurerm_cdn_frontdoor_origin_group.app["api"].id
  cdn_frontdoor_origin_ids      = [azurerm_cdn_frontdoor_origin.app["api"].id]
  patterns_to_match             = ["/api/*"]
  supported_protocols           = ["Https"]
  forwarding_protocol           = "HttpsOnly"
  https_redirect_enabled        = true
}

resource "azurerm_cdn_frontdoor_route" "site" {
  name                          = "route-site"
  cdn_frontdoor_endpoint_id     = azurerm_cdn_frontdoor_endpoint.main.id
  cdn_frontdoor_origin_group_id = azurerm_cdn_frontdoor_origin_group.app["site"].id
  cdn_frontdoor_origin_ids      = [azurerm_cdn_frontdoor_origin.app["site"].id]
  patterns_to_match             = ["/*"]
  supported_protocols           = ["Https"]
  forwarding_protocol           = "HttpsOnly"
  https_redirect_enabled        = true
}

resource "azurerm_cdn_frontdoor_firewall_policy" "main" {
  name                = replace("waf${local.name}", "-", "")
  resource_group_name = azurerm_resource_group.main.name
  sku_name            = azurerm_cdn_frontdoor_profile.main.sku_name
  mode                = "Prevention"
  tags                = local.tags

  # Managed rules and bot protection need the Premium SKU.
  dynamic "managed_rule" {
    for_each = var.front_door_sku == "Premium_AzureFrontDoor" ? { default = "Microsoft_DefaultRuleSet", bot = "Microsoft_BotManagerRuleSet" } : {}
    content {
      type    = managed_rule.value
      version = managed_rule.key == "default" ? "2.1" : "1.1"
      action  = "Block"
    }
  }

  # Rate limit in front of the API (INTEGRATIONS.md: a second layer after the application's own limits).
  custom_rule {
    name                           = "RateLimitApi"
    enabled                        = true
    priority                       = 100
    type                           = "RateLimitRule"
    rate_limit_duration_in_minutes = 1
    rate_limit_threshold           = 300
    action                         = "Block"

    match_condition {
      match_variable = "RequestUri"
      operator       = "Contains"
      match_values   = ["/api/"]
    }
  }
}

resource "azurerm_cdn_frontdoor_security_policy" "main" {
  name                     = "sp-${local.name}"
  cdn_frontdoor_profile_id = azurerm_cdn_frontdoor_profile.main.id

  security_policies {
    firewall {
      cdn_frontdoor_firewall_policy_id = azurerm_cdn_frontdoor_firewall_policy.main.id

      association {
        patterns_to_match = ["/*"]

        domain {
          cdn_frontdoor_domain_id = azurerm_cdn_frontdoor_endpoint.main.id
        }
      }
    }
  }
}
