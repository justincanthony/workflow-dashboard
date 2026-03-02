# Adding a New Status

> Step-by-step checklist for adding a new `RelatedItemStatus` value.
>
> The system is designed for **additive extensibility** (AGENTS.md §2.4) —
> extending it should be mechanical, not magical. Follow each step below and
> the compiler + test suite will catch anything you miss.

---

## 1. Add the value to the `RelatedItemStatus` union

**File:** `src/domain/types.ts`

```ts
export type RelatedItemStatus = 'todo' | 'in_progress' | 'blocked' | 'done' | 'your_new_status';
```

After this change TypeScript will report errors everywhere a
`Record<RelatedItemStatus, …>` is missing the new key — follow those errors
to complete the remaining steps.

## 2. Add to the `RELATED_ITEM_STATUSES` tuple

**File:** `src/domain/types.ts`

```ts
export const RELATED_ITEM_STATUSES: readonly RelatedItemStatus[] = [
  'todo',
  'in_progress',
  'blocked',
  'done',
  'your_new_status',
];
```

The tuple controls **column order** in the kanban board — position the new
value where it belongs in the workflow.

## 3. Add an entry to `statusChipColor`

**File:** `src/domain/types.ts`

```ts
export const statusChipColor: Record<RelatedItemStatus, string> = {
  todo: '#…',
  in_progress: '#…',
  blocked: '#…',
  done: '#…',
  your_new_status: '#HEX_COLOR',
};
```

Pick a hex color that is visually distinct from the existing palette.

## 4. Add an entry to `statusMeta`

**File:** `src/domain/rules.ts`

```ts
export const statusMeta: Record<RelatedItemStatus, { label: string }> = {
  todo: { label: 'To Do' },
  in_progress: { label: 'In Progress' },
  blocked: { label: 'Blocked' },
  done: { label: 'Done' },
  your_new_status: { label: 'Your New Status' },
};
```

The `label` value is what the UI displays — it must be non-empty.

## 5. (Optional) Add seed data

**File:** `src/api/mockDb.ts`

Add one or more `RelatedItem` entries with the new status so the kanban
column is populated during development.

## 6. Update tests

### `src/domain/rules.test.ts`

Add the new status to the local `ALL_STATUSES` array:

```ts
const ALL_STATUSES: RelatedItemStatus[] = [
  'todo',
  'in_progress',
  'blocked',
  'done',
  'your_new_status',
];
```

### `src/domain/types.test.ts`

Same change — add the new status to the local `ALL_STATUSES` array and
update the `RELATED_ITEM_STATUSES` ordering assertion.

---

## Verification

```bash
npx vitest --run   # all tests pass
npx eslint .       # no lint errors
```

If both commands are clean, the new status is fully integrated. No other
files need changes — the kanban board, status dropdown, transition logic,
and attention model all derive behaviour from the maps and tuple above.
