# ADR 0003: PostgreSQL and Drizzle

- Status: Approved
- Date: 2026-12-10

## Context

Users, sessions, products, and price history are relational: a user has many products, a product has many checks, and a check is either a price or a recorded failure. The schema needs to be reviewable as SQL. The app is a small demo, so the database should start with one command and still be the same engine an interviewer expects to see in production.

## Alternatives considered

| Alternative | Why it was not used |
| --- | --- |
| SQLite | The database is a file, so a demo can open it with no server. Users, sessions, and the scheduler write at the same time, and the scheduler's lock is a Postgres advisory lock. An interviewer would read SQLite as the piece replaced before production. |
| A JSON file | Rows in a file, with nothing to start. The schema would not be SQL, so the constraint that a check is either a price or a recorded failure would live only in application code. |
| PGlite as the application database | Embedded PostgreSQL, so no server has to start. It does not provide the server behavior this app relies on, including advisory locks. Tests use PGlite; the running app uses PostgreSQL. See [ADR 0008](0008-quality-gates-and-local-runtime.md). |

## Decision

PostgreSQL 17 is the application database. The schema will be described in TypeScript with Drizzle, in `src/infrastructure/db/schema.ts`. `drizzle-kit generate` will write SQL migrations into `drizzle/`, and those files will be committed. The app will apply them with `pnpm db:migrate`. CI will run `pnpm db:generate` and fail if the committed SQL has drifted from the schema.

The schema is:

- `users` and `sessions`
- `products`, unique per user and URL, with `next_check_at` for the scheduler
- `price_snapshots`, with a check constraint so a successful row has a non-negative amount and a currency, and a failed row has neither

The app will connect with `postgres` (postgres.js) through a `getDb()` helper, using `DATABASE_URL`. Automated tests will apply the same migrations to PGlite, an embedded PostgreSQL, so the suite does not need a server. That split is recorded in [ADR 0008](0008-quality-gates-and-local-runtime.md).

## Consequences

- Schema review happens in the SQL files, not only in the TypeScript.
- A column change is a new migration. History already stored in `price_snapshots` is not rewritten.
- Tests can miss behavior that PGlite does not share with PostgreSQL, including advisory locks. The scheduler's lock is covered against PostgreSQL when that loop is built.
- Local development needs a Postgres server. Compose starts one; see ADR 0008.
