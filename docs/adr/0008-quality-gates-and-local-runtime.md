# ADR 0008: Quality gates and local runtime

- Status: Proposed
- Date: 2026-12-10

## Context

The app is a demo for one developer and a reviewer. The reviewer can install Node. Postgres is the piece that is painful to install by hand, and the Next.js dev server is the piece that is painful to run inside Docker. There is no deployment host yet.

## Decision

Local check and CI run the same quality gate. Docker starts only the database.

- Node.js 22, pinned in `.nvmrc`. The package manager is pnpm.
- Biome formats and lints. Vitest runs tests. `pnpm check` is Biome, then `next typegen`, then `tsc --noEmit`, then Vitest.
- GitHub Actions runs `pnpm check` and `pnpm build` on pull requests and on pushes to `main`.
- Lefthook runs Biome on staged files at commit time. The full test suite stays in CI.
- Docker Compose starts Postgres 17 and nothing else. The app runs on the host with `pnpm dev`. `pnpm db:up` and `pnpm db:down` wrap Compose.
- The Next.js app is not given its own image until there is a host to deploy to.
- Once a schema exists, tests apply the committed migrations to PGlite so `pnpm check` does not need Docker. Behavior PGlite does not share with PostgreSQL, including advisory locks, is tested against the Compose database.

## Consequences

- A reviewer needs Node, pnpm, and Docker. They do not need a database installed on the machine.
- CI does not build a container, so a future Dockerfile will not be exercised until a later record adds that job.
- Port 5432 needs to be free for Compose.
- The dev loop stays on the host, with the normal Next.js reload.
