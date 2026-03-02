import InboxOutlinedIcon from '@mui/icons-material/InboxOutlined';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';

import type { RelatedItemStatus } from '../../domain/types';
import { RELATED_ITEM_STATUSES } from '../../domain/types';
import { useAppState } from '../../state/hooks';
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
}: Props) => {
  const state = useAppState();
  const selectedId = selectSelectedWorkRequestId(state);
  const { loading, error } = selectRelatedItems(state);
  const groupedItems = selectRelatedItemsGroupedByStatus(state);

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
      <Box sx={{ px: 2.5, pt: 2.5, pb: 1.5 }}>
        <Typography
          data-testid={tid.header}
          variant="subtitle1"
          fontWeight={700}
          letterSpacing={0.3}
        >
          Related Items
        </Typography>
      </Box>

      {/* Kanban board */}
      <Box
        data-testid={tid.kanbanBoard}
        sx={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
          gap: 1.5,
          overflow: 'auto',
          px: 2,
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
