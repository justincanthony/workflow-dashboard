# ADR 002: API Strategy — Load Work Requests in One Call

**Status:** Accepted  
**Date:** 2026-02-28

## Context

The dashboard needs to display a list of Work Requests across all Organizations on initial load. The original implementation fetched Organizations first, then issued parallel `fetchWorkRequests(orgId)` calls for each — requiring multi-step orchestration and multiple failure states.

## Decision

Use a single API function (`getWorkRequests`) that returns all Work Requests across all Organizations. Include `organizationName` on each Work Request so the list can render without additional calls.

### Why

- **Simpler initial load:** the page can load the list with one async request, which reduces orchestration code and failure cases.
- **Clearer UI states:** loading/error handling is straightforward (one request → one loading/error state for the list).
- **Scales to multiple organizations:** each Work Request still includes `organizationId` (and `organizationName`), so the list can display and filter/group by organization as the dataset grows.
- **Keeps detail data on demand:** Related Items remain a separate call, fetched only when a Work Request is selected, so the initial list stays lightweight.

## Consequences

### Tradeoffs

- Slightly more data returned up front (work requests for all orgs, plus the org name string).
- `organizationName` is duplicated on each Work Request (denormalized), but acceptable for this take-home and improves UI simplicity.
- If organization metadata changes after initial load, stale `organizationName` values persist until a full reload. Acceptable — no org-editing feature is in scope.

### No impact on Related Item updates

Related Item mutations follow the pessimistic update contract (ADR 009) and operate on individual items by `workRequestId`. The denormalized `organizationName` is read-only display data and does not participate in any mutation flow.

### Alternative considered

Fetch Organizations first, then fetch Work Requests per organization. Rejected because it adds more orchestration, more points of failure, and makes the initial loading logic harder to follow.

### Partial supersession

ADR 013 promotes Organization to a first-class domain entity with its own type and fetch. The API strategy (single call for WRs) remains valid; the earlier assertion that "Organization is not a standalone domain entity" is superseded by ADR 013.
