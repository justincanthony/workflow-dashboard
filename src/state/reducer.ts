// ---------------------------------------------------------------------------
// Reducer — Pure state transitions with invariant enforcement.
// ---------------------------------------------------------------------------

import { isValidTransition } from '../domain/rules';
import type {
  Organization,
  RelatedItem,
  RelatedItemId,
  RequestState,
  WorkRequest,
  WorkRequestId,
} from '../domain/types';

// --- Application State ----------------------------------------------------

export type AppState = {
  organizations: RequestState<Organization[]>;
  selectedOrganizationId: string | null;
  workRequests: RequestState<WorkRequest[]>;
  relatedItems: RequestState<RelatedItem[]>;
  /**
   * Cache of related items keyed by WorkRequest ID.
   * Populated as the user navigates Work Requests — enables attention
   * derivation in the sidebar for previously-visited WRs.
   */
  relatedItemsByWorkRequest: Record<WorkRequestId, RelatedItem[]>;
  updatingRelatedItemIds: Record<RelatedItemId, boolean>;
  selectedWorkRequestId: WorkRequestId | null;
  /** Transient error from a pessimistic update (status / finalization). */
  updateError: string | null;
};

export const initialState: AppState = {
  organizations: { data: [], loading: false, error: null },
  selectedOrganizationId: null,
  workRequests: { data: [], loading: false, error: null },
  relatedItems: { data: [], loading: false, error: null },
  relatedItemsByWorkRequest: {},
  updatingRelatedItemIds: {},
  selectedWorkRequestId: null,
  updateError: null,
};

// --- Actions (discriminated union) ----------------------------------------

export type AppAction =
  // Organizations
  | { type: 'FETCH_ORGANIZATIONS_REQUESTED' }
  | { type: 'FETCH_ORGANIZATIONS_SUCCEEDED'; payload: Organization[] }
  | { type: 'FETCH_ORGANIZATIONS_FAILED'; payload: string }
  | { type: 'ORGANIZATION_SELECTED'; payload: string | null }
  // Work Requests
  | { type: 'FETCH_WORK_REQUESTS_REQUESTED' }
  | { type: 'FETCH_WORK_REQUESTS_SUCCEEDED'; payload: WorkRequest[] }
  | { type: 'FETCH_WORK_REQUESTS_FAILED'; payload: string }
  // Related Items
  | { type: 'FETCH_RELATED_ITEMS_REQUESTED' }
  | { type: 'FETCH_RELATED_ITEMS_SUCCEEDED'; payload: RelatedItem[] }
  | { type: 'FETCH_RELATED_ITEMS_FAILED'; payload: string }
  // Update status (pessimistic)
  | {
      type: 'UPDATE_RELATED_ITEM_STATUS_REQUESTED';
      payload: { id: RelatedItemId };
    }
  | { type: 'UPDATE_RELATED_ITEM_STATUS_SUCCEEDED'; payload: RelatedItem }
  | {
      type: 'UPDATE_RELATED_ITEM_STATUS_FAILED';
      payload: { id: RelatedItemId; error: string };
    }
  // Update finalization (pessimistic)
  | {
      type: 'UPDATE_RELATED_ITEM_FINALIZATION_REQUESTED';
      payload: { id: RelatedItemId };
    }
  | {
      type: 'UPDATE_RELATED_ITEM_FINALIZATION_SUCCEEDED';
      payload: { updated: RelatedItem; workRequestId: WorkRequestId };
    }
  | {
      type: 'UPDATE_RELATED_ITEM_FINALIZATION_FAILED';
      payload: { id: RelatedItemId; error: string };
    }
  // Prefetch cache (sidebar attention badges)
  | {
      type: 'PREFETCH_RELATED_ITEMS_SUCCEEDED';
      payload: Record<WorkRequestId, RelatedItem[]>;
    }
  // Dismiss transient update error
  | { type: 'DISMISS_UPDATE_ERROR' }
  // Selection
  | { type: 'WORK_REQUEST_SELECTED'; payload: WorkRequestId | null };

// --- Helpers --------------------------------------------------------------

