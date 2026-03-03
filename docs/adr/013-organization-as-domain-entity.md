# ADR 013: Promote Organization to a First-Class Domain Entity

**Status:** Proposed  
**Date:** 2026-03-02

## Context

The challenge prompt describes a system where users manage work requests across
**organizations** (plural). The current model (ADR 002) denormalizes
`organizationId` and `organizationName` onto `WorkRequest` and treats
Organization purely as a display concern — not a domain entity. The sidebar
renders the org name as a subtitle, but there is no way to filter, group, or
switch between organizations.

ADR 002 anticipated this gap:

> *"Scales to multiple organizations: each Work Request still includes
> `organizationId` (and `organizationName`), so the list can display and
> filter/group by organization as the dataset grows."*

The seed data already includes two organizations (Acme Corp, Globex Inc) across
three Work Requests, but the UI offers no org-level interaction. This
contradicts the prompt's implicit expectation that organizations are meaningful
to the user.

## Decision

Promote Organization to a first-class domain entity with its own type, API
endpoint, reducer state, and a filter dropdown in the sidebar.

### Domain type

Add an `Organization` type to `domain/types.ts`:

```ts
export type Organization = {
  id: string;
  name: string;
};
```

`organizationId` and `organizationName` remain on `WorkRequest` for display
convenience (no breaking change to existing components).

### API

- Add `getOrganizations(): Promise<Organization[]>` to `mockApi.ts`.
- Add `normalizeOrganization(data: unknown): Organization` following the
  existing defensive-normalization pattern.
- Expose an `organizations` array in `mockDb.ts` (currently a private map).

### State

Add to `AppState`:

```ts
organizations: RequestState<Organization[]>;
selectedOrganizationId: string | null;   // null = "All Organizations"
```

Add four action types following the existing `REQUESTED / SUCCEEDED / FAILED`
pattern, plus `ORGANIZATION_SELECTED`.

`ORGANIZATION_SELECTED` resets `selectedWorkRequestId` to `null` and clears
`relatedItems` to prevent stale detail views when the active WR is filtered out.

### Selectors

- `selectOrganizations` — returns the organizations `RequestState`.
- `selectSelectedOrganizationId` — returns the active filter (or `null`).
- `selectFilteredWorkRequests` — returns `workRequests.data` filtered by
  `selectedOrganizationId` when set, or the full list when `null`.

Existing selectors are unaffected; `selectWorkRequests` continues to return the
unfiltered data for contexts that need it (e.g., prefetch).

### Component: `OrganizationFilter`

A new `OrganizationFilter/` folder-per-component containing a MUI `Select`
dropdown. Placed in the `WorkRequestsPanel` header, above the Work Request
list.

- "All Organizations" as the default option.
- One entry per fetched Organization.
- Disabled while organizations are loading or on fetch failure (graceful
  degradation — the WR list still works without the filter).

### Orchestration

On mount, `DashboardPage` fetches organizations in parallel with work requests
(`Promise.all`). An org fetch failure disables the filter but does not block
the WR list or prefetch.

### Filtering approach: client-side via selector

All Work Requests are already fetched in a single call. The filter is a
selector-level concern — no re-fetching needed. This preserves the prefetch
cache and avoids a second loading state for WRs.

## Consequences

### Benefits

- **Matches the prompt** — organizations become a visible, interactive concept.
- **Additive** — no existing components, selectors, or tests break. The filter
  is an overlay on the existing WR list.
- **Follows existing patterns** — `RequestState` triplet, normalizer boundary,
  folder-per-component, centralized test IDs.
- **Graceful degradation** — org fetch failure disables the filter without
  blocking the dashboard.

### Trade-offs

- **New async state** — `organizations` adds a `RequestState` to the reducer
  and a fetch to the mount sequence. Mitigated by running it in parallel with
  the WR fetch.
- **Org selection resets WR selection** — changing the filter deselects the
  active WR and clears the kanban. This is intentional (prevents stale data)
  but is a minor UX interruption.
- **Denormalized `organizationName` persists** — the field on `WorkRequest`
  stays for backward compatibility. If org names become editable, a
  denormalized copy could drift. Acceptable — org editing is out of scope.

### Supersedes

ADR 002 remains valid for its API-strategy decision (single call for WRs), but
its statement that *"Organization is not a standalone domain entity"* is
superseded by this ADR.

### Required updates

- `AGENTS.md` §3 — add Organization to the Core Domain Model.
- `README.md` — revise the "Denormalized organization" bullet and remove the
  org item from "What I Would Improve".
