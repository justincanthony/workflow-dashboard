import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import InboxOutlinedIcon from '@mui/icons-material/InboxOutlined';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import Typography from '@mui/material/Typography';

import { statusMeta } from '../domain/rules';
import type { RelatedItem } from '../domain/types';
import { statusChipColor } from '../domain/types';
import { useAppState } from '../state/hooks';
import {
  selectRelatedItems,
  selectSelectedWorkRequestId,
} from '../state/selectors';

type Props = {
  onRetry: () => void;
};

// --- Sub-components (internal) --------------------------------------------

const EmptyState = () => (
  <Box
    sx={{
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 1.5,
    }}
  >
    <InboxOutlinedIcon sx={{ fontSize: 48, color: 'text.disabled' }} />
    <Typography variant="h6" color="text.secondary" fontWeight={400}>
      Select a work request
    </Typography>
  </Box>
);

const LoadingState = () => (
  <Box
    sx={{
      flex: 1,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    }}
  >
    <CircularProgress size={32} />
  </Box>
);

const ErrorState = ({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) => (
  <Box
    sx={{
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 2,
    }}
  >
    <ErrorOutlineIcon sx={{ fontSize: 48, color: 'error.main' }} />
    <Typography variant="body1" color="error">
      {message}
    </Typography>
    <Button variant="outlined" color="error" onClick={onRetry}>
      Retry
    </Button>
  </Box>
);

const RelatedItemRow = ({ item }: { item: RelatedItem }) => (
  <ListItem
    sx={{ px: 2, py: 1 }}
    secondaryAction={
      item.isFinalized ? (
        <CheckCircleIcon
          fontSize="small"
          sx={{ color: 'success.main' }}
          titleAccess="Finalized"
        />
      ) : undefined
    }
  >
    <ListItemText
      primary={item.title}
      secondary={
        <Chip
          label={statusMeta[item.status].label}
          size="small"
          sx={{
            mt: 0.5,
            bgcolor: statusChipColor[item.status],
            color: '#fff',
            fontWeight: 600,
            fontSize: '0.7rem',
          }}
        />
      }
    />
  </ListItem>
);

// --- Main component -------------------------------------------------------

const WorkRequestDetailsPanel = ({ onRetry }: Props) => {
  const state = useAppState();
  const selectedId = selectSelectedWorkRequestId(state);
  const { data: relatedItems, loading, error } = selectRelatedItems(state);

  // Determine content based on state
  const renderContent = () => {
    if (selectedId === null) return <EmptyState />;
    if (loading) return <LoadingState />;
    if (error) return <ErrorState message={error} onRetry={onRetry} />;

    if (relatedItems.length === 0) {
      return (
        <Box
          sx={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Typography variant="body2" color="text.secondary">
            No related items
          </Typography>
        </Box>
      );
    }

    return (
      <List disablePadding>
        {relatedItems.map((item) => (
          <RelatedItemRow key={item.id} item={item} />
        ))}
      </List>
    );
  };

  return (
    <Box
      component="main"
      sx={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        overflowY: 'auto',
      }}
    >
      {selectedId !== null && !loading && !error && relatedItems.length > 0 && (
        <>
          <Box sx={{ px: 2.5, pt: 2.5, pb: 1.5 }}>
            <Typography
              variant="subtitle1"
              fontWeight={700}
              letterSpacing={0.3}
            >
              Related Items
            </Typography>
          </Box>
          <Divider />
        </>
      )}
      {renderContent()}
    </Box>
  );
};

export default WorkRequestDetailsPanel;
