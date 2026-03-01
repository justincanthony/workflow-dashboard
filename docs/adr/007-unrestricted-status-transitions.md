# ADR 007 — Unrestricted Status Transitions

**Status:** Accepted

## Context

The original domain model enforced a directed status-transition graph:

```
todo → in_progress → blocked | done
blocked → in_progress
done → in_progress (reopen)
```

This required a precomputed `statusTransitions` map and a lookup-based
`isValidTransition` helper. In practice, users needed to move cards freely
between any lane in the Kanban board (e.g. `todo → done`, `blocked → done`),
making the restricted graph an obstacle rather than a safeguard.

## Decision

Allow any status to transition to any other status, with the sole constraint
that a status cannot transition to itself (a no-op).

Concretely:

- **Removed** the `statusTransitions` map from `domain/rules.ts`.
- **Simplified** `isValidTransition` to `from !== to`.
- **Updated** `selectAllowedTransitions` in `state/selectors.ts` to derive
  allowed targets by filtering `RELATED_ITEM_STATUSES` (excluding the current
  status), so the UI dropdown shows every lane except the one the card is
  already in.
- The reducer continues to call `isValidTransition` defensively, rejecting
  self-transitions and logging a warning.

Finalization invariants are unchanged — moving a finalized item away from
`done` still auto-unfinalizes it.

## Consequences

- **Simpler domain layer** — no transition map to maintain when statuses are
  added or reordered.
- **Fewer moving parts** — `isValidTransition` is a one-liner; no `as` cast or
  `Object.fromEntries` indirection.
- **Less enforcement** — the system no longer prevents questionable but
  intentional moves (e.g. `done → blocked`). This is acceptable because the
  finalization rules remain the primary business constraint.
- **Additive extensibility** — adding a new status only requires updating the
  union type, the `RELATED_ITEM_STATUSES` tuple, and the metadata map. No
  transition edges to wire up.
