// ---------------------------------------------------------------------------
// Selectors — Derive meaning from state. No business rules in UI.
// ---------------------------------------------------------------------------

import { requiresAttention } from '../domain/rules';
import type {
  RelatedItem,
  RelatedItemId,
  RelatedItemStatus,
  WorkRequestId,
} from '../domain/types';
import { RELATED_ITEM_STATUSES } from '../domain/types';
import type { AppState } from './reducer';

// --- Work Requests --------------------------------------------------------

export const selectWorkRequests = (state: AppState) => state.workRequests;

export const selectSelectedWorkRequestId = (state: AppState) =>
  state.selectedWorkRequestId;

// --- Related Items --------------------------------------------------------

export const selectRelatedItems = (state: AppState) => state.relatedItems;

export const selectRelatedItemsByWorkRequest = (
  state: AppState,
  workRequestId: WorkRequestId,
): RelatedItem[] =>
  state.relatedItems.data.filter((ri) => ri.workRequestId === workRequestId);

export const selectFinalizedItem = (
  state: AppState,
  workRequestId: WorkRequestId,
): RelatedItem | undefined =>
  state.relatedItems.data.find(
    (ri) => ri.workRequestId === workRequestId && ri.isFinalized,
  );

export const selectItemsRequiringAttention = (
  state: AppState,
  workRequestId: WorkRequestId,
): RelatedItem[] => {
  const finalized = selectFinalizedItem(state, workRequestId);
  if (finalized) return []; // WR is resolved — no items need attention
  return selectRelatedItemsByWorkRequest(state, workRequestId).filter(
    requiresAttention,
  );
};

// --- Per-item attention (finalization-aware) --------------------------------

export const selectItemRequiresAttention = (
  state: AppState,
  item: RelatedItem,
): boolean => {
  if (!requiresAttention(item)) return false;
  const finalized = selectFinalizedItem(state, item.workRequestId);
  return !finalized; // suppress when WR already has a finalized item
};

// --- WorkRequest requires attention ---------------------------------------
// A WorkRequest needs attention when it has no finalized related item.
// Once finalized, the WR is considered resolved regardless of sibling statuses.

export const selectWorkRequestRequiresAttention = (
  state: AppState,
  workRequestId: WorkRequestId,
): boolean => {
  const items = selectRelatedItemsByWorkRequest(state, workRequestId);
  if (items.length === 0) return false;
  const hasFinalized = items.some((ri) => ri.isFinalized);
  return !hasFinalized;
};

// --- Related Items grouped by status (kanban columns) ---------------------

export type RelatedItemsByStatus = Record<RelatedItemStatus, RelatedItem[]>;

export const selectRelatedItemsGroupedByStatus = (
  state: AppState,
): RelatedItemsByStatus => {
  const initial = Object.fromEntries(
    RELATED_ITEM_STATUSES.map((s) => [s, [] as RelatedItem[]]),
  ) as RelatedItemsByStatus;

  return state.relatedItems.data.reduce<RelatedItemsByStatus>((acc, item) => {
    acc[item.status].push(item);
    return acc;
  }, initial);
};

// --- Allowed transitions --------------------------------------------------

export const selectAllowedTransitions = (
  item: RelatedItem,
): RelatedItemStatus[] =>
  RELATED_ITEM_STATUSES.filter((s) => s !== item.status);

// --- Per-item updating state ----------------------------------------------

export const selectIsUpdating = (state: AppState, id: RelatedItemId): boolean =>
  !!state.updatingRelatedItemIds[id];
