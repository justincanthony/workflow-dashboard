import Box from '@mui/material/Box';
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useCallback, useEffect, useState } from 'react';

import {
  getAllRelatedItems,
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
import type { RelatedItemStatus } from '../../domain/types';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import {
  selectFinalizedItemByWorkRequest,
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
  const finalizedByWr = useAppSelector(selectFinalizedItemByWorkRequest);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  // --- Confirmation dialog state ------------------------------------------
  const [pendingFinalization, setPendingFinalization] =
    useState<PendingFinalization | null>(null);

  // Resolve the title of the currently-finalized item (for the dialog message).
  const currentFinalized = pendingFinalization
    ? finalizedByWr[pendingFinalization.workRequestId]
    : undefined;

  const selectedId = useAppSelector((s) => s.selectedWorkRequestId);

  /** Mobile back: deselect the current work request to return to the list. */
  const handleBack = useCallback(() => {
    dispatch({ type: 'WORK_REQUEST_SELECTED', payload: null });
  }, [dispatch]);

  // --- Transient update error (Snackbar) ----------------------------------
  const updateError = useAppSelector(selectUpdateError);

  const handleDismissUpdateError = useCallback(() => {
    dispatch({ type: 'DISMISS_UPDATE_ERROR' });
  }, [dispatch]);

  // --- Fetch work requests, organizations, and all related items on mount --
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

    try {
      const workRequests = await getWorkRequests();
      dispatch({
        type: 'FETCH_WORK_REQUESTS_SUCCEEDED',
        payload: workRequests,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      dispatch({ type: 'FETCH_WORK_REQUESTS_FAILED', payload: message });
      await orgFetch;
      return;
    }

    // Load all related items in one call — selectors derive per-WR views.
    dispatch({ type: 'FETCH_RELATED_ITEMS_REQUESTED' });
    try {
      const allItems = await getAllRelatedItems();
      dispatch({ type: 'FETCH_RELATED_ITEMS_SUCCEEDED', payload: allItems });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      dispatch({ type: 'FETCH_RELATED_ITEMS_FAILED', payload: message });
    }

    await orgFetch;
  }, [dispatch]);

  useEffect(() => {
    loadWorkRequests();
  }, [loadWorkRequests]);

  // --- Retry handler for related items error state -----------------------
  const handleRetry = useCallback(async () => {
    dispatch({ type: 'FETCH_RELATED_ITEMS_REQUESTED' });
    try {
      const allItems = await getAllRelatedItems();
      dispatch({ type: 'FETCH_RELATED_ITEMS_SUCCEEDED', payload: allItems });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      dispatch({ type: 'FETCH_RELATED_ITEMS_FAILED', payload: message });
    }
  }, [dispatch]);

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
      const existing = finalizedByWr[workRequestId];
      if (existing) {
        // Another item is finalized → ask for confirmation.
        setPendingFinalization({ itemId, isFinalized, workRequestId });
      } else {
        executeFinalizeToggle(itemId, isFinalized, workRequestId);
      }
    },
    [finalizedByWr, executeFinalizeToggle],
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

  // On mobile, show only one panel at a time: list or details.
  const showSidebar = !isMobile || selectedId === null;
  const showDetails = !isMobile || selectedId !== null;

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: { xs: 'column', md: 'row' },
        height: '100vh',
        bgcolor: 'background.default',
      }}
    >
      {showSidebar && <WorkRequestsPanel onRetry={loadWorkRequests} />}
      {showDetails && (
        <ErrorBoundary>
          <WorkRequestDetailsPanel
            onRetry={handleRetry}
            onStatusChange={handleStatusChange}
            onFinalizeToggle={handleFinalizeToggle}
            onBack={isMobile ? handleBack : undefined}
          />
        </ErrorBoundary>
      )}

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
