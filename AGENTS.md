# AGENTS.md

> Purpose: Guide AI agents contributing to this repository.
> This project is a Mid-Level Front-End Programming Challenge.
> The goal is to demonstrate clarity, correctness, predictable state management,
> and clean architectural structure — not visual polish or enterprise overengineering.
>
> The original challenge prompt is in [`docs/challenge-prompt.md`](docs/challenge-prompt.md).

## Challenge Requirements (summary)

The application must satisfy these user-facing requirements from the prompt:

1. **View a list of Work Requests.**
2. **View related items for a specific Work Request.**
3. **Update the status of a related item.**
4. **Clearly communicate which requests and related items still require attention.**
5. **Only one related item per Work Request can be marked as finalized.**

### Technical expectations (from prompt)

- React (functional components + hooks)
- TypeScript
- Async data fetching with explicit loading and error states
- State management via Context + reducer pattern
- Reusable components where appropriate
- Clean folder and component organization
- Basic responsive layout

Visual polish is **not** the priority — structure, clarity, and engineering quality are.

---

# 1. Evaluation North Star

Every change must strengthen at least one of:

- Clarity
- Predictability
- Correctness
- Maintainability

If it does not, it should not be added.

This is a modeling + architecture exercise.

---

# 2. Architectural Judgment Principles

This project evaluates engineering judgment, not feature volume.

All architectural decisions must follow these principles:

## 2.1 Proportional Complexity

Introduce only the complexity required to model the domain correctly.

- Prefer explicit types over generic abstractions.
- Prefer simple maps over configurable engines.
- Prefer reducer logic over framework-driven indirection.

If a pattern increases abstraction without improving clarity or correctness, do not add it.

---

## 2.2 Domain Authority

Business rules must live in the domain/state layer.

- Reducers enforce invariants.
- Selectors compute derived meaning.
- UI renders outcomes.

UI components must not encode business rules.

---

## 2.3 Explicit > Implicit

Rules must be discoverable in code.

- Status transitions must be defined in one place.
- Invariants must be enforced centrally.
- Async states must be explicit (`loading`, `error`, `data`).

Avoid hidden coupling or implicit side effects.

---

## 2.4 Additive Extensibility

Extending the system should be mechanical, not magical.

Example:

- Adding a new status should require updating:
  - the union type
  - the metadata map
  - the transition map

If adding behavior requires rewriting core logic, the design is flawed.

---

## 2.5 Centralized Invariants

Critical constraints must be enforced in exactly one place.

For this project:

- Only one RelatedItem may be `finalized` per WorkRequest.
- Invalid status transitions must be rejected.

Never rely on UI restrictions to enforce invariants.

---

## 2.6 Predictable State

State updates must be:

- Pure
- Reducer-driven
- Immutable
- Traceable

Avoid hidden mutations or redundant derived state stored in reducer.

---

## 2.7 Defensive Boundaries

All external data must be normalized before entering state.

Components must never consume raw API responses.

---

## 2.8 Clarity Over Cleverness

This is not a framework showcase.

Avoid:

- Meta-programming
- Dynamic config-driven architectures
- Runtime workflow engines
- Overly generic abstractions

Clear, explicit, correct code is preferred.

---

## 2.9 Evaluation Awareness

The goal is to demonstrate:

- Clean modeling
- Controlled complexity
- Business rule discipline
- Thoughtful tradeoffs

If a solution makes the architecture harder to explain, it likely violates these principles.

---

## 2.10 Semantic MUI Components

Use MUI's semantic, higher-level components as the standard design pattern.

- `Card` / `CardContent` / `CardActions` — not `Paper` + manual `Box` layout.
- `Stack` — not `Box sx={{ display: 'flex' }}`.
- `Tooltip` — not `titleAccess` on icons.
- Clickable `Chip` for compact actions where appropriate.

This keeps component code consistent and idiomatic across the project.
See [ADR 004](docs/adr/004-semantic-mui-components.md).

---

## 2.11 Folder-per-Component Structure

Every component and page uses a **folder-per-component** layout.

