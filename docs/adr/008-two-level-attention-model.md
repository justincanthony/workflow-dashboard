# ADR 008 — Two-level attention model with per-WR item cache

**Status:** Superseded by [ADR 015](015-single-fetch-replaces-prefetch-cache.md)  
**Supersedes:** [ADR 003](003-finalization-clears-attention.md) (partially)

## Context

The original attention model (ADR 003) defined "requires attention" as
`status !== 'done'` at the domain level, with finalization-aware suppression
composed at the selector layer. This produced two problems:

1. **Item-level false positives.** Unfinalizing a single related item caused
   _every_ non-`done` sibling to display the warning icon, because the
   selector's suppression (`!finalized`) flipped globally for the entire
   WorkRequest. Items in `todo`, `in_progress`, or `blocked` are normal
   workflow states — the kanban lane already communicates their lifecycle. The
   warning icon implied those items were individually problematic, when the
   actual signal was that the WorkRequest lacked a finalization decision.

2. **Sidebar had no attention badges.** `selectWorkRequestRequiresAttention`
   read from `relatedItems.data`, which only held items for the _currently
   selected_ WorkRequest. Previously-visited WRs had no cached items, so the
   sidebar could never display attention or resolved badges.

The requirements state:

> Clearly understand which **requests** and **related items** still require
> attention.

This demands attention at two distinct levels — and the sidebar must show
WorkRequest-level attention without requiring the user to click into each one.

## Decision

### 1. Redefine "requires attention" as a two-level concept

| Level | Condition | Meaning |
|---|---|---|
| **WorkRequest** | Has ≥ 1 `done` + `!isFinalized` item, AND no finalized item | "User must choose which item to finalize" |
| **RelatedItem** | `status === 'done' && !isFinalized`, suppressed if a sibling is finalized | "This item is eligible for finalization and none has been chosen yet" |

A WorkRequest with zero `done` items shows **no badge** — there is nothing
actionable yet. A WorkRequest with a finalized item shows **Resolved**.

The domain predicate `requiresAttention` in `domain/rules.ts` was updated to
`item.status === 'done' && !item.isFinalized`. The selector
`selectItemRequiresAttention` still composes the domain predicate with
finalization-sibling suppression, preserving the layered approach from ADR 003.

### 2. Add `relatedItemsByWorkRequest` cache to `AppState`

```ts
relatedItemsByWorkRequest: Record<WorkRequestId, RelatedItem[]>
```

This cache is:

- **Populated eagerly** — a prefetch fires for all WRs immediately after
  `FETCH_WORK_REQUESTS_SUCCEEDED`, dispatching
  `PREFETCH_RELATED_ITEMS_SUCCEEDED` with a `Record<WorkRequestId, RelatedItem[]>`.
- **Kept in sync** — the reducer updates the cache entry for
  `selectedWorkRequestId` on every `FETCH_RELATED_ITEMS_SUCCEEDED`,
  `UPDATE_RELATED_ITEM_STATUS_SUCCEEDED`, and
  `UPDATE_RELATED_ITEM_FINALIZATION_SUCCEEDED`.
- **Never cleared on selection change** — `WORK_REQUEST_SELECTED` resets
  `relatedItems` (the active detail view) but preserves the cache.

### 3. `selectWorkRequestRequiresAttention` returns a discriminated union

```ts
type WorkRequestAttention = 'needs-attention' | 'resolved' | 'none' | null;
```

- `'needs-attention'` — done items exist, none finalized.
- `'resolved'` — a finalized item exists.
- `'none'` — no done items yet (nothing actionable).
- `null` — items never loaded (unknown).

The sidebar maps these to chips: orange "Needs Attention", green "Resolved",
or no chip.

### 4. Sidebar reads from the cache

`WorkRequestsPanel` calls `selectWorkRequestRequiresAttention(state, wr.id)`
per WR, reading from the cache. No prop drilling, no additional context — the
existing `AppStateContext` carries the cache.

## Consequences

### Benefits

- **Bug fixed:** Unfinalizing an item only flags that item (and done siblings)
  — not every non-done item in the WR. The kanban lane communicates lifecycle;
  the warning icon communicates the finalization decision gap.
- **Sidebar displays badges on first render.** The prefetch populates the cache
  before any user interaction, satisfying the "clearly understand which
  requests require attention" requirement.
- **Three-state badge.** `'none'` (no done items) vs `'needs-attention'` (done
  but not finalized) vs `'resolved'` prevents misleading "Resolved" on WRs
  that have no done items at all.
- **No new context.** The existing `AppStateContext` carries the cache. No
  additional providers, no new subscription patterns.
- **Additive.** The cache is a single new `Record` field in `AppState`. The
  reducer helper `syncItemsCache` is 3 lines. No existing patterns were
  replaced — only extended.
- **Selector composition preserved.** `requiresAttention` remains a pure
  single-item predicate. `selectItemRequiresAttention` composes it with
  finalization-sibling awareness. `selectWorkRequestRequiresAttention` reads
  from the cache. Each layer has a clear responsibility.

### Trade-offs

- **Eager prefetch on mount.** All WR items are fetched in parallel on page
  load. For N work requests this means N API calls. With the in-memory mock
  this is negligible. In production, this could be replaced with a lightweight
  summary endpoint (e.g., `GET /work-requests/attention-summary`) that returns
  only finalization status per WR, without changing the selector interface.
- **Denormalized cache.** `relatedItemsByWorkRequest` duplicates data that also
  lives in `relatedItems.data` for the selected WR. The `syncItemsCache`
  helper keeps them consistent, but there are now two places that hold item
  data. This is a deliberate trade-off for sidebar responsiveness — and the
  sync is mechanical (one helper, called in every item-mutation case).
- **Cache staleness.** If another user modifies items on a WR the current user
  hasn't visited, the cache won't reflect that until a re-fetch. This is
  acceptable for a single-user dashboard; real-time sync would require
  WebSockets or polling, which is out of scope.
- **Return type complexity.** `WorkRequestAttention` is a 4-value union instead
  of a boolean. This is more explicit (AGENTS.md §2.3) — the consumer never
  has to guess what `false` means — but requires the sidebar to handle each
  case. The mapping is a simple `if/else if` with no chip for `'none'`/`null`.

### Relationship to ADR 003

ADR 003 established the principle that finalization suppresses attention. That
principle is preserved and refined:

- **Preserved:** Finalizing an item still clears all attention for the WR.
- **Refined:** "Requires attention" now means `done && !finalized` (not
  `status !== 'done'`), which eliminates false positives on `todo`,
  `in_progress`, and `blocked` items.
- **Extended:** The suppression now operates across the sidebar (via cache),
  not just the detail panel.

ADR 003's status is updated to **Superseded by ADR 008**.
