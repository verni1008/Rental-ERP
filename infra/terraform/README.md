# Terraform: Azure staging and production (TASK-009)

One root module, one state per environment (`environment = staging | production`), in its own resource group in the same subscription as RentalOS (`tech-stack.md`). **Nothing here has been applied.** CI does not run Terraform.

Defines: resource group, Log Analytics + Application Insights, Container Registry, Key Vault (RBAC), Storage (Blob container `website-media`), PostgreSQL Flexible Server 16 (extensions `pg_trgm`, `vector`; databases `website` and `umami`), Azure Managed Redis, Communication Services Email, Container Apps (site, api, worker, umami) with a managed identity, Front Door with WAF.

```sh
cd infra/terraform
cp envs/staging.tfvars.example envs/staging.tfvars   # fill in; the file is git-ignored
export TF_VAR_postgres_admin_password=...            # never in a file
terraform init
terraform plan -var-file=envs/staging.tfvars         # review only
```

Checked on 18 December 2026 with Terraform 1.17.3 and azurerm 5.16.0: `terraform fmt -check` and `terraform validate` pass (after `terraform init -backend=false`). `plan` and `apply` were not run: there is no Azure subscription or credentials.

## Missing (Azure details the docs do not give)

- Subscription id, tenant, and who may apply. Service principal or OIDC credentials for any pipeline.
- Remote state: no storage account or backend configured.
- Final product name and domain: custom domains, TLS certificates, DNS, Front Door custom domain and the real `SITE_URL`.
- Region confirmation (West Europe is assumed, `SECURITY.md`).
- Key Vault secrets and their wiring into the Container Apps (`REVALIDATE_SECRET`, `FIELD_ENCRYPTION_KEY`, `DATABASE_URL`, `REDIS_URL`, ... from `.env.example`). Only non-secret settings are set today.
- Database roles `website_migrator`, `website_app`, `umami` and their grants (created by SQL after the server exists, as `infra/docker/postgres-init.sql` does locally), plus how migrations run in a deployment.
- Network design (private endpoints, VNet integration). Postgres and Redis are reachable per Azure defaults today.
- Production sizing: the docs give a monthly cost estimate only (US$150–250), not SKUs. Both environments use the same defaults.
- Preview deployment per pull request (Container Apps revision with a label): not written; it needs a deployment pipeline and credentials.
- Container image scanning (`SECURITY.md`): there are no Dockerfiles yet.
- Email sender domain: an Azure-managed domain is used; a custom sender domain needs DNS.

## Questions

- Front Door: the managed WAF rule set and bot protection need the Premium SKU, but `tech-stack.md` mentions Standard. With Standard the policy has only the rate-limit rule. Which one is intended? (`front_door_sku` selects.)
- Is Azure Managed Redis (`Balanced_B0`) the intended "smallest Managed Redis"?
- Are Umami's external ingress and the `umami` Container App public, or behind Front Door only?