```
src/components/
  RelatedItemCard/
    index.tsx          ← main source, default export
    RelatedItemCard.test.tsx   ← co-located test (when added)
  WorkRequestListItem/
    index.tsx
  …

src/pages/
  DashboardPage/
    index.tsx
  …
```

**Rules:**

- New components/pages **must** be created as `ComponentName/index.tsx`.
- Never create a flat `.tsx` file directly in `components/` or `pages/`.
- The folder name is PascalCase and matches the component name.
- `index.tsx` carries the component's default export.
- Co-located files (tests, sub-components, hooks, constants) go in the same folder.
- Import from outside using the bare folder path: `'../components/RelatedItemCard'`.
- Do **not** create a top-level barrel re-exporting all components.

See [ADR 005](docs/adr/005-folder-per-component.md).

---

# 3. Core Domain Model

Entities:

- Organization (first-class entity with dedicated fetch and filter — see [ADR 013](docs/adr/013-organization-as-domain-entity.md))
- WorkRequest (includes denormalized `organizationName` for display convenience — see ADR 002)
- RelatedItem

`organizationId` and `organizationName` remain on `WorkRequest` for backward
compatibility. The `Organization` entity is independently fetched and powers
the sidebar filter dropdown.

Critical invariant:

> Only ONE RelatedItem per WorkRequest may be marked as `finalized`.

This invariant must be enforced in the **state layer**, never in UI components.

The attention model (§6.5, [ADR 008](docs/adr/008-two-level-attention-model.md))
derives "requires attention" at both WorkRequest and RelatedItem levels.
Finalization clears attention — see §6.4.

---

# 4. Architectural Boundaries

Maintain strict separation of concerns:

- `domain/` → Types, invariants, selectors
- `api/` → Async data access + normalization
- `state/` → Reducer, context, mutations
- `components/` → Presentational components
- `pages/` → Page orchestration

## Rules

- UI components must not implement business rules.
- Reducers must enforce invariants.
- Derived state must be computed via selectors.
- Components consume derived values — never recompute logic inline.

---

# 5. TypeScript Discipline

The project runs in strict mode.

## Required standards

- No `any`.
- All domain types exported from `domain/types.ts`.
- Status values defined as union types.
- Reducer actions defined as discriminated unions.
- No string literals representing statuses inside components.
- Prefer arrow functions (`const fn = () => {}`) over `function` declarations for module-level functions, helpers, handlers, and callbacks.

Example:

```ts
export type RelatedItemStatus = 'todo' | 'in_progress' | 'blocked' | 'done';
```

```ts
export type RelatedItem = {
  id: string;
  workRequestId: string;
  title: string;
  status: RelatedItemStatus;
  isFinalized: boolean; // selection axis, not lifecycle
  updatedAt: string; // ISO
};
```

---

# 6. Status Modeling Rule

Statuses model lifecycle only. Finalization is a separate boolean.

## 6.1 Status Definition

- Define RelatedItemStatus as a union type.
- Do not use ad-hoc string literals in components.
- Status values must originate from domain/types.ts.

```ts
export type RelatedItemStatus = 'todo' | 'in_progress' | 'blocked' | 'done';
```

## 6.2 Status Metadata (labels only)

Metadata is allowed for labels/presentation, but must not encode business rules that can drift.

```ts
export const statusMeta: Record<RelatedItemStatus, { label: string }> = {
  todo: { label: 'To Do' },
  in_progress: { label: 'In Progress' },
  blocked: { label: 'Blocked' },
  done: { label: 'Done' },
};
```

**Rules**:

UI must not hardcode status labels.

“Requires attention” is derived via selectors, not stored in metadata.

done is not terminal (items may be reopened).

## 6.3 Status Transitions (unrestricted)

Any status may transition to any other status except itself.
See [ADR 007](docs/adr/007-unrestricted-status-transitions.md).

```ts
export const isValidTransition = (
  from: RelatedItemStatus,
  to: RelatedItemStatus,
): boolean => from !== to;
```

The UI dropdown shows all lanes except the item's current lane, derived via
`RELATED_ITEM_STATUSES.filter(s => s !== item.status)`.

