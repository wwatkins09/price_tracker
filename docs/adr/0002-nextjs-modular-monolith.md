# ADR 0002: Next.js modular monolith

- Status: Approved
- Date: 2026-12-10

## Context

The product is a signed-in web app: a person saves product URLs, the app checks prices, and the history is shown in a browser. The repository needs to be understandable in an interview. The domain rules (what a price is, when a drop counts) should still be readable without starting from the framework.

## Alternatives considered

| Alternative | Why it was not used |
| --- | --- |
| Split frontend and API | The only client is the browser. A separate frontend and HTTP API would add a second process, a contract between them, and another deploy before any second client exists. |
| Multi-service repo | Sign-in, price checks, and history are one flow. Separate services would add network boundaries and deploys this product does not need yet. |
| Next.js app with rules in the routes | One process would be enough, but a price and a drop would live in route handlers and components. A reader would have to start from the framework to find them. |

## Decision

The system is one Next.js application on the App Router, in TypeScript, styled with Tailwind.

Code is split by dependency direction:

- `src/domain` holds business rules. It imports neither Next.js, React, the database, nor the application layer.
- `src/application` holds use cases and the ports they need, such as the price reader. It may import the domain and nothing outward.
- `src/infrastructure` implements those ports: Postgres, HTTP, passwords.
- `src/app` holds routes. Shared UI goes in `src/components`.

Untrusted input, including form payloads and fetched HTML, is parsed at the infrastructure or route edge with Zod. The domain receives values it already considers valid.

Cache Components and partial prefetching stay on. Signed-in pages will mix a static shell with per-user data, which is the case that feature is for.

Once this record is accepted, a unit test will fail CI if `src/domain` or `src/application` import a module outside their allowed roots.

## Consequences

- There is one process to run and one deployable, until a later record says otherwise.
- Use cases can be tested without rendering a page or opening a database.
- The price reader will be a port. Replacing how a page is read does not rewrite the watchlist rules.
- Routes that read cookies or other request data need a Suspense boundary, because Cache Components are enabled.
- Zod is added with the first form and the first parser, not before there is a boundary to validate.
