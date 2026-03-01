import Box from '@mui/material/Box';
import { useEffect } from 'react';

import { getWorkRequests } from '../api/mockApi';
import WorkRequestDetailsPanel from '../components/WorkRequestDetailsPanel';
import WorkRequestsPanel from '../components/WorkRequestsPanel';
import { useAppDispatch } from '../state/hooks';

const DashboardPage = () => {
  const dispatch = useAppDispatch();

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

  return (
    <Box
      sx={{ display: 'flex', height: '100vh', bgcolor: 'background.default' }}
    >
      <WorkRequestsPanel />
      <WorkRequestDetailsPanel />
    </Box>
  );
};

export default DashboardPage;