Reducer must enforce:

Self-transitions are rejected.

Finalization rules (below) must be preserved.

## 6.4 Finalization Rules (separate from status)

Finalization is selection state:

- isFinalized: boolean lives on RelatedItem.
- Only one related item per WorkRequest may be finalized.
- A related item may be finalized only if status === 'done'.
- If a finalized item’s status changes away from done, it must be auto-unfinalized.

Do not model finalization as a lifecycle status.
Do not introduce workflow engines.

See also §6.5 for how finalization interacts with the attention model.

## 6.5 Attention Model (two-level)

"Requires attention" is a derived concept at two levels.
See [ADR 008](docs/adr/008-two-level-attention-model.md).

### Item-level

A RelatedItem requires attention when `status === 'done' && !isFinalized`.
This is the domain predicate `requiresAttention` in `domain/rules.ts`.

The selector `selectItemRequiresAttention` composes that predicate with
**finalization-sibling suppression**: once any sibling in the same WorkRequest
is finalized, all item-level attention in that WR is suppressed.

Items in `todo`, `in_progress`, or `blocked` never require attention — the
kanban lane already communicates their lifecycle state.

### WorkRequest-level

| Badge           | Condition                                        |
| --------------- | ------------------------------------------------ |
| Needs Attention | ≥ 1 `done` + `!isFinalized` item, none finalized |
| Resolved        | A finalized item exists                          |
| _(no badge)_    | No done items yet, or items never loaded         |

Derived by `selectWorkRequestRequiresAttention`, which reads from the
`relatedItemsByWorkRequest` cache (see §7.4).

### Rules

- The domain predicate (`requiresAttention`) must live in `domain/rules.ts`.
- Selectors must call the domain predicate — never duplicate its logic inline.
- Finalization-sibling suppression is a **selector** concern, not a domain rule.
- WR-level attention returns a discriminated union (`WorkRequestAttention`),
  not a boolean. Consumers must handle each case explicitly.
- UI components must not contain attention logic — only render selector output.

---

# 7. Async Contract

All asynchronous flows must follow a predictable structure.

## 7.1 Explicit Async States

Async data must expose:

- `loading`
- `error`
- `data` (presence implies success)

Use a consistent helper shape in state:

```ts
export type RequestState<T> = {
  data: T;
  loading: boolean;
  error: string | null;
};
```

**Rules:**

- No silent catch blocks.
- Errors must be visible in UI.
- Reducer is pure (no async inside reducer)
- Async calls happen in effects/handlers and dispatch:
  - `*_REQUESTED`
  - `*_SUCCEEDED`
  - `*_FAILED`

## 7.2 Update Contract (Pessimistic)

All mutations are pessimistic:

- UI dispatches UPDATE_REQUESTED and disables controls for the affected item.
- API is called.
- Only on success does state update.
- On failure, state remains unchanged and an error is surfaced.

Track saving state per item:

- `updatingRelatedItemIds: Record<RelatedItemId, boolean>`

### Error Separation

Fetch errors and update errors are handled differently.
See [ADR 009](docs/adr/009-transient-update-errors.md).

- **Fetch errors** → `workRequests.error` / `relatedItems.error` → replaces
  content with a shared `ErrorState` component (icon + message + optional
  retry button).
- **Update errors** → `updateError: string | null` → displayed in a
  dismissable `Snackbar` + `Alert`. The existing UI remains visible.
- `DISMISS_UPDATE_ERROR` clears the transient error.
- `WORK_REQUEST_SELECTED` also resets `updateError`.

The shared `ErrorState` component lives at `components/ErrorState/` and
accepts `messageTestId` / `retryTestId` override props so each consumer
panel keeps its own backward-compatible test IDs.

## 7.3 No Implicit Side Effects

Async state updates must:

- Be reducer-driven.
- Be explicit.
- Avoid hidden mutations.

No component should manage state independently.

## 7.4 Prefetch & Per-WR Cache

To support derived state (e.g., attention badges) across entities that are not
all loaded at once, the reducer maintains a **per-WorkRequest item cache**:

