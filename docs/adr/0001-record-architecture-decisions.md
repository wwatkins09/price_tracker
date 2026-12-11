# ADR 0001: Record architecture decisions

- Status: Proposed
- Date: 2026-12-10

## Context

This repository is a portfolio project. A reader should be able to see why the system is shaped the way it is without reconstructing the conversation that produced it. Decisions will also change, and the reason for a change matters as much as the new choice.

## Decision

Significant decisions are written down in `docs/adr/` before the code they govern.

- One decision per file, numbered `NNNN-kebab-title.md`.
- Each record has a status, a date, a context, a decision, and consequences.
- A new record starts as `Proposed`.
- Only the project owner changes a status to `Accepted`. A record is not accepted in the same step that drafts it, and it is not accepted without the owner's explicit approval.
- A later change adds a new record and marks the old one `Superseded by ADR NNNN`. The old text stays, so the history is still readable.
- A decision qualifies when it would be costly to reverse, or when a reader needs it to understand the shape of the repo. Related tooling can share one record.
- Code that carries out a decision waits until that record is `Accepted`. The folder skeleton may exist while the records are still proposed.

## Consequences

- Proposed records are a review queue, not a description of finished behavior.
- Small choices, such as the wording of a label, do not get a record.
- Reviewers can disagree with a choice and still see the constraints it was made under.
