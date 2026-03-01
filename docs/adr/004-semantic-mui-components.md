# ADR 004 — Semantic MUI Components

**Status:** Accepted

## Context

This project is an engineering challenge focused on state management, domain
modeling, and architectural clarity. Time spent on UI composition choices
should be minimal and consistent so effort stays on what matters.

MUI offers both low-level primitives (`Box`, `Paper`) and higher-level semantic
components (`Card`, `Stack`, `Tooltip`). Either works, but choosing one pattern
and sticking with it removes decision overhead and keeps the codebase uniform.

## Decision

Use MUI's semantic components as the standard across all UI code:

- `Card` / `CardContent` / `CardActions` for card-style containers.
- `Stack` for directional layouts with spacing.
- `Tooltip` for icon accessibility.
- Clickable `Chip` for compact action sets.

## Consequences

- **Consistency:** One clear pattern — no per-component debates about `Box` vs
  `Stack` or `Paper` vs `Card`.
- **Less boilerplate:** Semantic components reduce manual `sx` overrides for
  flex, gap, and padding.
- **Focus stays on engineering:** Standardizing the UI layer frees attention for
  the state/domain work that this challenge evaluates.
