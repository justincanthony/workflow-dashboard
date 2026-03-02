# ADR 006 — Caller-supplied finalization data

**Status:** Accepted

## Context

`handleFinalizeToggle` in `DashboardPage` reads the full application state to
look up the target item's `isFinalized` value and `workRequestId`:

```ts
const handleFinalizeToggle = useCallback(
  async (itemId: string) => {
    const items = selectRelatedItems(state); // ← reads entire state
    const item = items.data.find((ri) => ri.id === itemId);
    …
  },
  [dispatch, state], // ← recreated on every state change
);
```

Because `state` appears in the `useCallback` dependency array, the callback is
recreated on **every** state mutation. The memoization is effectively a no-op.
This is functionally correct today but:

- Defeats `useCallback`'s purpose (stable reference).
- Creates unnecessary prop churn for downstream components.
- Blocks future `React.memo` optimisation on child components.

The data the handler needs (`isFinalized`, `workRequestId`) is already available
at the call site — `WorkRequestDetailsPanel` iterates `relatedItems` and has the
full `item` in scope when it binds the callback.

## Decision

Widen the `handleFinalizeToggle` signature from:

```ts
(itemId: string) => void
```

to:

```ts
(itemId: string, isFinalized: boolean, workRequestId: string) => void
```

The handler computes `newFinalized` from the passed `isFinalized` and forwards
`workRequestId` directly to the dispatch payload. The `state` dependency is
removed, leaving `[dispatch]` as the sole dependency — which is stable for the
lifetime of the provider.

The call site in `WorkRequestDetailsPanel` becomes:

```tsx
onFinalizeToggle={() =>
  onFinalizeToggle(item.id, item.isFinalized, item.workRequestId)
}
```

No new abstractions, no `useRef` indirection, no memoisation framework.

## Consequences

- **Stable callback:** `handleFinalizeToggle` reference is stable across
  renders, enabling future `React.memo` on child components without additional
  work.
- **Explicit data flow:** The handler's inputs are visible in the call
  signature rather than hidden inside a state lookup (AGENTS.md §2.3).
- **Proportional change:** Three lines modified across two files; no new
  dependencies or patterns introduced (AGENTS.md §2.1).
- **Layout-agnostic:** Any future rendering layout (e.g., Kanban lanes) that
  iterates items will have the same `item` in scope and can bind identically.
- **Trade-off:** The call site is slightly more verbose. This is acceptable
  because the data is already in scope and the intent is clearer.

## Post-Decision Update — Confirmation Dialog

When the confirmation dialog was added (to warn before displacing an already-
finalized sibling), `handleFinalizeToggle` reintroduced `state` in its
dependency array:

```ts
const handleFinalizeToggle = useCallback(
  (itemId: string, isFinalized: boolean, workRequestId: string) => {
    if (isFinalized) {
      executeFinalizeToggle(itemId, isFinalized, workRequestId);
      return;
    }
    const existing = selectFinalizedItem(state, workRequestId);
    if (existing) {
      setPendingFinalization({ itemId, isFinalized, workRequestId });
    } else {
      executeFinalizeToggle(itemId, isFinalized, workRequestId);
    }
  },
  [state, executeFinalizeToggle], // ← state is back
);
```

`selectFinalizedItem` needs the current state to check whether another item in
the same WorkRequest is already finalized. This means `handleFinalizeToggle` is
once again recreated on every state change — the original motivation for this
ADR.

The **inner** `executeFinalizeToggle` callback retains the stable `[dispatch]`-
only dependency list, so the actual API call path is still reference-stable.
The instability is limited to the outer guard that decides whether to show the
dialog.

Possible future mitigations (not implemented — proportional complexity, §2.1):

- Pass a `hasFinalizedSibling` boolean from the call site (same pattern as
  this ADR) to eliminate the `state` read entirely.
- Wrap `handleFinalizeToggle` consumers in `React.memo` with a custom
  comparator that ignores callback identity when the relevant item data has
  not changed.

Neither is warranted at the current scale.
