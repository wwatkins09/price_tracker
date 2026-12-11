# ADR 0004: Server-side sessions

- Status: Proposed
- Date: 2026-12-10

## Context

Each person has a private watchlist. The demo does not need social login, and it should run without an external identity provider. The session mechanism should be readable in the repository: an interviewer should be able to point at the table, the cookie, and the hash.

## Decision

Accounts use an email and a password.

- Emails are stored in lowercase. The `users.email` column is unique.
- Passwords are hashed with Argon2id, using `@node-rs/argon2`, before they are written. The hash lives in `users.password_hash`. A password must be at least 12 characters.
- A session is a random token. The cookie holds the token. The `sessions` table stores only a SHA-256 hash of it, plus `expires_at`.
- The cookie is `HttpOnly`, `SameSite=Lax`, and `Path=/`. `Secure` is set in production. The session lasts 14 days from login and is not extended on each request.
- Logging in creates a new session row. Logging out deletes that row.
- There is no OAuth in this version.

Authorization is "the signed-in user owns this row." Product and snapshot queries are scoped by `user_id`.

## Consequences

- A database copy does not contain live session tokens, only hashes.
- Revoking a session is a row delete. There is no token blocklist to operate.
- Forgotten-password mail is out of scope until a mailer exists. Until then, an account that loses its password stays lost.
- `@node-rs/argon2` is a native dependency and will be added with the sign-in implementation, along with the route handlers that set the cookie.
- Login rate limiting is part of that same implementation, not a separate service.
