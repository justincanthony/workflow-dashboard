# ADR 014: Domain Authority Tradeoffs

**Status:** Accepted  
**Date:** 2026-03-03  
**Note:** The ~90-line prefetch cache described here was subsequently eliminated
by [ADR 015](015-single-fetch-replaces-prefetch-cache.md), which replaced the
per-WR prefetch with a single `getAllRelatedItems()` call. The domain-authority
tradeoff analysis remains valid as architectural reasoning; the specific cost
items in the table are now historical.

## Context

AGENTS.md §2.2 establishes **domain authority** as a core principle: business
rules live in the domain/state layer, selectors derive meaning, and UI renders
outcomes. The API is treated as a dumb pipe — an untrusted normalization
boundary, not a source of computed views.

This principle shaped every layer of the application:

- `getOrganizations()` and `getWorkRequests()` return **all** data
  unconditionally. There is no user scoping, no auth, no query parameters.
  The client-side state layer owns filtering (ADR 013).
- Attention badges on the sidebar require related-item data for Work Requests
  the user has not yet clicked. Since the API provides no
  `attentionStatus` summary field, the client must **prefetch** related items
  for every WR on mount, cache them in `relatedItemsByWorkRequest`, and keep
  that cache in sync on every mutation via `syncItemsCache` (ADR 008).
- Organization narrowing is client-side filtering over a pre-loaded dataset,
  which makes `OrganizationFilter` technically accurate (it filters) but
  UX-misleading — selecting an org resets `selectedWorkRequestId`, clears
  `relatedItems`, and clears `updateError`, which is **switcher/scoping**
  behavior, not filter behavior.

The tension became apparent as the UI matured: the domain-outward architecture
demanded infrastructure to collect and maintain data that a smarter API would
provide for free. The naming layer reflects the data model ("filter a cached
list") rather than the user's mental model ("switch my working context").

## Decision

Accept domain authority as the right approach for this challenge scope, and
document the UI complexity tax it creates.

### What domain authority costs (the plumbing)

The prefetch cache is the primary cost. It exists solely because the client
derives attention status rather than receiving it from the server.

| Code                                        | Purpose                                               | Lines |
| ------------------------------------------- | ----------------------------------------------------- | ----- |
| `relatedItemsByWorkRequest` in `AppState`   | Per-WR item cache for badge derivation                | ~2    |
| `syncItemsCache` reducer helper             | Keeps cache in sync on every item mutation            | ~13   |
| `PREFETCH_RELATED_ITEMS_SUCCEEDED` action   | Stores prefetch results in cache                      | ~9    |
| `Promise.allSettled` block in DashboardPage | Prefetches items for all WRs on mount                 | ~26   |
| `selectWorkRequestAttentionMap` selector    | Derives WR-level attention from cache                 | ~21   |
| `selectItemAttentionMap` selector           | Derives item-level attention with sibling suppression | ~19   |

Total: **~90 lines** of reducer, selector, and orchestration code that bridges
the gap between a generic API and client-side derivation.

### What domain authority bought (the value)

- **Testability.** Every business rule (`requiresAttention`, `canFinalize`,
  `isValidTransition`) is a pure function testable without a server.
- **Single enforcement point.** The reducer enforces invariants (one finalized
  per WR, auto-unfinalize on status change) regardless of what UI or API
  shape wraps it.
- **Selector composition.** The domain predicate `requiresAttention` is
  defined once in `domain/rules.ts`; selectors compose it with
  sibling-suppression logic; components never duplicate it.
- **Evaluation clarity.** For a challenge evaluated on modeling and
  architecture, demonstrating that the state layer owns all business rules —
  and that UI components contain zero logic — is the core goal.

### What a smarter API would change

With a real backend that returned `attentionStatus` on each WorkRequest and
accepted `?orgId=` for scoped fetches:

| Eliminated                                  | Reason                                       |
| ------------------------------------------- | -------------------------------------------- |
| `relatedItemsByWorkRequest` cache           | API provides attention summary               |
| `syncItemsCache` helper                     | No cache to sync                             |
| `PREFETCH_RELATED_ITEMS_SUCCEEDED` action   | No prefetch needed                           |
| `Promise.allSettled` prefetch orchestration | No prefetch needed                           |
| `selectWorkRequestAttentionMap` complexity  | Becomes trivial read of `wr.attentionStatus` |
| `selectFilteredWorkRequests` selector       | API returns scoped data directly             |

**What stays unchanged:** the reducer, all 18 actions, invariant enforcement,
pessimistic update tracking, `domain/rules.ts` predicates, context/dispatch
pattern, and all presentation components.

### Naming stays as-is

`OrganizationFilter` and `selectFilteredWorkRequests` accurately describe the
data-model pattern (load everything, narrow client-side). The UX mismatch
(switcher behavior) is a documented consequence of domain authority, not a
naming bug. With scoped API endpoints, the naming tension resolves naturally —
org selection becomes a fetch trigger, and the component would more naturally be
called `OrganizationSwitcher`.

## Consequences

### Positive

- The architecture clearly demonstrates domain modeling discipline, which is
  the challenge's evaluation north star.
- All business rules are discoverable in `domain/rules.ts` and enforceable
  in `state/reducer.ts` — no hidden coupling to API shape.
- The insight generalizes: domain authority has a **plumbing cost proportional
  to the gap between what the API provides and what the UI needs to derive**.
  Recognizing that cost is itself an architectural skill.

### Negative

- ~90 lines of bridging infrastructure that would not exist with a richer API.
- N+1 prefetch on mount (one fetch per WR) — acceptable at demo scale (3 WRs),
  but a scaling concern at hundreds.
- Component and selector naming reflects the data model rather than the user's
  mental model, creating a mild readability gap for developers thinking
  UI-first.

### Neutral

- The complexity tax is **not in the domain rules** — those are ~100 lines
  regardless of API shape. The tax is in the infrastructure that collects and
  maintains data for those rules to evaluate.
- This is a characteristic tradeoff of frontend DDD: the more you derive
  client-side, the more plumbing you need to feed the derivation layer.
  A smarter API shifts that computation to the server but introduces a
  different dependency (server must encode the same rules).
