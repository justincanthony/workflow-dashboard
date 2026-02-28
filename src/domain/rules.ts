// ---------------------------------------------------------------------------
// Domain Rules — Status metadata, transitions, and finalization logic.
// Single source of truth for all business rules.
// ---------------------------------------------------------------------------

import type { RelatedItem, RelatedItemStatus } from './types';

// --- Status Metadata (labels only — no business rules here) ---------------

export const statusMeta: Record<RelatedItemStatus, { label: string }> = {
  todo: { label: 'To Do' },
  in_progress: { label: 'In Progress' },
  blocked: { label: 'Blocked' },
  done: { label: 'Done' },
};

// --- Status Transitions ---------------------------------------------------

export const statusTransitions: Record<RelatedItemStatus, RelatedItemStatus[]> =
  {
    todo: ['in_progress'],
    in_progress: ['blocked', 'done'],
    blocked: ['in_progress'],
    done: ['in_progress'], // reopen
  };

/** Check whether a transition from `from` → `to` is allowed. */
export const isValidTransition = (
  from: RelatedItemStatus,
  to: RelatedItemStatus,
): boolean => statusTransitions[from].includes(to);

// --- Finalization Rules ---------------------------------------------------

/** Can this item be finalized? (must be 'done' and not already finalized) */
export const canFinalize = (item: RelatedItem): boolean =>
  item.status === 'done' && !item.isFinalized;

/** Can this item be unfinalized? */
export const canUnfinalize = (item: RelatedItem): boolean => item.isFinalized;

// --- Derived: "Requires Attention" ----------------------------------------

// "Requires attention" is a UI-derived concept.
// Keep this predicate status-based if you want it reused by selectors.
export const requiresAttention = (item: RelatedItem): boolean =>
  item.status !== 'done';
