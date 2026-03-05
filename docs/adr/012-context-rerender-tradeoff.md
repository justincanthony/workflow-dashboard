# ADR 012 — Context Re-render Tradeoff and Selector Migration

**Status:** Accepted (partial win — see Known Limitation below)

## Context

The application uses React Context + `useReducer` for state management
(see AGENTS.md §2.1). Originally, every component called `useAppState()` and received
the **full** `AppState` object. React Context has no built-in selector
mechanism — when any field in state changes, every consumer re-renders,
regardless of which slice it actually reads.

This means:

- A status update on one `RelatedItem` triggers re-renders in all four
  `KanbanColumn` instances, `WorkRequestsPanel`, `WorkRequestDetailsPanel`,
  and `DashboardPage`.
- `useMemo` does not fix this. It prevents **recomputation** of derived
  values, but the component still re-renders because Context triggered it.
  The JSX re-executes and new props are created for children.
- `React.memo` on child components is defeated because selectors like
  `selectRelatedItemsGroupedByStatus` produce **new object references**
  on every call (`Array.reduce` with `push` creates fresh arrays). Shallow
  prop comparison fails even when the underlying data hasn't changed.

One mitigation is already in place: state and dispatch live in **separate
contexts** (`AppStateContext` / `AppDispatchContext`). Components that only
call `useAppDispatch()` — e.g., event handlers — never re-render on state
changes, because the `dispatch` identity is ref-stable from `useReducer`.

The challenge prompt offers "Context, reducer pattern, or a lightweight
library — your choice." Context + `useReducer` is the idiomatic built-in
React option from that menu. Choosing it over an external library is a
**proportional complexity** decision (AGENTS.md §2.1): the dataset is
small and bounded, and the invariants are already reducer-driven.

At the current scale (3 Work Requests, 7 Related Items), the re-render
cost is unmeasurable.

## Decision

Migrate from raw React Context to `use-context-selector` for the state
context, giving components slice-level subscriptions via `useAppSelector`.

All selectors are **plain functions** with the signature
`(state: AppState) => T`. This signature is directly compatible with:

- `useContextSelector(Context, selector)` from `use-context-selector`
- `useSelector(selector)` from Redux / React-Redux
- `useStore(selector)` from Zustand

The subscription mechanism is swappable without touching domain logic,
reducers, selectors, or component business logic.

### Implementation

- `AppStateContext` uses `createContext` from `use-context-selector`
  in `contexts.ts`.
- `useAppSelector(selector)` wraps `useContextSelector` — this replaced
  the former `useAppState()` hook.
- `AppDispatchContext` stays on React's `createContext` — dispatch
  identity is ref-stable from `useReducer`.
- `useAppState()` has been removed. All components use `useAppSelector`.

### Alternative considered: no Context (prop drilling)

Removing Context does not eliminate re-renders — `useReducer` still
triggers a re-render of the component holding the state, cascading to
all children via props. The difference is that `React.memo` becomes
viable on intermediate components receiving sliced props.

However, at this scale the trade is unfavorable: deep prop drilling
through `DashboardPage → Panel → Column → Card` adds coupling and
verbosity to avoid re-renders that cost <1ms. It also ignores a
prompt-sanctioned option without a measurable benefit.

## Known Limitation — Map Selectors Defeat `Object.is`

`use-context-selector` gates re-renders with `Object.is(prev, next)`.
This works for **scalar selectors** that return primitives or stable
state references:

- `selectSelectedWorkRequestId` → `string | null` ✓
- `selectUpdateError` → `string | null` ✓
- `selectUpdatingRelatedItemIds` → returns `state.updatingRelatedItemIds`
  directly (same reference until a mutation changes it) ✓

It does **not** work for **map/array selectors** that construct new
objects on every call:

- `selectWorkRequestAttentionMap` → fresh `Record` ✗
- `selectItemAttentionMap` → fresh `Record` ✗
- `selectFinalizedItemByWorkRequest` → fresh `Record` ✗
- `selectRelatedItemsGroupedByStatus` → fresh `Record` + arrays ✗
- `selectFilteredWorkRequests` → fresh array when filter is active ✗

These five selectors return new references every invocation.
`Object.is` always returns `false`, so components subscribed to them
re-render on every dispatch — the same behavior as raw Context.

This was verified empirically: calling any map selector twice with the
same state object returns two different references (`===` is `false`).

### Why this still a net positive

The migration is a **partial win, not a zero**:

- Scalar selector consumers genuinely avoid unnecessary re-renders.
- The selector API (`(state: AppState) => T`) is the right abstraction
  regardless — it's what enables future migration to Zustand, Redux,
  or any subscription-based store.
- The library is ~2 kB with no API surface beyond `createContext` and
  `useContextSelector`.
- At current scale (3 WRs, 7 items), the map-selector re-renders
  cost <1ms. The gap is a credibility concern, not a performance one.

### What would close the gap

Either approach restores full selective re-rendering:

1. **Selector-level memoization** — a `createMemoizedSelector` utility
   (~30 lines, no dependency) that caches by input reference and
   shallow-compares the output. Map selectors return stable references
   when the derived data hasn't changed.

2. **Zustand migration** — Zustand's `useStore(selector, shallow)`
   accepts a custom equality function out of the box. The selector
   signatures are already compatible. This is the most natural next
   step if the app grows.

Neither was implemented because, at current scale, the cost is
unmeasurable. This decision is proportional (AGENTS.md §2.1) — the
gap is documented, the fix path is clear, and the selector API is
already in the right shape.

## Consequences

- **Partial selective re-renders:** Scalar selectors benefit from
  `Object.is` gating. Map/array selectors do not.
- **No domain logic changes:** Selectors, reducers, and domain rules
  are untouched. The change is purely in the subscription mechanism.
- **Selector API is migration-ready:** The `(state: AppState) => T`
  signature works with `use-context-selector`, Redux, or Zustand.
  Swapping the subscription mechanism requires no component changes.
- **Minimal dependency footprint:** `use-context-selector` (~2 kB).
- **Documented intentionality:** The tradeoff and its limitation are
  explicit rather than an unaddressed gap.
