terraform {
  required_version = ">= 1.17.0"

  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "5.16.0"
    }
  }

  # Remote state is not configured: the storage account for it does not exist yet (see README.md, "Missing").
}

provider "azurerm" {
  features {}
  subscription_id = var.subscription_id
}
