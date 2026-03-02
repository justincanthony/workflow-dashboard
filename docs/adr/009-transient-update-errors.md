# ADR 009 — Transient Update Errors (Snackbar)

**Status:** Accepted

## Context

The application has two categories of async errors:

1. **Fetch errors** — Failure to load work requests or related items.
   These mean the UI has no data to display.
2. **Update errors** — Failure during a pessimistic status change or
   finalization toggle. The existing data is still valid.

Previously, both categories wrote to `relatedItems.error`, which caused
the kanban board to disappear entirely when a status move or finalization
call failed. This was disorienting: the user lost their context and had
to retry from scratch even though the underlying data was still correct.

## Decision

Separate update errors from fetch errors in state:

- **Fetch errors** continue to set `relatedItems.error` (or
  `workRequests.error`), which replaces content with a full-page
  `ErrorState` + Retry button.
- **Update errors** (`UPDATE_RELATED_ITEM_STATUS_FAILED`,
  `UPDATE_RELATED_ITEM_FINALIZATION_FAILED`) now set a new
  `updateError: string | null` field on `AppState`.
- A `DISMISS_UPDATE_ERROR` action clears the transient error.
- `WORK_REQUEST_SELECTED` also resets `updateError`.

The UI renders `updateError` in a MUI `Snackbar` + `Alert` (severity
`error`, filled variant) anchored at bottom-center. The alert shows the
error message with a dismiss button.

The kanban board remains fully visible underneath the Snackbar.

## Consequences

- **Preserved context** — Users see the error while still viewing their
  cards; they can retry the action immediately.
- **State field** — Adds one nullable string to `AppState`.
  `selectUpdateError` exposes it to the page.
- **Single error slot** — Only one update error is stored at a time.
  A second failure overwrites the first. This is acceptable because
  concurrent updates are unlikely (controls are disabled while updating).
- **Invariant unchanged** — The reducer never applies the failed
  mutation, so `relatedItems.data` stays correct.