```ts
relatedItemsByWorkRequest: Record<WorkRequestId, RelatedItem[]>;
```

**Prefetch rules:**

- On page mount, prefetch related items for all WRs in parallel after WR
  fetch succeeds.
- Use `Promise.allSettled` — one WR failing must not block the rest.
- Prefetch errors are **silently dropped** (they don't affect the WR fetch
  state). The cache entry simply won't exist for that WR.
- Isolate the prefetch from the primary fetch: separate try/catch blocks.

**Cache sync rules:**

- The reducer helper `syncItemsCache` updates the cache entry for the
  selected WR after every item mutation (`FETCH_RELATED_ITEMS_SUCCEEDED`,
  `UPDATE_RELATED_ITEM_STATUS_SUCCEEDED`,
  `UPDATE_RELATED_ITEM_FINALIZATION_SUCCEEDED`).
- The helper must **defensively filter** items by `workRequestId` — never
  assume `relatedItems.data` contains only items for the selected WR.
- `WORK_REQUEST_SELECTED` resets `relatedItems` but preserves the cache.

---

# 8. Defensive API Normalization

External data is never trusted.

All API responses must be normalized before entering state.

## 8.1 Normalization Rules

- Required strings → default `''`
- Required numbers → default `0`
- Required booleans → default `false`
- Optional properties → remain `undefined`
- Arrays → validate with `Array.isArray()` before mapping

**Example:**

```ts
const normalizeRelatedItem = (data: unknown): RelatedItem => {
  const item = data as Partial<RelatedItem> | undefined;

  return {
    id: item?.id ?? '',
    title: item?.title ?? '',
    status: item?.status ?? 'todo',
    description: item?.description,
  };
};
```

## 8.2 Boundary Enforcement

- Reducer must never receive raw API payloads.
- Components must never consume unnormalized data.
- Defensive optional chaining (`?.`) and nullish coalescing (`??`) are required.

**Example:**

```ts
const items = Array.isArray(response?.items)
  ? response.items.map(normalizeRelatedItem)
  : [];
```

Never assume nested properties exist.

---

# 9. Summary of Invariants

The system must always guarantee:

- Only one RelatedItem per WorkRequest may have `isFinalized = true`.
- Invalid status transitions are rejected.
- "Requires attention" is derived, not stored — at both item and WR level (§6.5).
- Domain predicates are the single source of truth — selectors compose them,
  never duplicate their logic.
- Async state is explicit and observable.
- The per-WR item cache is kept in sync on every item mutation (§7.4).
- External data is normalized before entering domain logic.

---

# 10. Testing Conventions

All tests use **Vitest** with `globals: true` (no explicit imports of `describe`, `it`, `expect`).

## 10.1 File Placement

- Co-locate tests next to the module they cover.
- Domain / state tests: `module.test.ts` in the same folder.
- Component tests: `ComponentName.test.tsx` inside the component folder.

## 10.2 Environment Selection

The default Vitest environment is `happy-dom` (configured in `vite.config.ts`).

`happy-dom` replaces `jsdom` as the DOM implementation because jsdom 28 depends
on `@exodus/bytes` (ESM-only), which causes `ERR_REQUIRE_ESM` in Vitest's
fork-based worker. `happy-dom` avoids this issue entirely.

Tests that do **not** need a DOM should opt into the Node environment for speed:

```ts
// @vitest-environment node
```

Place this comment on the **first line** of the test file.

## 10.3 Testing React Hooks (vi.mock pattern)

State hooks (`useAppState`, `useAppSelector`) wrap `useContextSelector` from
`use-context-selector`. `useAppDispatch` wraps React's `useContext`. Both can
be tested without `renderHook` or a DOM by mocking each library:

