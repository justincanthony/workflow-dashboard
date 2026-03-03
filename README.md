# Workflow Dashboard UI

A React + TypeScript dashboard for managing **Work Requests** and their **Related Items**. Users browse work requests in a sidebar, inspect related items on a kanban board, update statuses, and finalize items — with attention badges highlighting what still needs action.

## How to Run

```bash
nvm use            # Node 24+ (see .nvmrc)
npm install        # also installs Husky git hooks
npm run dev        # http://localhost:5173
npm test           # runs the full Vitest suite
```

## Key Architectural Decisions

**Domain-first, UI-second.** Types and business rules (`domain/types.ts`, `domain/rules.ts`) were built before any component. All invariants are enforced in the reducer; UI components only render outcomes.

**Finalization is separate from lifecycle.** `isFinalized` is a boolean, not a status value. Status models workflow (`todo` / `in_progress` / `blocked` / `done`); finalization is a selection decision. Only one item per WorkRequest can be finalized, and only when `status === 'done'`. Moving away from `done` auto-unfinalizes. These rules live in the reducer, never in the UI.

**Two-level attention model.** "Requires attention" is derived, never stored. Item-level: `done && !isFinalized`. WorkRequest-level: a discriminated union (`'needs-attention' | 'resolved' | 'none'`). A per-WR item cache is prefetched on mount so sidebar badges render immediately.

**Pessimistic updates with error separation.** Mutations follow `REQUESTED → SUCCEEDED / FAILED` triplets. Fetch errors replace content with an error state + retry. Update errors show a transient Snackbar — the kanban board stays visible.

**Proportional complexity.** `useReducer` + Context with `use-context-selector` for slice-based subscriptions (no Redux). No router (single page). No state machine library — status transitions are simply `from !== to`. Every tool choice is calibrated to scope.

**Denormalized organization.** `organizationName` lives on `WorkRequest` — one API call, one loading state, no cascading failures. Organization is a visibility concern, not a domain entity.

Detailed rationale is captured in the [ADR log](docs/adr/README.md).

## What I Would Improve With More Time

1. **Request cancellation** — add an `AbortController` to `loadRelatedItems` so rapid Work Request clicks cannot cause a stale fetch response to overwrite the correct data. This is the only correctness gap in the current implementation.
2. **Test coverage gaps** — unit tests for `PREFETCH_RELATED_ITEMS_SUCCEEDED` reducer action, page-level integration tests for snackbar dismissal and confirmation dialog flow, and normalizer edge-case tests with malformed API input.
3. **Accessibility depth** — `aria-selected` on the active list item, `aria-live` on loading regions, keyboard navigation within the kanban board. Structural landmarks exist; widget-level semantics are the gap.
4. **Optimistic updates** — the `REQUESTED → SUCCEEDED / FAILED` triplet already supports this: apply the mutation on `REQUESTED`, rollback on `FAILED`. The upgrade is incremental, not structural.
5. **Real API with query management** — swap the in-memory mock for HTTP with TanStack Query; the normalizer boundary means zero component changes while gaining caching, cancellation, and background refetching.
6. **E2E tests** — Cypress for the critical user flow: select WR → change status → finalize → verify sidebar badges update → error recovery.

## Project Structure

```
src/
├── domain/       # Types, business rules (zero UI imports)
├── state/        # Reducer, selectors, context, hooks
├── api/          # Mock API + defensive normalization
├── components/   # Folder-per-component
└── pages/        # DashboardPage — sole orchestrator
```
