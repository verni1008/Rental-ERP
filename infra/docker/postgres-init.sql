-- Runs once, on first start of an empty data volume (docker-entrypoint-initdb.d).
-- Local-only passwords; they match .env.example.

CREATE ROLE website_migrator LOGIN PASSWORD 'website_migrator';
CREATE ROLE website_app LOGIN PASSWORD 'website_app';
CREATE ROLE umami LOGIN PASSWORD 'umami';

-- Umami analytics database (separate from the website database).
CREATE DATABASE umami OWNER umami;

-- The migrator owns the website database and its objects; the app role only uses them.
ALTER DATABASE website OWNER TO website_migrator;

\connect website

CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS vector;

ALTER SCHEMA public OWNER TO website_migrator;
GRANT USAGE ON SCHEMA public TO website_app;
ALTER DEFAULT PRIVILEGES FOR ROLE website_migrator IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO website_app;
ALTER DEFAULT PRIVILEGES FOR ROLE website_migrator IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO website_app;
-- Table-level grants (for example the append-only audit_log) are set by the migrations (TASK-007).
