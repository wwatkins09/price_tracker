# ADR 0007: Money as minor units

- Status: Proposed
- Date: 2026-12-10

## Context

Prices will be stored, compared, and shown. Floating-point money drifts. A numeric column with a scale still invites the application to do math on decimals. The value the app stores should be the same value it compares.

## Decision

A price is an integer number of minor units plus an ISO 4217 currency code.

- The amount is a non-negative integer. `$10.99` is `1099` USD. `¥500` is `500` JPY.
- The amount must fit in a 32-bit signed integer, matching a Postgres `integer` column.
- The minor-unit exponent comes from a small table in the domain: 0 for yen and the other zero-decimal currencies, 3 for dinar-style currencies, and 2 otherwise.
- Display formatting uses `Intl`, after dividing by `10` to that exponent. The stored number is never a float.
- Two prices can be compared only when the currency codes match.

## Consequences

- A drop is an integer comparison, after a currency check.
- A currency missing from the exponent table is displayed as if it had two decimal places.
- Exchange rates and fractional units would be a new record. They do not turn this column into a float.
