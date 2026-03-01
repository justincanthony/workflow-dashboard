# ADR 001: Use ADRs to Document Architectural Decisions

**Status:** Accepted

## Context

This project emphasizes clarity, predictability, and maintainable architecture. Decisions about domain modeling, state management, and boundary enforcement need to be recorded so contributors (human and AI) can understand _why_ the codebase is structured the way it is.

## Decision

We will use Architecture Decision Records (ADRs) stored in `docs/adr/` to capture significant architectural choices. Each ADR is a short Markdown file numbered sequentially.

## Consequences

- Architectural rationale is discoverable alongside the code.
- New contributors can on-board faster by reading the ADR index.
- Adding a new ADR is low-friction: copy the template, fill in the sections, and update the index.
