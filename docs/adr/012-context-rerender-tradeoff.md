# ADR 012 — Context Re-render Tradeoff and Selector Migration

**Status:** Accepted (migration to `use-context-selector` completed — the tradeoff described here motivated the change)

## Context

The application uses React Context + `useReducer` for state management
(see AGENTS.md §2.1). Every component that calls `useAppState()` receives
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
cost is unmeasurable. Introducing a state subscription library would add
indirection without a corresponding correctness or UX benefit.

## Decision

Accept the Context re-render overhead as a known, proportional tradeoff.

Do not introduce `useMemo` or `React.memo` as mitigations — they address
symptoms (recomputation, child re-renders) without solving the root cause
(Context triggers re-renders on every dispatch).

Instead, ensure all selectors are **plain functions** with the signature
`(state: AppState) => T`. This signature is directly compatible with:

- `useContextSelector(Context, selector)` from `use-context-selector`
- `useSelector(selector)` from Redux / React-Redux
- `useStore(selector)` from Zustand

When scale warrants it, migrating to any of these requires changing the
**subscription mechanism only** — no domain logic, reducer, selector, or
component business logic changes.

### Preferred migration path

`use-context-selector` is the least-invasive option:

- Replace `createContext` from React with `createContext` from
  `use-context-selector` in `contexts.ts` (state context only).
- Replace `useAppState()` with `useAppSelector(selector)` wrapping
  `useContextSelector`.
- `AppDispatchContext` stays on React's `createContext` — dispatch
  identity is ref-stable from `useReducer`.
- Selectors with unstable return references (e.g.,
  `selectRelatedItemsGroupedByStatus`) should be consumed via
  `useMemo` keyed on the input data reference, not passed directly
  as the selector argument.

### Alternative considered: no Context (prop drilling)

Removing Context does not eliminate re-renders — `useReducer` still
triggers a re-render of the component holding the state, cascading to
all children via props. The difference is that `React.memo` becomes
viable on intermediate components receiving sliced props.

However, at this scale the trade is unfavorable: deep prop drilling
through `DashboardPage → Panel → Column → Card` adds coupling and
verbosity to avoid re-renders that cost <1ms. It also ignores a
prompt-sanctioned option without a measurable benefit.

## Consequences

- **Selective re-renders:** Components using `useAppSelector` with
  primitive or referentially-stable selectors only re-render when their
  selected slice changes.
- **Incremental adoption:** `useAppState()` remains available for
  components that need the full state (e.g., parametric selectors
  called per-item in a render loop). These still re-render on every
  dispatch — same as before — but can be migrated incrementally.
- **No domain logic changes:** Selectors, reducers, and domain rules
  are untouched. The change is purely in the subscription mechanism.
- **Minimal dependency footprint:** `use-context-selector` (~2 kB) is
  the lightest option from the migration menu, with no API surface
  beyond `createContext` and `useContextSelector`.
- **Documented intentionality:** This tradeoff is now explicit rather
  than an unaddressed gap.
