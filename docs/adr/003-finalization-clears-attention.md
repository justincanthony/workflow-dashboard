# ADR 003 — Finalization clears attention flags

**Status:** Superseded by [ADR 008](008-two-level-attention-model.md)

## Context

The "requires attention" concept was previously derived purely from lifecycle
status: any `RelatedItem` whose status was not `done` was flagged, regardless of
whether the parent `WorkRequest` already had a finalized item.

This produced confusing UX. Once a user finalizes an item on a WorkRequest the
decision is effectively made — the remaining sibling items (rejected quotes,
abandoned tasks, etc.) are no longer actionable, yet they continued to display
attention indicators.

At the `WorkRequest` level the old selector combined two conditions with OR
(`!hasFinalized || anyNotDone`), meaning a WorkRequest could never clear its
attention flag unless _every_ related item reached `done` **and** one was
finalized — an unrealistic expectation for losing alternatives.

## Decision

**Selectors** now suppress attention flags whenever the parent WorkRequest
already has a finalized related item:

- `selectItemRequiresAttention(state, item)` — returns `false` when a sibling
  is finalized, even if the item's own status is not `done`.
- `selectItemsRequiringAttention(state, workRequestId)` — returns an empty
  array when a finalized item exists.
- `selectWorkRequestRequiresAttention(state, workRequestId)` — returns `false`
  when any related item is finalized (`hasFinalized`).

The **domain predicate** `requiresAttention` in `domain/rules.ts` remains a
pure lifecycle check (`status !== 'done'`). Finalization awareness is composed
exclusively at the selector layer, preserving the separation between lifecycle
status and selection state described in AGENTS.md §6.4.

## Consequences

- **Clearer UX:** Finalizing an item immediately resolves all attention
  indicators for the entire WorkRequest and its related items.
- **Reversible:** Un-finalizing (or auto-un-finalizing via a status change away
  from `done`) restores attention flags for any non-`done` items, keeping the
  system consistent.
- **Domain predicate unchanged:** `requiresAttention` keeps its simple
  single-item signature, so it can still be used with `Array.filter` and in
  other contexts that don't have sibling information.
- **Selector composition:** The new `selectItemRequiresAttention` selector
  composes lifecycle (`requiresAttention`) with selection state
  (`selectFinalizedItem`), following the principle that selectors derive
  meaning from state.
