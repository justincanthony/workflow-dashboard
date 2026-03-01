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
// Any status may transition to any other status (except itself).

/** Check whether a transition from `from` → `to` is allowed. */
export const isValidTransition = (
  from: RelatedItemStatus,
  to: RelatedItemStatus,
): boolean => from !== to;

// --- Finalization Rules ---------------------------------------------------

/** Can this item be finalized? (must be 'done' and not already finalized) */
export const canFinalize = (item: RelatedItem): boolean =>
  item.status === 'done' && !item.isFinalized;

/** Can this item be unfinalized? */
export const canUnfinalize = (item: RelatedItem): boolean => item.isFinalized;

// --- Derived: "Requires Attention" ----------------------------------------

// An individual item requires attention when it is done but not yet finalized.
// This signals that the user must choose whether to finalize it.
// Items in todo / in_progress / blocked are normal workflow — the kanban lane
// already communicates their state.
// Finalization-sibling suppression is handled at the selector layer.
export const requiresAttention = (item: RelatedItem): boolean =>
  item.status === 'done' && !item.isFinalized;
