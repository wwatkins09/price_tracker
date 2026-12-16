# Price Tracker

A portfolio app for tracking the price of a product URL. This repository currently holds the skeleton and the proposed decisions. Product behavior is not built yet.

## Layout

```
src/app              Next.js routes
src/domain           Business rules
src/application      Use cases
src/infrastructure   Database, HTTP, and other adapters
src/components       Shared UI
docs/adr             Architecture decision records
tests/unit
tests/integration
```

Domain and application stay empty until a record needs them. Database code for the approved ADR 0003 lives in `src/infrastructure/db`. Status for each record is in `docs/adr`.

## Commands

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm check        # format, lint, types, tests
pnpm db:up        # Postgres in Docker
pnpm db:migrate   # apply committed SQL migrations
pnpm db:generate  # write SQL migrations from the Drizzle schema
pnpm db:down
```

Node.js 22 is pinned in `.nvmrc`. Postgres is the only service in `docker-compose.yml`. ADR 0003 is approved: the schema is Drizzle in `src/infrastructure/db`, SQL migrations are committed in `drizzle/`, and tests apply those migrations to PGlite.
