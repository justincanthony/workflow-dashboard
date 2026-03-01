// ---------------------------------------------------------------------------
// RelatedItemCard
// ---------------------------------------------------------------------------
// Presentational card for a single RelatedItem. Displays lifecycle status,
// finalization state, an attention indicator, and interactive controls for
// transitioning status or toggling finalization.
//
// All derived values (allowed transitions, attention flag, etc.) arrive via
// props — the component contains zero business logic.
// ---------------------------------------------------------------------------

import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import ReportProblemOutlinedIcon from '@mui/icons-material/ReportProblemOutlined';
import Card from '@mui/material/Card';
import CardActions from '@mui/material/CardActions';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';

import { statusMeta } from '../../domain/rules';
import type { RelatedItem, RelatedItemStatus } from '../../domain/types';
import { statusChipColor } from '../../domain/types';
import { RelatedItemCardTestIds as tid } from './RelatedItemCardTestIds';

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

type RelatedItemCardProps = {
  /** The related item to display. */
  item: RelatedItem;
  /** Pre-computed list of valid next statuses for this item. */
  allowedTransitions: RelatedItemStatus[];
  /** Whether this item can be finalized (status === 'done' && !isFinalized). */
  canFinalize: boolean;
  /** Whether this item can be unfinalized (isFinalized === true). */
  canUnfinalize: boolean;
  /** Whether this item requires attention (status !== 'done'). */
  requiresAttention: boolean;
  /** Whether an async update is in-flight for this item. */
  isUpdating: boolean;
  /** Called when the user requests a status change. */
  onStatusChange: (newStatus: RelatedItemStatus) => void;
  /** Called when the user toggles finalization. */
  onFinalizeToggle: () => void;
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Builds the `sx` object for the outer Card depending on updating state. */
const cardSx = (updating: boolean) =>
  ({
    mb: 1.5,
    pointerEvents: updating ? ('none' as const) : ('auto' as const),
    opacity: updating ? 0.6 : 1,
    transition: 'opacity 200ms ease-in-out',
  }) as const;

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

const RelatedItemCard = ({
  item,
  allowedTransitions,
  canFinalize: canFinalizeItem,
  canUnfinalize: canUnfinalizeItem,
  requiresAttention: needsAttention,
  isUpdating,
  onStatusChange,
  onFinalizeToggle,
}: RelatedItemCardProps) => {
  const hasFinalizeAction = canFinalizeItem || canUnfinalizeItem;

  return (
    <Card variant="outlined" sx={cardSx(isUpdating)} data-testid={tid.card}>
      {/* Progress bar visible only while an update is in-flight */}
      {isUpdating && <LinearProgress data-testid={tid.progressBar} />}

      <CardContent sx={{ pb: 1 }}>
        {/* Title row — title text, optional attention & finalized indicators */}
        <Stack direction="row" spacing={0.75} alignItems="center">
          <Typography
            variant="subtitle2"
            sx={{ fontWeight: 600, flexGrow: 1 }}
            data-testid={tid.title}
          >
            {item.title}
          </Typography>

          {needsAttention && (
            <Tooltip title="Requires attention" arrow>
              <ReportProblemOutlinedIcon
                fontSize="small"
                color="warning"
                data-testid={tid.attentionIcon}
              />
            </Tooltip>
          )}

          {item.isFinalized && (
            <Tooltip title="Finalized" arrow>
              <CheckCircleOutlineRoundedIcon
                fontSize="small"
                color="success"
                data-testid={tid.finalizedIcon}
              />
            </Tooltip>
          )}
        </Stack>

        {/* Optional description */}
        {item.description && (
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mt: 0.5 }}
            data-testid={tid.description}
          >
            {item.description}
          </Typography>
        )}

        {/* Status badge */}
        <Chip
          label={statusMeta[item.status].label}
          size="small"
          data-testid={tid.statusChip}
          sx={{
            mt: 1,
            backgroundColor: statusChipColor[item.status],
            color: '#fff',
            fontWeight: 600,
            fontSize: '0.7rem',
          }}
        />
      </CardContent>

      {/* Transition + finalization controls */}
      {(allowedTransitions.length > 0 || hasFinalizeAction) && (
        <CardActions
          sx={{ px: 2, pb: 1.5, pt: 0, flexWrap: 'wrap', gap: 0.75 }}
        >
          {allowedTransitions.map((target) => (
            <Chip
              key={target}
              label={statusMeta[target].label}
              variant="outlined"
              size="small"
              clickable
              disabled={isUpdating}
              onClick={() => onStatusChange(target)}
              data-testid={tid.transitionChip(target)}
              sx={{ fontSize: '0.75rem' }}
            />
          ))}

          {hasFinalizeAction && (
            <Chip
              label={canUnfinalizeItem ? 'Unfinalize' : 'Finalize'}
              size="small"
              clickable
              disabled={isUpdating}
              onClick={onFinalizeToggle}
              color={canUnfinalizeItem ? 'success' : 'default'}
              variant={canUnfinalizeItem ? 'filled' : 'outlined'}
              data-testid={tid.finalizeChip}
              sx={{ ml: 'auto', fontSize: '0.75rem', fontWeight: 600 }}
            />
          )}
        </CardActions>
      )}
    </Card>
  );
};

export default RelatedItemCard;
