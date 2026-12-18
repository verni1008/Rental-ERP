# Local infrastructure

Docker Compose runs the local services (values match `.env.example`).

```sh
cp .env.example .env
docker compose up -d          # PostgreSQL 16 + pgvector, Redis, Azurite, Mailpit, Umami
docker compose ps             # all services should be healthy
docker compose down           # stop (add -v to delete the data volumes)
```

| Service        | Host port                           | Notes                                                                                     |
| -------------- | ----------------------------------- | ----------------------------------------------------------------------------------------- |
| PostgreSQL     | 5433                                | database `website`; roles `website_migrator` and `website_app`; separate `umami` database |
| Redis          | 6380                                |                                                                                           |
| Azurite (blob) | 10000                               |                                                                                           |
| Mailpit        | SMTP 1026, UI http://localhost:8026 |                                                                                           |
| Umami          | http://localhost:3300               | first sign-in `admin` / `umami`, change it                                                |

The init SQL (`infra/docker/postgres-init.sql`) runs only when the Postgres volume is empty; run `docker compose down -v` to re-run it.
