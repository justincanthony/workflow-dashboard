# ADR 005 — Folder-per-Component Structure

**Status:** Accepted

## Context

As the project grows, co-locating related files (tests, styles, stories, sub-components) next to the component they belong to becomes increasingly useful. Flat file layouts like `components/RelatedItemCard.tsx` offer no natural place for these siblings and lead to cluttered directories.

We needed a convention that:

- Scales to additional per-component files without polluting the parent directory.
- Preserves existing bare-path imports (`'../components/RelatedItemCard'`) with zero changes.
- Is easy for contributors (human and AI) to follow mechanically.

## Decision

Every component and page module uses a **folder-per-component** layout:

```
src/components/
  RelatedItemCard/
    index.tsx        ← component source (default export)
  WorkRequestListItem/
    index.tsx
  …

src/pages/
  DashboardPage/
    index.tsx
  …
```

### Rules

1. Each component or page lives in a folder whose name matches the component name (PascalCase).
2. The main source file is always `index.tsx` and carries the component's **default export**.
3. Co-located files (tests, sub-components, constants) go in the same folder:
   - `ComponentName.test.tsx`
   - `ComponentName.styles.ts`
   - `useComponentNameLogic.ts`
   - etc.
4. Imports from outside the folder use the bare folder path:
   ```ts
   import RelatedItemCard from '../components/RelatedItemCard';
   ```
   Node / bundler resolution maps this to `RelatedItemCard/index.tsx` automatically.
5. Do **not** create a top-level barrel (`components/index.ts`) re-exporting all components — keep imports explicit.

## Consequences

- **Positive:** Adding tests, stories, or helpers for a component is a simple file addition — no refactoring required.
- **Positive:** Existing import paths remain stable; moves are invisible to consumers.
- **Positive:** Directory listing immediately shows which components exist.
- **Trade-off:** One extra directory level per component — acceptable given the co-location benefits.
- **Trade-off:** `index.tsx` as a filename is less descriptive in editor tabs; mitigated by the parent folder name appearing in most editors' tab labels.
