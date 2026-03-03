// ---------------------------------------------------------------------------
// Selectors — Derive meaning from state. No business rules in UI.
// ---------------------------------------------------------------------------

import { requiresAttention } from '../domain/rules';
import type {
  Organization,
  RelatedItem,
  RelatedItemId,
  RelatedItemStatus,
  RequestState,
  WorkRequest,
  WorkRequestId,
} from '../domain/types';
import { RELATED_ITEM_STATUSES } from '../domain/types';
import type { AppState } from './reducer';

// --- Organizations --------------------------------------------------------

export const selectOrganizations = (
  state: AppState,
): RequestState<Organization[]> => state.organizations;

export const selectSelectedOrganizationId = (
  state: AppState,
): string | null => state.selectedOrganizationId;

// --- Work Requests --------------------------------------------------------

export const selectWorkRequests = (state: AppState) => state.workRequests;

export const selectFilteredWorkRequests = (
  state: AppState,
): WorkRequest[] => {
  const { data } = state.workRequests;
  const orgId = state.selectedOrganizationId;
  if (orgId === null) return data;
  return data.filter((wr) => wr.organizationId === orgId);
};

export const selectSelectedWorkRequestId = (state: AppState) =>
  state.selectedWorkRequestId;

// --- Related Items --------------------------------------------------------

export const selectRelatedItems = (state: AppState) => state.relatedItems;

export const selectFinalizedItem = (
  state: AppState,
  workRequestId: WorkRequestId,
): RelatedItem | undefined =>
  state.relatedItems.data.find(
    (ri) => ri.workRequestId === workRequestId && ri.isFinalized,
  );

// --- Per-item attention ----------------------------------------------------
// An item requires attention when it is done + not finalized.
// However, once *any* sibling in the same WR is finalized the decision is
// made — all attention is suppressed for that WR's items.

export const selectItemRequiresAttention = (
  state: AppState,
  item: RelatedItem,
): boolean => {
  if (!requiresAttention(item)) return false;
  const finalized = selectFinalizedItem(state, item.workRequestId);
  return !finalized; // suppress when WR already has a finalized item
};

// --- WorkRequest-level attention -------------------------------------------
// Derives the attention badge for a WR from the flat relatedItems array.
//
//  'needs-attention' — at least one done+!finalized item, none finalized
//  'resolved'        — a finalized item exists
//  'none'            — no done items yet (nothing actionable)
//  null              — items never loaded

export type WorkRequestAttention =
  | 'needs-attention'
  | 'resolved'
  | 'none'
  | null;

export const selectWorkRequestRequiresAttention = (
  state: AppState,
  workRequestId: WorkRequestId,
): WorkRequestAttention => {
  if (state.relatedItems.loading) return null;
  const items = state.relatedItems.data.filter(
    (ri) => ri.workRequestId === workRequestId,
  );
  if (items.length === 0) return 'none';
  const hasFinalized = items.some((ri) => ri.isFinalized);
  if (hasFinalized) return 'resolved';
  const hasDoneUnfinalized = items.some(requiresAttention);
  return hasDoneUnfinalized ? 'needs-attention' : 'none';
};

// --- Related Items grouped by status (kanban columns) ---------------------

export type RelatedItemsByStatus = Record<RelatedItemStatus, RelatedItem[]>;

export const selectRelatedItemsGroupedByStatus = (
  state: AppState,
): RelatedItemsByStatus => {
  const wrId = state.selectedWorkRequestId;
  const items = wrId
    ? state.relatedItems.data.filter((ri) => ri.workRequestId === wrId)
    : [];

  const initial = Object.fromEntries(
    RELATED_ITEM_STATUSES.map((s) => [s, [] as RelatedItem[]]),
  ) as RelatedItemsByStatus;

  return items.reduce<RelatedItemsByStatus>((acc, item) => {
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

// --- Map selectors (non-parametric) ---------------------------------------
// These precompute per-entity derived values so components can subscribe via
// useAppSelector. Each returns a Record keyed by entity ID, re-evaluated
// only when the source slice changes.

/** Attention state for every WR, derived from the flat relatedItems array. */
export const selectWorkRequestAttentionMap = (
  state: AppState,
): Record<WorkRequestId, WorkRequestAttention> => {
  if (state.relatedItems.loading) return {};
  // Group items by workRequestId
  const byWr = new Map<WorkRequestId, RelatedItem[]>();
  for (const item of state.relatedItems.data) {
    const list = byWr.get(item.workRequestId);
    if (list) list.push(item);
    else byWr.set(item.workRequestId, [item]);
  }
  const result: Record<WorkRequestId, WorkRequestAttention> = {};
  for (const [wrId, items] of byWr) {
    if (items.length === 0) {
      result[wrId] = 'none';
      continue;
    }
    const hasFinalized = items.some((ri) => ri.isFinalized);
    if (hasFinalized) {
      result[wrId] = 'resolved';
      continue;
    }
    result[wrId] = items.some(requiresAttention) ? 'needs-attention' : 'none';
  }
  return result;
};

/** Per-item attention with finalization-sibling suppression. */
export const selectItemAttentionMap = (
  state: AppState,
): Record<RelatedItemId, boolean> => {
  const items = state.relatedItems.data;
  const finalizedByWr = new Map<WorkRequestId, boolean>();
  for (const item of items) {
    if (item.isFinalized) finalizedByWr.set(item.workRequestId, true);
  }
  const result: Record<RelatedItemId, boolean> = {};
  for (const item of items) {
    if (!requiresAttention(item)) {
      result[item.id] = false;
      continue;
    }
    result[item.id] = !finalizedByWr.has(item.workRequestId);
  }
  return result;
};

/** The updating-IDs record from state (already a stable reference). */
export const selectUpdatingRelatedItemIds = (
  state: AppState,
): Record<RelatedItemId, boolean> => state.updatingRelatedItemIds;

/** Finalized item keyed by WorkRequest ID. */
export const selectFinalizedItemByWorkRequest = (
  state: AppState,
): Record<WorkRequestId, RelatedItem> => {
  const result: Record<WorkRequestId, RelatedItem> = {};
  for (const item of state.relatedItems.data) {
    if (item.isFinalized) result[item.workRequestId] = item;
  }
  return result;
};

// --- Transient update error -----------------------------------------------

export const selectUpdateError = (state: AppState): string | null =>
  state.updateError;
