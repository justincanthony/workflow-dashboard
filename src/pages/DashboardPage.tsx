import Box from '@mui/material/Box';

import WorkRequestDetailsPanel from '../components/WorkRequestDetailsPanel';
import WorkRequestsPanel from '../components/WorkRequestsPanel';

const DashboardPage = () => {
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
