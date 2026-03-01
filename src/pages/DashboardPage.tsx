import InboxOutlinedIcon from '@mui/icons-material/InboxOutlined';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import Typography from '@mui/material/Typography';

const SIDEBAR_WIDTH = 320;

const DashboardPage = () => {
  return (
    <Box
      sx={{ display: 'flex', height: '100vh', bgcolor: 'background.default' }}
    >
      {/* ── Sidebar ── */}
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
          {/* Organization / WorkRequest list will go here */}
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ textAlign: 'center', mt: 4 }}
          >
            No items yet
          </Typography>
        </Box>
      </Box>

      {/* ── Main panel ── */}
      <Box
        component="main"
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          overflowY: 'auto',
          gap: 1.5,
        }}
      >
        <InboxOutlinedIcon sx={{ fontSize: 48, color: 'text.disabled' }} />
        <Typography variant="h6" color="text.secondary" fontWeight={400}>
          Select a work request
        </Typography>
      </Box>
    </Box>
  );
};

export default DashboardPage;
