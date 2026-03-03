// ---------------------------------------------------------------------------
// RelatedItemCard
// ---------------------------------------------------------------------------
// Presentational card for a single RelatedItem. Displays finalization state,
// an attention indicator, and interactive controls for transitioning status
// or toggling finalization. The kanban lane communicates lifecycle status,
// so the card intentionally omits a status badge.
//
// All derived values (allowed transitions, attention flag, etc.) arrive via
// props — the component contains zero business logic.
// ---------------------------------------------------------------------------

import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import ReportProblemOutlinedIcon from '@mui/icons-material/ReportProblemOutlined';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardActions from '@mui/material/CardActions';
import CardContent from '@mui/material/CardContent';
import IconButton from '@mui/material/IconButton';
import LinearProgress from '@mui/material/LinearProgress';
import ListItemText from '@mui/material/ListItemText';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { useState } from 'react';

import { statusMeta } from '../../domain/rules';
import type { RelatedItem, RelatedItemStatus } from '../../domain/types';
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
  const hasTransitions = allowedTransitions.length > 0;

  // --- Kebab menu state ---------------------------------------------------
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const menuOpen = Boolean(anchorEl);

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleTransition = (target: RelatedItemStatus) => {
    handleMenuClose();
    onStatusChange(target);
  };

  return (
    <Card variant="outlined" sx={cardSx(isUpdating)} data-testid={tid.card}>
      {/* Progress bar visible only while an update is in-flight */}
      {isUpdating && <LinearProgress data-testid={tid.progressBar} />}

      <CardContent sx={{ pb: 1 }}>
        {/* Title row — title text, indicators, kebab menu trigger */}
        <Stack direction="row" spacing={0.75} alignItems="center">
          <Typography
            variant="subtitle2"
            sx={{ fontWeight: 600, flexGrow: 1 }}
            data-testid={tid.title}
          >
            {item.title}
          </Typography>

          {needsAttention && (
            <Tooltip
              title="Finalize this item to resolve"
              arrow
              placement="top"
            >
              <ReportProblemOutlinedIcon
                fontSize="small"
                color="warning"
                data-testid={tid.attentionIcon}
              />
            </Tooltip>
          )}

          {item.isFinalized && (
            <Tooltip title="Finalized" arrow placement="top">
              <CheckCircleOutlineRoundedIcon
                fontSize="small"
                color="success"
                data-testid={tid.finalizedIcon}
              />
            </Tooltip>
          )}

          {hasTransitions && (
            <Tooltip title="Change status" arrow placement="top">
              <IconButton
                size="small"
                onClick={handleMenuOpen}
                disabled={isUpdating}
                data-testid={tid.kebabButton}
                aria-label="Status actions"
              >
                <MoreVertIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </Stack>

        {/* Kebab menu — status transition options */}
        {menuOpen && (
          <Menu
            anchorEl={anchorEl}
            open
            onClose={handleMenuClose}
            data-testid={tid.kebabMenu}
            slotProps={{
              paper: { sx: { minWidth: 140 } },
            }}
          >
            {allowedTransitions.map((target) => (
              <MenuItem
                key={target}
                onClick={() => handleTransition(target)}
                data-testid={tid.kebabMenuItem(target)}
              >
                <ListItemText>{statusMeta[target].label}</ListItemText>
              </MenuItem>
            ))}
          </Menu>
        )}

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
      </CardContent>

      {/* Finalization control */}
      {hasFinalizeAction && (
        <CardActions sx={{ px: 2, pb: 1.5, pt: 0 }}>
          <Button
            variant="outlined"
            size="small"
            disabled={isUpdating}
            onClick={onFinalizeToggle}
            color={canUnfinalizeItem ? 'error' : 'success'}
            data-testid={tid.finalizeButton}
            sx={{
              ml: 'auto',
              fontSize: '0.75rem',
              fontWeight: 600,
              textTransform: 'none',
            }}
          >
            {canUnfinalizeItem ? 'Unfinalize' : 'Finalize'}
          </Button>
        </CardActions>
      )}
    </Card>
  );
};

export default RelatedItemCard;
