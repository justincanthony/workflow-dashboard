import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import Typography from '@mui/material/Typography';

import { useAppDispatch, useAppState } from '../state/hooks';
import {
  selectOrganizations,
  selectSelectedWorkRequestId,
  selectWorkRequests,
} from '../state/selectors';
import WorkRequestListItem from './WorkRequestListItem';

const SIDEBAR_WIDTH = 320;

const WorkRequestsPanel = () => {
  const state = useAppState();
  const dispatch = useAppDispatch();

  const { data: workRequests, loading, error } = selectWorkRequests(state);
  const { data: organizations } = selectOrganizations(state);
  const selectedId = selectSelectedWorkRequestId(state);

  const orgNameById = new Map(organizations.map((o) => [o.id, o.name]));

  return (
    <Box
      component="aside"
      sx={{
        width: SIDEBAR_WIDTH,
        minWidth: SIDEBAR_WIDTH,
        bgcolor: 'background.paper',
        borderRight: 1,
        borderColor: 'divider',
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <Box sx={{ px: 2.5, pt: 2.5, pb: 1.5 }}>
        <Typography variant="subtitle1" fontWeight={700} letterSpacing={0.3}>
          Work Requests
        </Typography>
      </Box>
      <Divider />

      <Box sx={{ flex: 1, px: 1.5, py: 1.5 }}>
        {loading && (
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
            <CircularProgress size={24} />
          </Box>
        )}

        {error && (
          <Typography
            variant="body2"
            color="error"
            sx={{ textAlign: 'center', mt: 4 }}
          >
            {error}
          </Typography>
        )}

        {!loading && !error && workRequests.length === 0 && (
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ textAlign: 'center', mt: 4 }}
          >
            No items yet
          </Typography>
        )}

        {!loading &&
          workRequests.map((wr) => (
            <WorkRequestListItem
              key={wr.id}
              title={wr.title}
              subtitle={orgNameById.get(wr.organizationId)}
              selected={wr.id === selectedId}
              onClick={() =>
                dispatch({ type: 'WORK_REQUEST_SELECTED', payload: wr.id })
              }
            />
          ))}
      </Box>
    </Box>
  );
};

export default WorkRequestsPanel;
