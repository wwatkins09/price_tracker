# Architecture decision records

These records are proposals until the project owner marks them Accepted. Drafting a record does not accept it, and the behavior it describes is not built while it is still Proposed.

An architectural decision is one that would be costly to reverse, or one a reader needs in order to understand why the repo looks the way it does. A later change adds a new record and marks the old one superseded. Accepted text stays in place.

| Record                                          | Status   | Decision                                                                 |
| ----------------------------------------------- | -------- | ------------------------------------------------------------------------ |
| [0001](0001-record-architecture-decisions.md)   | Approved | Keep ADRs in this format, and accept them only with the owner's approval |
| [0002](0002-nextjs-modular-monolith.md)         | Approved | One Next.js app, with a domain that does not import the framework        |
| [0003](0003-postgresql-and-drizzle.md)          | Proposed | PostgreSQL, Drizzle, and committed SQL migrations                        |
| [0004](0004-server-side-sessions.md)            | Proposed | Email and password, with the session kept in Postgres                    |
| [0005](0005-structured-data-price-fetching.md)  | Proposed | Read public price data from the product page                             |
| [0006](0006-in-process-scheduler.md)            | Proposed | Recheck prices from inside the app process                               |
| [0007](0007-money-as-minor-units.md)            | Proposed | Store money as integer minor units plus a currency code                  |
| [0008](0008-quality-gates-and-local-runtime.md) | Proposed | What runs locally, in tests, and in CI                                   |
