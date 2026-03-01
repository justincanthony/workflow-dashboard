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
  workRequests: RequestState<WorkRequest[]>;
  relatedItems: RequestState<RelatedItem[]>;
  updatingRelatedItemIds: Record<RelatedItemId, boolean>;
  selectedWorkRequestId: WorkRequestId | null;
};

export const initialState: AppState = {
  organizations: { data: [], loading: false, error: null },
  workRequests: { data: [], loading: false, error: null },
  relatedItems: { data: [], loading: false, error: null },
  updatingRelatedItemIds: {},
  selectedWorkRequestId: null,
};

// --- Actions (discriminated union) ----------------------------------------

export type AppAction =
  // Organizations
  | { type: 'FETCH_ORGANIZATIONS_REQUESTED' }
  | { type: 'FETCH_ORGANIZATIONS_SUCCEEDED'; payload: Organization[] }
  | { type: 'FETCH_ORGANIZATIONS_FAILED'; payload: string }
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

      return {
        ...state,
        relatedItems: {
          ...state.relatedItems,
          data: replaceItem(state.relatedItems.data, corrected),
        },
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
        relatedItems: {
          ...state.relatedItems,
          error: action.payload.error,
        },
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
        relatedItems: {
          ...state.relatedItems,
          error: action.payload.error,
        },
        updatingRelatedItemIds: setUpdating(
          state.updatingRelatedItemIds,
          action.payload.id,
          false,
        ),
      };

    // ---- Selection --------------------------------------------------------
    case 'WORK_REQUEST_SELECTED':
      return {
        ...state,
        selectedWorkRequestId: action.payload,
        relatedItems: { data: [], loading: false, error: null },
      };

    default:
      return state;
  }
};