const replaceItem = (
  items: RelatedItem[],
  updated: RelatedItem,
): RelatedItem[] =>
  items.map((item) => (item.id === updated.id ? updated : item));

const setUpdating = (
  record: Record<RelatedItemId, boolean>,
  id: RelatedItemId,
  value: boolean,
): Record<RelatedItemId, boolean> => {
  if (value) return { ...record, [id]: true };
  const { [id]: _removed, ...rest } = record;
  void _removed;
  return rest;
};

/**
 * Sync the per-WR cache after any mutation to relatedItems.data.
 * Only updates the entry for the given workRequestId.
 * Defensively filters items to those belonging to the target WR.
 */
const syncItemsCache = (
  cache: Record<WorkRequestId, RelatedItem[]>,
  workRequestId: WorkRequestId | null,
  items: RelatedItem[],
): Record<WorkRequestId, RelatedItem[]> => {
  if (!workRequestId) return cache;
  return {
    ...cache,
    [workRequestId]: items.filter((ri) => ri.workRequestId === workRequestId),
  };
};

// --- Reducer --------------------------------------------------------------

export const appReducer = (state: AppState, action: AppAction): AppState => {
  switch (action.type) {
    // ---- Organizations ---------------------------------------------------
    case 'FETCH_ORGANIZATIONS_REQUESTED':
      return {
        ...state,
        organizations: { ...state.organizations, loading: true, error: null },
      };
    case 'FETCH_ORGANIZATIONS_SUCCEEDED':
      return {
        ...state,
        organizations: { data: action.payload, loading: false, error: null },
      };
    case 'FETCH_ORGANIZATIONS_FAILED':
      return {
        ...state,
        organizations: {
          ...state.organizations,
          loading: false,
          error: action.payload,
        },
      };
    case 'ORGANIZATION_SELECTED':
      return {
        ...state,
        selectedOrganizationId: action.payload,
        selectedWorkRequestId: null,
        relatedItems: { data: [], loading: false, error: null },
        updateError: null,
      };

    // ---- Work Requests ---------------------------------------------------
    case 'FETCH_WORK_REQUESTS_REQUESTED':
      return {
        ...state,
        workRequests: { ...state.workRequests, loading: true, error: null },
      };
    case 'FETCH_WORK_REQUESTS_SUCCEEDED':
      return {
        ...state,
        workRequests: { data: action.payload, loading: false, error: null },
      };
    case 'FETCH_WORK_REQUESTS_FAILED':
      return {
        ...state,
        workRequests: {
          ...state.workRequests,
          loading: false,
          error: action.payload,
        },
      };

    // ---- Prefetch cache (sidebar badges) ---------------------------------
    case 'PREFETCH_RELATED_ITEMS_SUCCEEDED':
      return {
        ...state,
        relatedItemsByWorkRequest: {
          ...state.relatedItemsByWorkRequest,
          ...action.payload,
        },
      };

    // ---- Related Items (fetch) -------------------------------------------
    case 'FETCH_RELATED_ITEMS_REQUESTED':
      return {
        ...state,
        relatedItems: { ...state.relatedItems, loading: true, error: null },
      };
    case 'FETCH_RELATED_ITEMS_SUCCEEDED':
      return {
        ...state,
        relatedItems: { data: action.payload, loading: false, error: null },
        relatedItemsByWorkRequest: syncItemsCache(
          state.relatedItemsByWorkRequest,
          state.selectedWorkRequestId,
          action.payload,
        ),
      };
    case 'FETCH_RELATED_ITEMS_FAILED':
      return {
        ...state,
        relatedItems: {
          ...state.relatedItems,
          loading: false,
          error: action.payload,
        },
      };

    // ---- Related Items — Status Update (pessimistic) ---------------------
    case 'UPDATE_RELATED_ITEM_STATUS_REQUESTED':
      return {
        ...state,
        updatingRelatedItemIds: setUpdating(
          state.updatingRelatedItemIds,
          action.payload.id,
          true,
        ),
      };
    case 'UPDATE_RELATED_ITEM_STATUS_SUCCEEDED': {
      const updated = action.payload;
      const current = state.relatedItems.data.find(
        (ri) => ri.id === updated.id,
      );

      // Invariant: reject invalid transitions (defensive — API should also guard)
      if (current && !isValidTransition(current.status, updated.status)) {
        console.warn(
          `Invalid transition rejected: ${current.status} → ${updated.status}`,
        );
        return {
          ...state,
          updatingRelatedItemIds: setUpdating(
            state.updatingRelatedItemIds,
            updated.id,
            false,
          ),
        };
      }

      // Invariant: auto-unfinalize when moving away from 'done'
      const corrected: RelatedItem =
        updated.status !== 'done' && updated.isFinalized
          ? { ...updated, isFinalized: false }
          : updated;

      const statusData = replaceItem(state.relatedItems.data, corrected);

      return {
        ...state,
        relatedItems: {
          ...state.relatedItems,
          data: statusData,
        },
        relatedItemsByWorkRequest: syncItemsCache(
          state.relatedItemsByWorkRequest,
          state.selectedWorkRequestId,
          statusData,
        ),
        updatingRelatedItemIds: setUpdating(
          state.updatingRelatedItemIds,
          updated.id,
          false,
        ),
      };
    }
    case 'UPDATE_RELATED_ITEM_STATUS_FAILED':
      return {
        ...state,
        updateError: action.payload.error,
        updatingRelatedItemIds: setUpdating(
          state.updatingRelatedItemIds,
          action.payload.id,
          false,
        ),
      };

    // ---- Related Items — Finalization Update (pessimistic) ---------------
    case 'UPDATE_RELATED_ITEM_FINALIZATION_REQUESTED':
      return {
        ...state,
        updatingRelatedItemIds: setUpdating(
          state.updatingRelatedItemIds,
          action.payload.id,
          true,
        ),
      };
    case 'UPDATE_RELATED_ITEM_FINALIZATION_SUCCEEDED': {
      const { updated, workRequestId } = action.payload;

      // Invariant: only 'done' items may be finalized
      if (updated.isFinalized && updated.status !== 'done') {
        console.warn('Finalization rejected: item status is not done.');
        return {
          ...state,
          updatingRelatedItemIds: setUpdating(
            state.updatingRelatedItemIds,
            updated.id,
            false,
          ),
        };
      }

      // Invariant: only one finalized item per work request
      const data = updated.isFinalized
        ? state.relatedItems.data.map((ri) => {
            if (ri.id === updated.id) return updated;
            if (ri.workRequestId === workRequestId && ri.isFinalized) {
              return { ...ri, isFinalized: false };
            }
            return ri;
          })
        : replaceItem(state.relatedItems.data, updated);

      return {
        ...state,
        relatedItems: { ...state.relatedItems, data },
        relatedItemsByWorkRequest: syncItemsCache(
          state.relatedItemsByWorkRequest,
          state.selectedWorkRequestId,
          data,
        ),
        updatingRelatedItemIds: setUpdating(
          state.updatingRelatedItemIds,
          updated.id,
          false,
        ),
      };
    }
    case 'UPDATE_RELATED_ITEM_FINALIZATION_FAILED':
      return {
        ...state,
        updateError: action.payload.error,
        updatingRelatedItemIds: setUpdating(
          state.updatingRelatedItemIds,
          action.payload.id,
          false,
        ),
      };

    // ---- Dismiss transient update error -----------------------------------
    case 'DISMISS_UPDATE_ERROR':
      return { ...state, updateError: null };

    // ---- Selection --------------------------------------------------------
    case 'WORK_REQUEST_SELECTED':
      return {
        ...state,
        selectedWorkRequestId: action.payload,
        // Set loading: true immediately so the UI shows a spinner on the
        // same render tick — avoids a brief flash of the empty kanban board
        // before the FETCH_RELATED_ITEMS_REQUESTED effect fires.
        relatedItems: {
          data: [],
          loading: action.payload !== null,
          error: null,
        },
        updateError: null,
      };

    default:
      return state;
  }
};