```ts
// @vitest-environment node
import { useContext } from 'react';
import { useContextSelector } from 'use-context-selector';
import { type Mock, vi } from 'vitest';

vi.mock('react', async () => {
  const actual = await vi.importActual<typeof import('react')>('react');
  return { ...actual, useContext: vi.fn() };
});

vi.mock('use-context-selector', async () => {
  const actual = await vi.importActual<typeof import('use-context-selector')>(
    'use-context-selector',
  );
  return { ...actual, useContextSelector: vi.fn() };
});

const mockedUseContext = useContext as Mock;
const mockedUseContextSelector = useContextSelector as unknown as Mock;
```

`useContextSelector` invokes the selector with the raw context value, so the
mock must call the selector too:

```ts
mockedUseContextSelector.mockImplementation(
  (_ctx: unknown, sel: (v: unknown) => unknown) => sel(fakeState),
);
```

**Component tests** that mock `../../state/hooks` should include `useAppSelector`:

```ts
vi.mock('../../state/hooks', () => ({
  useAppSelector: (selector: (s: AppState) => unknown) => selector(mockState()),
  useAppState: () => mockState(),
  useAppDispatch: () => mockDispatch,
}));
```

**Rules:**

- Return `null` from the selector callback to test the "outside provider" error path.
- Return a fake state/dispatch to test the "inside provider" happy path.
- Call `vi.restoreAllMocks()` in `afterEach` to avoid leaking between tests.
- Do **not** use `renderHook` for these tests — it requires a DOM environment.
- Prefer `useAppSelector` over `useAppState` in components — see `state/hooks.ts`.

## 10.4 Centralised Test IDs

Every component that has tests must use a **centralised test-ID constants file**.

### File layout

```
src/components/
  RelatedItemCard/
    index.tsx
    RelatedItemCardTestIds.ts      ← test-ID constants
    RelatedItemCard.test.tsx        ← imports test IDs
```

### Constants file pattern

Create a `<ComponentName>TestIds.ts` file in the component folder:

```ts
export const RelatedItemCardTestIds = {
  card: 'related-item-card',
  title: 'related-item-title',
  description: 'related-item-description',
  // Use a function for dynamic IDs:
  kebabMenuItem: (status: string) => `related-item-kebab-${status}`,
} as const;
```

### Rules

- **Component** imports the constants and applies them via `data-testid={tid.xyz}`.
- **Test file** imports the same constants — never hard-codes `data-testid` strings.
- All queries in tests use `getByTestId(tid.*)` / `queryByTestId(tid.*)` .
- Do **not** query by text content, CSS class, or role when a test ID exists.
- Prefix all IDs with the component's kebab-case name (e.g., `related-item-*`,
  `work-request-list-item-*`) to avoid collisions.
- Use a **function** for IDs that vary by data (see `kebabMenuItem` above).
- Every new presentational component must include this file before tests are added.

### Test helper pattern

Each component test file should define a `render*` helper that merges default
props with overrides, mirroring this shape:

```ts
const renderCard = (overrides: PartialProps = {}) => {
  const props = { ...defaultProps, onClick: vi.fn(), ...overrides };
  const result = render(<MyComponent {...props} />);
  return { ...result, props };
};
```

This keeps individual `it` blocks focused on a single assertion.

## 10.5 General Test Guidelines

- Prefer unit tests for domain logic, reducers, selectors, and hooks.
- Keep tests focused: one behaviour per `it` block.
- Use `vi.fn()` for function stubs; avoid `any`.
- Avoid snapshot tests for component output.

---

# 11. Architecture Decision Records (ADRs)

Significant architectural decisions must be recorded as ADRs in `docs/adr/`.

## Rules

- Each ADR is a numbered Markdown file (e.g., `002-pessimistic-updates.md`).
- Use the template at `docs/adr/TEMPLATE.md` when creating a new ADR.
- Every new ADR must be added to the index table in `docs/adr/README.md`.
- An ADR should capture **Context**, **Decision**, and **Consequences**.
- Status values: `Proposed` · `Accepted` · `Deprecated` · `Superseded`.

## When to write an ADR

- Introducing or changing a domain modeling pattern.
- Choosing a state management strategy or async contract.
- Adding, removing, or replacing a dependency.
- Any decision whose rationale a future contributor would need to understand.

If a change only follows an existing pattern (no new tradeoff), an ADR is not required.
