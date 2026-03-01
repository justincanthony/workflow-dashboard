import Box from '@mui/material/Box';
import { useEffect } from 'react';

import { fetchOrganizations, fetchWorkRequests } from '../api/mockApi';
import WorkRequestDetailsPanel from '../components/WorkRequestDetailsPanel';
import WorkRequestsPanel from '../components/WorkRequestsPanel';
import { useAppDispatch } from '../state/hooks';

const DashboardPage = () => {
  const dispatch = useAppDispatch();

  useEffect(() => {
    const load = async () => {
      try {
        dispatch({ type: 'FETCH_ORGANIZATIONS_REQUESTED' });
        const orgs = await fetchOrganizations();
        dispatch({ type: 'FETCH_ORGANIZATIONS_SUCCEEDED', payload: orgs });

        try {
          dispatch({ type: 'FETCH_WORK_REQUESTS_REQUESTED' });
          const allWrs = (
            await Promise.all(orgs.map((org) => fetchWorkRequests(org.id)))
          ).flat();
          dispatch({ type: 'FETCH_WORK_REQUESTS_SUCCEEDED', payload: allWrs });
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Unknown error';
          dispatch({ type: 'FETCH_WORK_REQUESTS_FAILED', payload: message });
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        dispatch({ type: 'FETCH_ORGANIZATIONS_FAILED', payload: message });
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
