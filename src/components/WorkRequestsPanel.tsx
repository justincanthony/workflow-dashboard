import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import Typography from '@mui/material/Typography';

import WorkRequestListItem from './WorkRequestListItem';

const SIDEBAR_WIDTH = 320;

const PLACEHOLDER_ITEMS = [
  {
    id: '1',
    title: 'Homepage Redesign',
    subtitle: 'Acme Corp',
  },
  {
    id: '2',
    title: 'API Integration',
    subtitle: 'Globex Inc',
    chips: [{ label: 'Needs Attention', color: '#ff9800' }],
  },
  {
    id: '3',
    title: 'Mobile App Launch',
    subtitle: 'Initech',
    chips: [{ label: 'Needs Attention', color: '#ff9800' }],
  },
];

const WorkRequestsPanel = () => {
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
        {PLACEHOLDER_ITEMS.map((item) => (
          <WorkRequestListItem
            key={item.id}
            title={item.title}
            subtitle={item.subtitle}
            chips={item.chips}
            selected={item.id === '1'}
            onClick={() => {}}
          />
        ))}
      </Box>
    </Box>
  );
};

export default WorkRequestsPanel;
