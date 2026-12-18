-- audit_log: append-only (DATA_MODEL.md). The app role may only SELECT and INSERT.
-- Default privileges (infra/docker/postgres-init.sql) grant website_app full DML on new tables,
-- so every right is revoked first and only the two allowed ones are granted back.
CREATE TABLE audit_log (
  id uuid PRIMARY KEY,
  actor text NOT NULL,
  action text NOT NULL,
  record_type text NOT NULL,
  record_id text NOT NULL,
  before jsonb,
  after jsonb,
  at timestamptz NOT NULL DEFAULT now()
);

REVOKE ALL ON audit_log FROM PUBLIC;
REVOKE ALL ON audit_log FROM website_app;
GRANT SELECT, INSERT ON audit_log TO website_app;

-- The migration bookkeeping table is for the migrator only.
REVOKE ALL ON schema_migrations FROM PUBLIC;
REVOKE ALL ON schema_migrations FROM website_app;
