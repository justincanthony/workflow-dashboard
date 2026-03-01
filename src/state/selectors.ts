// ---------------------------------------------------------------------------
// Selectors — Derive meaning from state. No business rules in UI.
// ---------------------------------------------------------------------------

import { requiresAttention, statusTransitions } from '../domain/rules';
import type {
  RelatedItem,
  RelatedItemId,
  RelatedItemStatus,
  WorkRequestId,
} from '../domain/types';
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

// --- Allowed transitions --------------------------------------------------

export const selectAllowedTransitions = (
  item: RelatedItem,
): RelatedItemStatus[] => statusTransitions[item.status];

// --- Per-item updating state ----------------------------------------------

export const selectIsUpdating = (state: AppState, id: RelatedItemId): boolean =>
  !!state.updatingRelatedItemIds[id];
