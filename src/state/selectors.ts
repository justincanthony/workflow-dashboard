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

// --- Organizations --------------------------------------------------------

export const selectOrganizations = (state: AppState) => state.organizations;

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
): RelatedItem[] =>
  selectRelatedItemsByWorkRequest(state, workRequestId).filter(
    requiresAttention,
  );

// --- WorkRequest requires attention ---------------------------------------
// (!hasFinalizedItem) OR (any related item status !== "done")

export const selectWorkRequestRequiresAttention = (
  state: AppState,
  workRequestId: WorkRequestId,
): boolean => {
  const items = selectRelatedItemsByWorkRequest(state, workRequestId);
  const hasFinalized = items.some((ri) => ri.isFinalized);
  const anyNotDone = items.some(requiresAttention);
  return !hasFinalized || anyNotDone;
};

// --- Allowed transitions --------------------------------------------------

export const selectAllowedTransitions = (
  item: RelatedItem,
): RelatedItemStatus[] => statusTransitions[item.status];

// --- Per-item updating state ----------------------------------------------

export const selectIsUpdating = (state: AppState, id: RelatedItemId): boolean =>
  !!state.updatingRelatedItemIds[id];
