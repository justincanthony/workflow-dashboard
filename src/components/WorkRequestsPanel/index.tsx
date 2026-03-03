import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import Typography from '@mui/material/Typography';

import ErrorState from '../ErrorState';

import { useAppDispatch, useAppSelector, useAppState } from '../../state/hooks';
import type { WorkRequestAttention } from '../../state/selectors';
import {
  selectSelectedWorkRequestId,
  selectWorkRequestRequiresAttention,
  selectWorkRequests,
} from '../../state/selectors';
import WorkRequestListItem from '../WorkRequestListItem';
import { WorkRequestsPanelTestIds as tid } from './WorkRequestsPanelTestIds';

const SIDEBAR_WIDTH = 320;

/** Chip configuration keyed by attention state. */
const attentionChipConfig: Record<
  Exclude<WorkRequestAttention, 'none' | null>,
  { label: string; color: string }
> = {
  'needs-attention': { label: 'Needs Attention', color: '#ed6c02' },
  resolved: { label: 'Resolved', color: '#2e7d32' },
};

type Props = {
  onRetry?: () => void;
};

const WorkRequestsPanel = ({ onRetry }: Props) => {
  const dispatch = useAppDispatch();

  const {
    data: workRequests,
    loading,
    error,
  } = useAppSelector(selectWorkRequests);
  const selectedId = useAppSelector(selectSelectedWorkRequestId);

  // Full state still needed for parametric selectWorkRequestRequiresAttention
  // called per-WR in the list. useAppState re-renders on every dispatch (same
  // as before), but the selectors above avoid re-renders for their slices.
  const state = useAppState();

  return (
    <Box
      component="nav"
      aria-label="Work requests"
      data-testid={tid.root}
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
        <Typography
          data-testid={tid.header}
          variant="subtitle1"
          fontWeight={700}
          letterSpacing={0.3}
        >
          Work Requests
        </Typography>
      </Box>
      <Divider />

      <Box sx={{ flex: 1, px: 1.5, py: 1.5 }}>
        {loading && (
          <Box
            data-testid={tid.loading}
            sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}
          >
            <CircularProgress size={24} />
          </Box>
        )}

        {error && (
          <ErrorState
            message={error}
            onRetry={onRetry}
            messageTestId={tid.errorMessage}
            retryTestId={tid.retryButton}
          />
        )}

        {!loading && !error && workRequests.length === 0 && (
          <Typography
            data-testid={tid.emptyMessage}
            variant="body2"
            color="text.secondary"
            sx={{ textAlign: 'center', mt: 4 }}
          >
            No items yet
          </Typography>
        )}

        {!loading &&
          !error &&
          workRequests.map((wr) => {
            const attention = selectWorkRequestRequiresAttention(state, wr.id);
            const chipDef =
              attention === 'needs-attention' || attention === 'resolved'
                ? attentionChipConfig[attention]
                : undefined;

            return (
              <WorkRequestListItem
                key={wr.id}
                title={wr.title}
                subtitle={wr.organizationName}
                selected={wr.id === selectedId}
                chips={chipDef ? [chipDef] : undefined}
                onClick={() =>
                  dispatch({
                    type: 'WORK_REQUEST_SELECTED',
                    payload: wr.id,
                  })
                }
              />
            );
          })}
      </Box>
    </Box>
  );
};

export default WorkRequestsPanel;
