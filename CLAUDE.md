@AGENTS.md

# Price Tracker

See `README.md` for the layout and commands.

## Decision records

Architecture decisions live in `docs/adr`. ADR 0001 defines the process.

- Check a record's status before building what it describes. Do not write code for a record that is still `Proposed`.
- Only the project owner accepts a record. Draft new ones as `Proposed`, and never change a status to `Accepted` without the owner's explicit approval.
- Do not rewrite the decision in an accepted record. Draft a new record that supersedes it.

## Code

- `src/domain` imports only from itself. `src/application` imports only from itself and `src/domain`. Neither may import packages, including Next.js, React, and Drizzle. `tests/unit/layer-imports.test.ts` enforces this.
- After changing `src/infrastructure/db/schema.ts`, run `pnpm db:generate` and commit the new files in `drizzle/`. Do not edit a migration that is already committed. CI fails if the SQL and the schema differ.

## Before finishing

Run `pnpm check`. It covers formatting, lint, types, and tests, and does not need Docker. Use `pnpm format` to fix formatting.
