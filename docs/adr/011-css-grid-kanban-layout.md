# ADR 011 — CSS Grid Kanban Layout

**Status:** Accepted

## Context

The kanban board in `WorkRequestDetailsPanel` renders four status columns in a
horizontal `Stack` (CSS flexbox row). Each `KanbanColumn` uses `flex: 1` with
`minWidth: 0` to share the available width equally.

This creates two problems:

1. **Aggressive word-breaking at normal viewport widths.**
   With four equal-width flex children and the details panel already sharing
   horizontal space with the work-request list, each column can become very
   narrow. The `word-break: break-word` rule on `RelatedItemCard` title
   text then splits words mid-syllable, harming readability.

2. **No responsive wrapping.**
   `flex: 1` in a single row never wraps — all four columns are always forced
   onto one line regardless of available space. On smaller viewports the
   columns compress until content is unreadable rather than reflowing into a
   multi-row layout.

Both issues are layout-only; no business logic, state management, or test
coverage is affected.

## Decision

Replace the flex-row `Stack` with a CSS Grid container using
`repeat(auto-fill, minmax(240px, 1fr))`:

```tsx
<Box
  display="grid"
  gridTemplateColumns="repeat(auto-fill, minmax(240px, 1fr))"
  gap={1.5}
  sx={{ flex: 1, overflow: 'auto', px: 2, pb: 2 }}
>
```

Accompanying changes:

- **KanbanColumn** — Remove `flex: 1` from the outer `Card`. The grid now
  controls column sizing. Keep `minWidth: 0` as a standard grid-child reset
  to prevent content from blowing out the track.

- **RelatedItemCard** — Change `wordBreak: 'break-word'` to
  `overflowWrap: 'break-word'` on the title `Typography`. `overflow-wrap`
  only breaks when a single word exceeds the container width, preserving
  natural word boundaries at normal sizes.

The `240px` minimum was chosen because it comfortably fits three-to-four-word
titles and the icon + kebab chrome without triggering a wrap. At typical
dashboard widths (~1200 px details panel) four columns still fit in a single
row; below ~1000 px the grid automatically wraps to 2×2 or a single column.

## Consequences

**Positive**

- Card titles display naturally without mid-word breaks at normal widths.
- The board gracefully degrades on narrow viewports instead of compressing
  columns to unusable widths.
- The change is purely CSS — all existing test IDs, conditional rendering,
  and component contracts remain unchanged.

**Negative**

- `auto-fill` with `minmax` introduces a layout behaviour that is slightly
  less predictable than a fixed four-column grid — column count depends on
  container width. This is an acceptable trade-off for responsive wrapping.
- The `240px` floor is a design constant that may need tuning if card content
  changes significantly.

**Neutral**

- No new dependencies. CSS Grid is supported in all target browsers.
- Test suites are unaffected (layout changes, not structural).
