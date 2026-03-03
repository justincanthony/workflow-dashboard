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

**Organization as domain entity.** `Organization` is a first-class type with its own API call, reducer state, and client-side filter dropdown in the sidebar. `organizationName` stays on `WorkRequest` for display convenience; the filter operates via a selector — no re-fetching needed.

Detailed rationale is captured in the [ADR log](docs/adr/README.md).

## What I Would Improve With More Time

1. **Page-level integration tests** — snackbar dismissal and confirmation dialog flow at the `DashboardPage` level. The individual components are tested; the multi-step async orchestration is the gap.
2. **Accessibility depth** — `aria-selected` on the active list item, `aria-live` on loading regions, keyboard navigation within the kanban board. Structural landmarks exist; widget-level semantics are the gap.
3. **Optimistic updates** — the `REQUESTED → SUCCEEDED / FAILED` triplet already supports this: apply the mutation on `REQUESTED`, rollback on `FAILED`. The upgrade is incremental, not structural.
4. **Real API with query management** — swap the in-memory mock for HTTP with TanStack Query; the normalizer boundary means zero component changes while gaining caching, cancellation, and background refetching.
5. **E2E tests** — Cypress for the critical user flow: select WR → change status → finalize → verify sidebar badges update → error recovery.
6. **Finalization guardrails** — warn the user when moving a finalized card away from "Done" would auto-unfinalize it. A confirmation dialog (mirroring the existing replace-finalized-item dialog) gives visibility into the side-effect and an opportunity to cancel. The domain predicate and reducer invariant already exist; this is purely a UX signal.
7. **Drag-and-drop on the kanban** — status changes via kebab menu work but feel indirect. A drag-and-drop interaction (e.g. `@dnd-kit`) would reduce friction for the most common action. The finalization guardrail (item 6) would also apply to drops onto non-Done columns. This is the quickest UX win for the kanban.

## Project Structure

```
src/
├── domain/       # Types, business rules (zero UI imports)
├── state/        # Reducer, selectors, context, hooks
├── api/          # Mock API + defensive normalization
├── components/   # Folder-per-component
└── pages/        # DashboardPage — sole orchestrator
```
