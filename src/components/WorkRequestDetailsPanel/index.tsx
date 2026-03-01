import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import InboxOutlinedIcon from '@mui/icons-material/InboxOutlined';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import Typography from '@mui/material/Typography';

import { canFinalize, canUnfinalize } from '../../domain/rules';
import type { RelatedItemStatus } from '../../domain/types';
import { useAppState } from '../../state/hooks';
import {
  selectAllowedTransitions,
  selectIsUpdating,
  selectItemRequiresAttention,
  selectRelatedItems,
  selectSelectedWorkRequestId,
} from '../../state/selectors';
import RelatedItemCard from '../RelatedItemCard';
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
    <Typography data-testid={tid.errorMessage} variant="body1" color="error">
      {message}
    </Typography>
    <Button
      data-testid={tid.retryButton}
      variant="outlined"
      color="error"
      onClick={onRetry}
    >
      Retry
    </Button>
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
          <Typography
            data-testid={tid.emptyItems}
            variant="body2"
            color="text.secondary"
          >
            No related items
          </Typography>
        </Box>
      );
    }

    return (
      <Box data-testid={tid.itemList} sx={{ px: 2, py: 1 }}>
        {relatedItems.map((item) => (
          <RelatedItemCard
            key={item.id}
            item={item}
            allowedTransitions={selectAllowedTransitions(item)}
            canFinalize={canFinalize(item)}
            canUnfinalize={canUnfinalize(item)}
            requiresAttention={selectItemRequiresAttention(state, item)}
            isUpdating={selectIsUpdating(state, item.id)}
            onStatusChange={(newStatus) => onStatusChange(item.id, newStatus)}
            onFinalizeToggle={() =>
              onFinalizeToggle(item.id, item.isFinalized, item.workRequestId)
            }
          />
        ))}
      </Box>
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
              data-testid={tid.header}
              variant="subtitle1"
              fontWeight={700}
              letterSpacing={0.3}
            >
              Related Items
            </Typography>
          </Box>
          <Divider data-testid={tid.divider} />
        </>
      )}
      {renderContent()}
    </Box>
  );
};

export default WorkRequestDetailsPanel;
