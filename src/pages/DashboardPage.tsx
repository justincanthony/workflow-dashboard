import Box from '@mui/material/Box';
import { useCallback, useEffect } from 'react';

import { fetchRelatedItems, getWorkRequests } from '../api/mockApi';
import WorkRequestDetailsPanel from '../components/WorkRequestDetailsPanel';
import WorkRequestsPanel from '../components/WorkRequestsPanel';
import { useAppDispatch, useAppState } from '../state/hooks';
import { selectSelectedWorkRequestId } from '../state/selectors';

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

  return (
    <Box
      sx={{ display: 'flex', height: '100vh', bgcolor: 'background.default' }}
    >
      <WorkRequestsPanel />
      <WorkRequestDetailsPanel onRetry={handleRetry} />
    </Box>
  );
};

export default DashboardPage;
