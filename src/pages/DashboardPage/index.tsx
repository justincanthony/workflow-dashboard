import Box from '@mui/material/Box';
import { useCallback, useEffect, useRef, useState } from 'react';

import {
  fetchRelatedItems,
  getOrganizations,
  getWorkRequests,
  updateRelatedItemFinalization,
  updateRelatedItemStatus,
} from '../../api/mockApi';
import ConfirmFinalizeDialog from '../../components/ConfirmFinalizeDialog';
import ErrorBoundary from '../../components/ErrorBoundary';
import ErrorSnackbar from '../../components/ErrorSnackbar';
import WorkRequestDetailsPanel from '../../components/WorkRequestDetailsPanel';
import WorkRequestsPanel from '../../components/WorkRequestsPanel';
import type { RelatedItem, RelatedItemStatus } from '../../domain/types';
import { useAppDispatch, useAppSelector, useAppState } from '../../state/hooks';
import {
  selectFinalizedItem,
  selectSelectedWorkRequestId,
  selectUpdateError,
} from '../../state/selectors';

// Pending finalization request — stored when confirmation is needed.
type PendingFinalization = {
  itemId: string;
  isFinalized: boolean;
  workRequestId: string;
};

const DashboardPage = () => {
  const dispatch = useAppDispatch();
  const selectedId = useAppSelector(selectSelectedWorkRequestId);

  // Full state needed for parametric selectFinalizedItem in handleFinalizeToggle.
  const state = useAppState();

  // --- Confirmation dialog state ------------------------------------------
  const [pendingFinalization, setPendingFinalization] =
    useState<PendingFinalization | null>(null);

  // Resolve the title of the currently-finalized item (for the dialog message).
  const currentFinalized = pendingFinalization
    ? selectFinalizedItem(state, pendingFinalization.workRequestId)
    : undefined;

  // --- Transient update error (Snackbar) ----------------------------------
  const updateError = useAppSelector(selectUpdateError);

  const handleDismissUpdateError = useCallback(() => {
    dispatch({ type: 'DISMISS_UPDATE_ERROR' });
  }, [dispatch]);

  // --- Fetch work requests + organizations on mount --------------------
  const loadWorkRequests = useCallback(async () => {
    dispatch({ type: 'FETCH_WORK_REQUESTS_REQUESTED' });
    dispatch({ type: 'FETCH_ORGANIZATIONS_REQUESTED' });

    // Org fetch — independent of WR fetch; failure only disables the filter.
    const orgFetch = getOrganizations()
      .then((orgs) =>
        dispatch({ type: 'FETCH_ORGANIZATIONS_SUCCEEDED', payload: orgs }),
      )
      .catch((err) => {
        const message = err instanceof Error ? err.message : 'Unknown error';
        dispatch({ type: 'FETCH_ORGANIZATIONS_FAILED', payload: message });
      });

    let workRequests;
    try {
      workRequests = await getWorkRequests();
      dispatch({
        type: 'FETCH_WORK_REQUESTS_SUCCEEDED',
        payload: workRequests,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      dispatch({ type: 'FETCH_WORK_REQUESTS_FAILED', payload: message });
      // Wait for org fetch to settle before returning
      await orgFetch;
      return;
    }

    // Prefetch related items for every WR so the sidebar can show
    // attention badges on first render. Uses allSettled so one WR
    // failing doesn't block the rest.
    const results = await Promise.allSettled(
      workRequests.map(async (wr) => {
        const items = await fetchRelatedItems(wr.id);
        return [wr.id, items] as const;
      }),
    );

    type PrefetchEntry = readonly [string, RelatedItem[]];

    const fulfilled = results
      .filter(
        (r): r is PromiseFulfilledResult<PrefetchEntry> =>
          r.status === 'fulfilled',
      )
      .map((r) => r.value);

    if (fulfilled.length > 0) {
      dispatch({
        type: 'PREFETCH_RELATED_ITEMS_SUCCEEDED',
        payload: Object.fromEntries(fulfilled),
      });
    }

    // Ensure org fetch is settled before the callback ends
    await orgFetch;
  }, [dispatch]);

  useEffect(() => {
    loadWorkRequests();
  }, [loadWorkRequests]);

  // --- Fetch related items when selection changes -------------------------
  const abortControllerRef = useRef<AbortController | null>(null);

  const loadRelatedItems = useCallback(
    async (workRequestId: string, signal?: AbortSignal) => {
      dispatch({ type: 'FETCH_RELATED_ITEMS_REQUESTED' });
      try {
        const items = await fetchRelatedItems(workRequestId, signal);
        if (signal?.aborted) return;
        dispatch({ type: 'FETCH_RELATED_ITEMS_SUCCEEDED', payload: items });
      } catch (err) {
        if (signal?.aborted) return;
        const message = err instanceof Error ? err.message : 'Unknown error';
        dispatch({ type: 'FETCH_RELATED_ITEMS_FAILED', payload: message });
      }
    },
    [dispatch],
  );

  useEffect(() => {
    if (selectedId === null) return;

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    loadRelatedItems(selectedId, controller.signal);

    return () => {
      controller.abort();
    };
  }, [selectedId, loadRelatedItems]);

  // --- Retry handler for error state -------------------------------------
  const handleRetry = useCallback(() => {
    if (selectedId !== null) {
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;
      loadRelatedItems(selectedId, controller.signal);
    }
  }, [selectedId, loadRelatedItems]);

  // --- Pessimistic status change -----------------------------------------
  const handleStatusChange = useCallback(
    async (itemId: string, newStatus: RelatedItemStatus) => {
      dispatch({
        type: 'UPDATE_RELATED_ITEM_STATUS_REQUESTED',
        payload: { id: itemId },
      });
      try {
        const updated = await updateRelatedItemStatus(itemId, newStatus);
        dispatch({
          type: 'UPDATE_RELATED_ITEM_STATUS_SUCCEEDED',
          payload: updated,
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        dispatch({
          type: 'UPDATE_RELATED_ITEM_STATUS_FAILED',
          payload: { id: itemId, error: message },
        });
      }
    },
    [dispatch],
  );

  // --- Pessimistic finalization toggle (ADR 006) --------------------------

  /** Perform the actual finalization API call + dispatch. */
  const executeFinalizeToggle = useCallback(
    async (itemId: string, isFinalized: boolean, workRequestId: string) => {
      const newFinalized = !isFinalized;

      dispatch({
        type: 'UPDATE_RELATED_ITEM_FINALIZATION_REQUESTED',
        payload: { id: itemId },
      });
      try {
        const updated = await updateRelatedItemFinalization(
          itemId,
          newFinalized,
        );
        dispatch({
          type: 'UPDATE_RELATED_ITEM_FINALIZATION_SUCCEEDED',
          payload: { updated, workRequestId },
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        dispatch({
          type: 'UPDATE_RELATED_ITEM_FINALIZATION_FAILED',
          payload: { id: itemId, error: message },
        });
      }
    },
    [dispatch],
  );

  /**
   * Entry-point for the finalize toggle. If another item in the same work
   * request is already finalized, show a confirmation dialog instead of
   * proceeding immediately.
   */
  const handleFinalizeToggle = useCallback(
    (itemId: string, isFinalized: boolean, workRequestId: string) => {
      // Unfinalizing never displaces another item — proceed immediately.
      if (isFinalized) {
        executeFinalizeToggle(itemId, isFinalized, workRequestId);
        return;
      }

      // Finalizing — check whether another item is already finalized.
      const existing = selectFinalizedItem(state, workRequestId);
      if (existing) {
        // Another item is finalized → ask for confirmation.
        setPendingFinalization({ itemId, isFinalized, workRequestId });
      } else {
        executeFinalizeToggle(itemId, isFinalized, workRequestId);
      }
    },
    [state, executeFinalizeToggle],
  );

  // --- Confirmation dialog handlers ---------------------------------------

  const handleConfirmFinalization = useCallback(() => {
    if (pendingFinalization) {
      executeFinalizeToggle(
        pendingFinalization.itemId,
        pendingFinalization.isFinalized,
        pendingFinalization.workRequestId,
      );
    }
    setPendingFinalization(null);
  }, [pendingFinalization, executeFinalizeToggle]);

  const handleCancelFinalization = useCallback(() => {
    setPendingFinalization(null);
  }, []);

  return (
    <Box
      sx={{ display: 'flex', height: '100vh', bgcolor: 'background.default' }}
    >
      <WorkRequestsPanel onRetry={loadWorkRequests} />
      <ErrorBoundary>
        <WorkRequestDetailsPanel
          onRetry={handleRetry}
          onStatusChange={handleStatusChange}
          onFinalizeToggle={handleFinalizeToggle}
        />
      </ErrorBoundary>

      {/* Confirmation dialog: replacing an existing finalized item */}
      <ConfirmFinalizeDialog
        open={pendingFinalization !== null}
        currentFinalizedTitle={currentFinalized?.title ?? ''}
        onConfirm={handleConfirmFinalization}
        onCancel={handleCancelFinalization}
      />

      {/* Dismissable update-error alert */}
      <ErrorSnackbar error={updateError} onDismiss={handleDismissUpdateError} />
    </Box>
  );
};

export default DashboardPage;
