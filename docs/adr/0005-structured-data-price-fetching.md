# ADR 0005: Structured-data price fetching

- Status: Proposed
- Date: 2026-12-10

## Context

A user tracks a product by pasting a URL. Many retailers publish a price in the page itself, as schema.org `Offer` JSON-LD or as Open Graph product tags. Fetching that HTML is enough for a large set of public product pages. Driving a browser to evade bot protection would be a different product: harder to explain, fragile, and hostile to the sites being read. The user asked for a portfolio demo, not a scraper that pretends to be a person.

## Decision

The price reader will be a port in `src/application`. Its implementation will:

- Send one HTTP GET for the URL the user saved.
- Identify itself with a User-Agent that names this app.
- Limit the response to a short timeout and a maximum body size.
- Read a price from schema.org `Product` / `Offer` JSON-LD first, then from Open Graph price tags (`product:price:amount` and `product:price:currency`, then `og:price:amount`).
- Record `source` as `json_ld` or `open_graph` when a price is found.
- Record `status = unavailable` and `source = none` when the page has no readable price, the request fails, or the body is not usable. The failure is a row in `price_snapshots`, not a thrown error that erases the attempt.
- Skip JavaScript execution. There is no headless browser.

The domain receives a `Money` value or an unavailable result. Parsing of the HTML stays in infrastructure and is validated with Zod before it becomes a domain value.

## Consequences

- Pages that render the price only after JavaScript runs will show up as failed checks. The UI should say that, so a failed check is not confused with a price of zero.
- Retailers that block this User-Agent, or that omit structured data, will fail the same way.
- The fetcher is replaceable behind `PriceReader` without changing how history is stored.
- Politeness (one request per check, no parallel hammering of a host) is enforced by the scheduler in [ADR 0006](0006-in-process-scheduler.md).
