# ADR 0006: In-process scheduler

- Status: Proposed
- Date: 2026-12-10

## Context

Saved products should be checked again without someone opening the page. A separate worker process would be a second thing to run, and this demo is one application. The check still has to be safe if two copies of the server are started by accident.

## Decision

Rechecks run inside the Next.js Node.js process.

- `src/instrumentation.ts` exports `register`. When `NEXT_RUNTIME` is `nodejs`, it starts the loop and returns. The server does not wait for a fetch before it can handle requests.
- A flag in the module stops a second loop from starting in the same process. A Postgres advisory lock stops a second process from checking the same rows.
- Each product has `next_check_at`. The loop reads a small batch of due products and fetches them one at a time.
- The default gap between checks for a product is 12 hours.
- A failed check still moves `next_check_at` forward, so a page that is down is not requested again immediately.

## Consequences

- One process is the whole system, until a later record splits a worker out.
- Two servers can share the work only if they share Postgres, because the lock lives there.
- A dev reload can call `register` again. The in-process flag and the database lock are what keep that from double-fetching.
- There is no queue to operate.
