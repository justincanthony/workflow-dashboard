# Workflow Dashboard UI

A React + TypeScript + Vite dashboard for managing **Work Requests** and their **Related Items**. The project emphasises clean domain modeling, predictable state management, and strict architectural boundaries.

## Tech Stack

| Layer      | Technology                                         |
| ---------- | -------------------------------------------------- |
| Framework  | React 19                                           |
| Language   | TypeScript 5.9 (strict mode)                       |
| Build      | Vite 7                                             |
| UI Library | MUI (Material UI) 7                                |
| State      | React Context + `useReducer` (pessimistic updates) |
| Testing    | Vitest 4 · Testing Library · happy-dom             |
| Linting    | ESLint 9 · eslint-config-prettier                  |
| Formatting | Prettier                                           |
| Git Hooks  | Husky (pre-commit: lint + staged tests)            |

## Prerequisites

- **Node.js** v24+ (see `.nvmrc`)

## Getting Started

```bash
nvm use          # if using nvm
npm install      # also sets up Husky git hooks via `prepare`
npm run dev
```

## Scripts

| Script                  | Description                         |
| ----------------------- | ----------------------------------- |
| `npm run dev`           | Start Vite dev server with HMR      |
| `npm run build`         | Type-check and build for production |
| `npm run lint`          | Run ESLint                          |
| `npm run format`        | Format all files with Prettier      |
| `npm run format:check`  | Check formatting (CI-friendly)      |
| `npm run preview`       | Preview the production build        |
| `npm test`              | Run tests once via Vitest           |
| `npm run test:coverage` | Run tests with coverage             |

## Testing

**Runner:** Vitest 4 with `happy-dom` as the default test environment.

**File placement:** Co-locate tests next to the code they exercise.

| Code under test                | Test file location                |
| ------------------------------ | --------------------------------- |
| `src/domain/rules.ts`          | `src/domain/rules.test.ts`        |
| `src/state/reducer.ts`         | `src/state/reducer.test.ts`       |
| `src/state/hooks.ts`           | `src/state/hooks.test.ts`         |
| `src/components/Foo/index.tsx` | `src/components/Foo/Foo.test.tsx` |

### Node environment for non-DOM tests

For tests that **don't need a DOM** (pure logic, hooks with mocked context), opt into the `node` environment for speed by adding the environment comment at the top of the file:

```ts
// @vitest-environment node
```

### Testing React hooks without a DOM

Use `vi.mock('react')` to stub `useContext` and control what each hook receives:

```ts
// @vitest-environment node
import { useContext } from 'react';
import { type Mock, vi } from 'vitest';

vi.mock('react', async () => {
  const actual = await vi.importActual<typeof import('react')>('react');
  return { ...actual, useContext: vi.fn() };
});

const mockedUseContext = useContext as Mock;
```

Return `null` to simulate "outside provider" (expect throw), or return a fake value to simulate "inside provider".

### Centralised test IDs

Every component with tests uses a **centralised test-ID constants file** to avoid hard-coded `data-testid` strings.

```
src/components/
  RelatedItemCard/
    index.tsx
    RelatedItemCardTestIds.ts      ← test-ID constants
    RelatedItemCard.test.tsx        ← imports test IDs
```

The constants file exports an `as const` object:

```ts
export const RelatedItemCardTestIds = {
  card: 'related-item-card',
  title: 'related-item-title',
  // Use a function for dynamic IDs:
  transitionChip: (status: string) => `related-item-transition-${status}`,
} as const;
```

**Rules:**

- The **component** imports the constants and applies them via `data-testid={tid.xyz}`.
- The **test file** imports the same constants — never hard-codes ID strings.
- All queries use `getByTestId(tid.*)` / `queryByTestId(tid.*)`.
- Prefix IDs with the component's kebab-case name to avoid collisions.
- Use a **function** for IDs that vary by data.

### Test helper pattern

Each component test defines a `render*` helper merging default props with overrides:

```ts
const renderCard = (overrides: PartialProps = {}) => {
  const props = { ...defaultProps, onClick: vi.fn(), ...overrides };
  const result = render(<MyComponent {...props} />);
  return { ...result, props };
};
```

This keeps individual `it` blocks focused on a single assertion.

## Project Structure

```
src/
├── api/              # Mock API layer + normalization
├── components/       # Presentational components (folder-per-component)
│   ├── RelatedItemCard/
│   ├── WorkRequestDetailsPanel/
│   ├── WorkRequestListItem/
│   └── WorkRequestsPanel/
├── domain/           # Types, business rules, status transitions
│   ├── types.ts      # Union types, entities, RequestState<T>
│   └── rules.ts      # Status metadata, transitions, finalization logic
├── pages/            # Page-level orchestration
│   └── DashboardPage/
└── state/            # Reducer, context, hooks, selectors
    ├── reducer.ts
    ├── context.tsx
    ├── contexts.ts
    ├── hooks.ts
    └── selectors.ts
```

Each component/page lives in its own folder as `ComponentName/index.tsx` (see [ADR 005](docs/adr/005-folder-per-component.md)).

## Domain Model

**Entities:** `WorkRequest` → has many `RelatedItem`

**Related Item statuses** (lifecycle):

```
todo → in_progress → done
         ↕              ↓
       blocked      in_progress (reopen)
```

**Key invariants:**

- Only **one** `RelatedItem` per `WorkRequest` may be `isFinalized = true`.
- Finalization requires `status === 'done'`; moving away from `done` auto-unfinalizes.
- Invalid status transitions are rejected by the reducer.
- "Requires attention" is derived via selectors, never stored.

## Git Hooks

[Husky](https://typicode.github.io/husky/) runs the following checks on every commit via `.husky/pre-commit`:

1. **Lint** — `npm run lint` (full project).
2. **Tests** — only staged `*.test.ts` / `*.test.tsx` files are passed to `vitest run`. If no test files are staged, the test step is skipped.

Hooks are installed automatically when you run `npm install` (via the `prepare` script).

## Editor Setup

The project includes VS Code workspace settings (`.vscode/settings.json`) that enable:

- **Format on save** via Prettier
- **Auto-fix ESLint** issues on save
- Recommended extensions: [Prettier](https://marketplace.visualstudio.com/items?itemName=esbenp.prettier-vscode) and [ESLint](https://marketplace.visualstudio.com/items?itemName=dbaeumer.vscode-eslint)

Open the project in VS Code and accept the recommended extensions prompt, or install them manually.

## Formatting & Linting

- **Prettier** handles code formatting (`.prettierrc`).
- **ESLint** handles code quality (`eslint.config.js`).
- `eslint-config-prettier` disables ESLint rules that conflict with Prettier.

## Architecture

See [AGENTS.md](AGENTS.md) for architectural principles and [docs/adr/](docs/adr/README.md) for decision records.

| ADR                                                  | Title                                        | Status   |
| ---------------------------------------------------- | -------------------------------------------- | -------- |
| [001](docs/adr/001-use-adrs.md)                      | Use ADRs to document architectural decisions | Accepted |
| [002](docs/adr/002-single-call-work-requests.md)     | API strategy — Load WorkRequests in one call | Accepted |
| [003](docs/adr/003-finalization-clears-attention.md) | Finalization clears attention flags          | Accepted |
| [004](docs/adr/004-semantic-mui-components.md)       | Semantic MUI Components                      | Accepted |
| [005](docs/adr/005-folder-per-component.md)          | Folder-per-Component Structure               | Accepted |
