# ADR 0004: Server-side sessions

- Status: Accepted
- Date: 2026-12-10

## Context

Each person has a private watchlist. The demo does not need social login, and it should run without an external identity provider. The session mechanism should be readable in the repository: an interviewer should be able to point at the table, the cookie, and the hash.

## Alternatives considered

| Alternative | Why it was not used |
| --- | --- |
| Auth library: [Better Auth](https://better-auth.com) | The strongest alternative. It supports email and password, database sessions, Drizzle, and rate limiting, and the Next.js docs recommend a library over custom code. It expects its own four core tables, with the password hash in `account`, so the `users` and `sessions` tables from [ADR 0003](0003-postgresql-and-drizzle.md) would be reworked. The cookie, token, and hash handling would live in the package, and showing that code is a goal of this repository. |
| Stateless session: a signed or encrypted cookie, such as a JWT | No `sessions` table and no session lookup. A copied cookie stays valid until it expires unless the server keeps a list of revoked ones, which brings the table back. The app already reads Postgres to show a watchlist, so the lookup it saves is small. |
| Social login (OAuth) | No password to store, and account recovery belongs to the provider. It needs an app registered with each provider and secrets in every environment, including a reviewer's machine. |

## Decision

Accounts use an email and a password.

- Emails are stored in lowercase. The `users.email` column is unique.
- Passwords are hashed with Argon2id, using `@node-rs/argon2`, before they are written. The hash lives in `users.password_hash`. A password must be at least 12 characters.
- A session is a random token. The cookie holds the token. The `sessions` table stores only a SHA-256 hash of it, plus `expires_at`.
- The cookie is `HttpOnly`, `SameSite=Lax`, and `Path=/`. `Secure` is set in production. The session lasts 14 days from login and is not extended on each request.
- Logging in creates a new session row. Logging out deletes that row.
- There is no OAuth in this version.

A new account must verify its email before it can log in.

- `users.email_verified_at` is null until the email is verified. Login reads this column, not `email_verifications`.
- `email_verifications` holds the pending link: `user_id`, a SHA-256 hash of a random token, and `expires_at`. `user_id` is unique, so a user has at most one working link, and sending another replaces it. Deleting a user deletes the row. Both are a new migration on the schema from [ADR 0003](0003-postgresql-and-drizzle.md).
- The link lasts 24 hours. It opens a page that asks for the account's password, so a mail scanner that opens the link does not verify anything. Confirming sets `email_verified_at` and deletes the row in one transaction.
- Signing up again with an unverified email replaces the password hash and the link. A person who registers someone else's address therefore cannot hold it. Because confirming needs both the link and the password, the owner opening that person's link does not activate an account whose password the other person knows.
- Mail is sent through a port in `src/application`. The local implementation prints the link to the terminal. The provider for a deployed app is chosen when there is a host.

Attempts are limited with counts kept in Postgres.

| Action | Per email | Per IP address |
| --- | --- | --- |
| Failed login | 5 per 15 minutes | 20 per 15 minutes |
| Verification email, from sign-up or resend | 1 per minute and 3 per hour | 10 per hour |
| Wrong password on the confirm page | 5 per 15 minutes | 20 per 15 minutes |

- A `rate_limits` table holds a key, a count, and an expiry. It is part of the same migration. Counts in memory would reset on a restart and would not be shared if a host runs more than one copy of the app.
- An attempt is counted before the password is checked, in one atomic statement, so parallel guesses cannot pass the limit. A successful login clears the count for that email.
- Limits per IP address start when the app is deployed behind a host that sets the client address reliably. Before that, the header that carries it can be forged.
- Login, sign-up, and resend respond the same way whether or not the account exists. Login says that an email is unverified only after the password is correct.

Authorization is "the signed-in user owns this row." Product and snapshot queries are scoped by `user_id`.

## Why this approach

Two constraints decide it: the app runs with only Node and Postgres, and a reader can follow sign-in from the form to the table.

- Social login needs an account with an outside provider before anyone can sign in.
- A stateless cookie meets both constraints, but gives up immediate logout on the server to save one indexed lookup.
- Better Auth also meets the first constraint. It loses only on the second.

The cost is that this repository owns security-sensitive code that a library would otherwise maintain. The scope is kept small to limit that: one sign-in method, a standard password hash, random tokens stored only as hashes, and no custom cryptography.

This choice fits a demo. If the app were to hold real users' accounts, or needed password reset or a second sign-in method, a new record should reconsider Better Auth before that code is written by hand.

## Consequences

- A database copy does not contain live session or verification tokens, only hashes.
- Revoking a session is a row delete. There is no token blocklist to operate.
- A reviewer can verify an account from the terminal output, without a mail provider. A deployed app cannot accept new accounts until a provider is configured.
- Password reset is out of scope in this version, so an account that loses its password stays lost. The mail port added here is what a reset would use.
- `@node-rs/argon2` is a native dependency and will be added with the sign-in implementation, along with the route handlers that set the cookie.
- Rate limiting is part of that same implementation, not a separate service. Each limited attempt costs a database write, and expired rows need to be deleted.
- Someone who keeps failing logins for an email can keep its owner from logging in while they continue. The window is short, the account is never locked permanently, and existing sessions keep working.
