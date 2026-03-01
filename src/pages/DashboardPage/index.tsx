import Box from '@mui/material/Box';
import { useCallback, useEffect } from 'react';

import {
  fetchRelatedItems,
  getWorkRequests,
  updateRelatedItemFinalization,
  updateRelatedItemStatus,
} from '../../api/mockApi';
import WorkRequestDetailsPanel from '../../components/WorkRequestDetailsPanel';
import WorkRequestsPanel from '../../components/WorkRequestsPanel';
import type { RelatedItemStatus } from '../../domain/types';
import { useAppDispatch, useAppState } from '../../state/hooks';
import {
  selectRelatedItems,
  selectSelectedWorkRequestId,
} from '../../state/selectors';

const DashboardPage = () => {
  const state = useAppState();
  const dispatch = useAppDispatch();
  const selectedId = selectSelectedWorkRequestId(state);

  // --- Fetch work requests on mount --------------------------------------
  useEffect(() => {
    const load = async () => {
      dispatch({ type: 'FETCH_WORK_REQUESTS_REQUESTED' });
      try {
        const workRequests = await getWorkRequests();
        dispatch({
          type: 'FETCH_WORK_REQUESTS_SUCCEEDED',
          payload: workRequests,
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        dispatch({ type: 'FETCH_WORK_REQUESTS_FAILED', payload: message });
      }
    };

    load();
  }, [dispatch]);

  // --- Fetch related items when selection changes -------------------------
  const loadRelatedItems = useCallback(
    async (workRequestId: string) => {
      dispatch({ type: 'FETCH_RELATED_ITEMS_REQUESTED' });
      try {
        const items = await fetchRelatedItems(workRequestId);
        dispatch({ type: 'FETCH_RELATED_ITEMS_SUCCEEDED', payload: items });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        dispatch({ type: 'FETCH_RELATED_ITEMS_FAILED', payload: message });
      }
    },
    [dispatch],
  );

  useEffect(() => {
    if (selectedId === null) return;
    loadRelatedItems(selectedId);
  }, [selectedId, loadRelatedItems]);

  // --- Retry handler for error state -------------------------------------
  const handleRetry = useCallback(() => {
    if (selectedId !== null) {
      loadRelatedItems(selectedId);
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

  // --- Pessimistic finalization toggle ------------------------------------
  const handleFinalizeToggle = useCallback(
    async (itemId: string) => {
      const items = selectRelatedItems(state);
      const item = items.data.find((ri) => ri.id === itemId);
      if (!item) return;

      const newFinalized = !item.isFinalized;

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
          payload: { updated, workRequestId: item.workRequestId },
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        dispatch({
          type: 'UPDATE_RELATED_ITEM_FINALIZATION_FAILED',
          payload: { id: itemId, error: message },
        });
      }
    },
    [dispatch, state],
  );

  return (
    <Box
      sx={{ display: 'flex', height: '100vh', bgcolor: 'background.default' }}
    >
      <WorkRequestsPanel />
      <WorkRequestDetailsPanel
        onRetry={handleRetry}
        onStatusChange={handleStatusChange}
        onFinalizeToggle={handleFinalizeToggle}
      />
    </Box>
  );
};

export default DashboardPage;
