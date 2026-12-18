# RentalOS website

Public marketing, sales, trial-signup, help and developer site for RentalOS. Separate product from RentalOS; talks to it only through its public and platform APIs.

- Start with [CLAUDE.md](CLAUDE.md), then [docs/BRIEF-README.md](docs/BRIEF-README.md).
- Current state: [docs/MEMORY.md](docs/MEMORY.md). Next work: [docs/TASKS.md](docs/TASKS.md).

## Commands

`pnpm install` · `pnpm lint` · `pnpm typecheck` · `pnpm test` · `pnpm format:check`

## Layout

- `backend/` : API, worker and the shared packages (env, domain, db, api-contract, sdk-js, testing, config).
- `frontend/` : the Next.js site and its packages (ui, i18n). Not built yet.
- `docs/`, `infra/`, `docker-compose.yml` stay at the root. See ADR-025 in [docs/DECISIONS.md](docs/DECISIONS.md).
