# ADR 015 — Single-fetch item loading replaces prefetch cache

**Status:** Accepted  
**Supersedes:** [ADR 008](008-two-level-attention-model.md) (partially — cache
and prefetch only; the two-level attention model itself is preserved)

## Context

ADR 008 introduced a `relatedItemsByWorkRequest` cache in `AppState` and a
parallel prefetch of all WR items on mount. This solved a real data-availability
problem: sidebar attention badges needed item data for every WR, but
`relatedItems.data` only held items for the currently selected WR.

The solution worked, but it carried ~90 lines of infrastructure:

- `relatedItemsByWorkRequest: Record<WorkRequestId, RelatedItem[]>` in state.
- `syncItemsCache` reducer helper — called in every item-mutation case.
- `PREFETCH_RELATED_ITEMS_SUCCEEDED` action type.
- `Promise.allSettled` prefetch orchestration in `DashboardPage`.
- `AbortController` + per-WR `fetchRelatedItems` on selection change.
- 11 cache-related test cases.

The root cause was a mismatch: the mock API returned items per-WR
(`fetchRelatedItems(wrId)`), but selectors needed all items globally. The
prefetch cache bridged that gap at the state layer. A simpler bridge existed
at the API layer.

## Decision

Replace the prefetch cache with a single `getAllRelatedItems()` API call that
returns **all** related items on mount.

### Changes

1. **API:** Add `getAllRelatedItems()` to `mockApi.ts`. It returns
   `db.relatedItems.map(normalizeRelatedItem)` — the full flat array.

2. **State:** Remove `relatedItemsByWorkRequest` from `AppState`. Remove
   `syncItemsCache`. Remove `PREFETCH_RELATED_ITEMS_SUCCEEDED`. The
   `relatedItems.data` field now holds **all** items, not just those for the
   selected WR.

3. **Selectors:**
   - `selectRelatedItemsGroupedByStatus` filters `relatedItems.data` by
     `state.selectedWorkRequestId` before grouping.
   - `selectWorkRequestRequiresAttention` and `selectWorkRequestAttentionMap`
     read from `relatedItems.data` (grouped by `workRequestId` internally)
     instead of the removed cache.

4. **DashboardPage:** Mount calls `getWorkRequests()` then
   `getAllRelatedItems()` serially. `WORK_REQUEST_SELECTED` triggers no fetch —
   the kanban re-derives instantly via selectors.

5. **Tests:** 11 cache-related tests removed, remaining tests updated to use
   `relatedItems.data` with `selectedWorkRequestId`.

### What's preserved from ADR 008

The two-level attention model is unchanged:

- Domain predicate: `requiresAttention(item)` in `domain/rules.ts`.
- Item-level: `selectItemRequiresAttention` with sibling suppression.
- WR-level: `selectWorkRequestRequiresAttention` returns `WorkRequestAttention`.
- Sidebar badges derive from `selectWorkRequestAttentionMap`.

Only the data-source changed (flat array → filter, instead of denormalized
cache → lookup).

## Consequences

### Benefits

- **~90 lines removed.** No cache, no sync helper, no prefetch orchestration,
  no abort controller; ~30 lines added (one API function, one filter per
  selector).
- **Single source of truth.** Item data lives in exactly one place
  (`relatedItems.data`). No denormalization, no sync risk.
- **No race conditions.** Selection change has no async effect — the kanban
  re-derives from already-loaded data. The stale-fetch test is eliminated.
- **Simpler reducer.** Mutations update `relatedItems.data` inline. No
  `syncItemsCache` helper needed.
- **Simpler tests.** State setup uses `relatedItems.data` with plain arrays
  instead of constructing multi-key cache objects.

### Trade-offs

- **Larger initial payload.** All items load in one call. With the mock DB's
  7 items this is negligible. In production, pagination or a summary endpoint
  could mitigate large datasets.
- **Linear scan on selection.** `selectRelatedItemsGroupedByStatus` filters
  the full array by `workRequestId`. For small item counts (< 1000) this is
  sub-millisecond. For very large datasets, indexing by WR could be added as
  a selector-level optimization without changing the state shape.
- **Serial fetch.** WRs and items load serially (items after WRs). They could
  technically run in parallel, but the serial approach is simpler to test and
  matches the "items depend on having WR context" mental model.
