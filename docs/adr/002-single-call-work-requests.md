# ADR 002: API Strategy — Load WorkRequests in One Call

**Status:** Accepted

## Context

The dashboard needs to display a list of Work Requests spanning multiple Organizations. The initial implementation fetched Organizations first, then fetched Work Requests per organization. This added orchestration complexity, multiple points of failure, and made the initial loading logic harder to follow.

## Decision

Use a single API function (`getWorkRequests`) that returns all Work Requests across all Organizations. Include `organizationName` on each Work Request so the list can render without additional calls.

Related Items remain a separate call, fetched only when a Work Request is selected, keeping the initial list lightweight.

## Consequences

**Benefits:**

- Simpler initial load: the page can load the list with one async request, reducing orchestration code and failure cases.
- Clearer UI states: loading/error handling is straightforward (one request → one loading/error state for the list).
- Scales to multiple organizations: each Work Request still includes `organizationId` (and `organizationName`), so the list can display and filter/group by organization as the dataset grows.
- Keeps detail data on demand: Related Items are fetched separately on selection, so the initial payload stays small.

**Trade-offs:**

- Slightly more data returned up front (work requests for all orgs, plus the org name string).
- `organizationName` is duplicated on each Work Request (denormalized), but acceptable for this scope and improves UI simplicity.

**Alternative rejected:**

Fetch Organizations first, then fetch Work Requests per organization. Rejected because it adds more orchestration, more points of failure, and makes the initial loading logic harder to follow.
