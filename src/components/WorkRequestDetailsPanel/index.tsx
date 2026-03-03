import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import InboxOutlinedIcon from '@mui/icons-material/InboxOutlined';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';

import type { RelatedItemStatus } from '../../domain/types';
import { RELATED_ITEM_STATUSES } from '../../domain/types';
import { useAppSelector } from '../../state/hooks';
import {
  selectRelatedItems,
  selectRelatedItemsGroupedByStatus,
  selectSelectedWorkRequestId,
} from '../../state/selectors';
import ErrorState from '../ErrorState';
import KanbanColumn from '../KanbanColumn';
import { WorkRequestDetailsPanelTestIds as tid } from './WorkRequestDetailsPanelTestIds';

type Props = {
  onRetry: () => void;
  onStatusChange: (itemId: string, newStatus: RelatedItemStatus) => void;
  onFinalizeToggle: (
    itemId: string,
    isFinalized: boolean,
    workRequestId: string,
  ) => void;
  /** When provided, renders a back arrow in the header (mobile layout). */
  onBack?: () => void;
};

// --- Sub-components (internal) --------------------------------------------

const EmptyState = () => (
  <Box
    data-testid={tid.emptyState}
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
    data-testid={tid.loading}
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

// --- Main component -------------------------------------------------------

const WorkRequestDetailsPanel = ({
  onRetry,
  onStatusChange,
  onFinalizeToggle,
  onBack,
}: Props) => {
  const selectedId = useAppSelector(selectSelectedWorkRequestId);
  const { loading, error } = useAppSelector(selectRelatedItems);
  const groupedItems = useAppSelector(selectRelatedItemsGroupedByStatus);

  // Non-ready states: no selection, loading, or error
  if (selectedId === null) return <EmptyState />;
  if (loading) return <LoadingState />;
  if (error)
    return (
      <ErrorState
        message={error}
        onRetry={onRetry}
        messageTestId={tid.errorMessage}
        retryTestId={tid.retryButton}
      />
    );

  return (
    <Box
      component="main"
      aria-label="Work request details"
      sx={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {/* Panel header */}
      <Stack
        direction="row"
        spacing={1}
        sx={{ px: 2.5, pt: 2.5, pb: 1.5, alignItems: 'center' }}
      >
        {onBack && (
          <Tooltip title="Back to list" arrow placement="right">
            <IconButton
              size="small"
              onClick={onBack}
              aria-label="Back to work requests"
              data-testid={tid.backButton}
            >
              <ArrowBackIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        )}
        <Typography
          data-testid={tid.header}
          variant="subtitle1"
          fontWeight={700}
          letterSpacing={0.3}
        >
          Related Items
        </Typography>
      </Stack>

      {/* Kanban board */}
      <Box
        data-testid={tid.kanbanBoard}
        sx={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            sm: 'repeat(auto-fit, minmax(220px, 1fr))',
          },
          gap: 1.5,
          overflow: 'auto',
          px: { xs: 1.5, sm: 2 },
          pb: 2,
        }}
      >
        {RELATED_ITEM_STATUSES.map((status) => (
          <KanbanColumn
            key={status}
            status={status}
            items={groupedItems[status]}
            onStatusChange={onStatusChange}
            onFinalizeToggle={onFinalizeToggle}
          />
        ))}
      </Box>
    </Box>
  );
};

export default WorkRequestDetailsPanel;
