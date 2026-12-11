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

The layer folders are empty on purpose. Each decision in `docs/adr` is **Proposed**. It becomes Accepted only when the project owner says so, and the code for it waits until then.

## Commands

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm check        # format, lint, types, tests
pnpm db:up        # Postgres in Docker
pnpm db:down
```

Node.js 22 is pinned in `.nvmrc`. Postgres is the only service in `docker-compose.yml`. The database tools and schema are described in ADR 0003 and are not installed while that record is still proposed.
