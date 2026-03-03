import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import Typography from '@mui/material/Typography';

import ErrorState from '../ErrorState';
import OrganizationFilter from '../OrganizationFilter';

import { useAppDispatch, useAppSelector, useAppState } from '../../state/hooks';
import type { WorkRequestAttention } from '../../state/selectors';
import {
  selectFilteredWorkRequests,
  selectOrganizations,
  selectSelectedOrganizationId,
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
  { label: string; color: 'warning' | 'success'; tooltip: string }
> = {
  'needs-attention': {
    label: 'Requires Attention',
    color: 'warning',
    tooltip: 'Has done items awaiting finalization',
  },
  resolved: {
    label: 'Resolved',
    color: 'success',
    tooltip: 'A related item has been finalized',
  },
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
  const filteredWorkRequests = useAppSelector(selectFilteredWorkRequests);
  const selectedId = useAppSelector(selectSelectedWorkRequestId);
  const organizations = useAppSelector(selectOrganizations);
  const selectedOrgId = useAppSelector(selectSelectedOrganizationId);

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
          Work Request Dashboard
        </Typography>
      </Box>
      <Divider />

      {/* Organization filter — disabled during org loading or on org error */}
      {!loading && !error && workRequests.length > 0 && (
        <Box sx={{ px: 1.5, pt: 1.5 }}>
          <OrganizationFilter
            organizations={organizations.data}
            selectedId={selectedOrgId}
            onChange={(id) =>
              dispatch({ type: 'ORGANIZATION_SELECTED', payload: id })
            }
            disabled={!!organizations.error}
            loading={organizations.loading}
          />
        </Box>
      )}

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

        {!loading && !error && filteredWorkRequests.length === 0 && (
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
          filteredWorkRequests.map((wr) => {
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
