// ---------------------------------------------------------------------------
// KanbanColumn
// ---------------------------------------------------------------------------
// A single column in the kanban board, representing one RelatedItemStatus.
// Displays a header with the status label and item count, a colored accent
// bar, and a vertically scrollable list of RelatedItemCard components.
//
// Smart adapter that bridges state selectors (attention, allowed transitions,
// updating flags) to presentational RelatedItemCard props. Items and callbacks
// are passed from the parent; per-item derived state is resolved here via
// useAppSelector + selectors.
// ---------------------------------------------------------------------------

import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { alpha } from '@mui/material/styles';

import { canFinalize, canUnfinalize, statusMeta } from '../../domain/rules';
import type { RelatedItem, RelatedItemStatus } from '../../domain/types';
import { statusChipColor } from '../../domain/types';
import { useAppSelector } from '../../state/hooks';
import {
  selectAllowedTransitions,
  selectItemAttentionMap,
  selectUpdatingRelatedItemIds,
} from '../../state/selectors';
import RelatedItemCard from '../RelatedItemCard';
import { KanbanColumnTestIds as tid } from './KanbanColumnTestIds';

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

type KanbanColumnProps = {
  /** The status this column represents. */
  status: RelatedItemStatus;
  /** Items belonging to this column (pre-filtered by status). */
  items: RelatedItem[];
  /** Called when the user requests a status change on an item. */
  onStatusChange: (itemId: string, newStatus: RelatedItemStatus) => void;
  /** Called when the user toggles finalization on an item. */
  onFinalizeToggle: (
    itemId: string,
    isFinalized: boolean,
    workRequestId: string,
  ) => void;
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

const KanbanColumn = ({
  status,
  items,
  onStatusChange,
  onFinalizeToggle,
}: KanbanColumnProps) => {
  const attentionMap = useAppSelector(selectItemAttentionMap);
  const updatingIds = useAppSelector(selectUpdatingRelatedItemIds);
  const meta = statusMeta[status];
  const accentColor = statusChipColor[status];

  return (
    <Card
      variant="outlined"
      role="region"
      aria-label={meta.label}
      data-testid={tid.column(status)}
      sx={{
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        borderTop: `3px solid ${accentColor}`,
        bgcolor: (theme) =>
          alpha(
            theme.palette.background.paper,
            theme.palette.mode === 'dark' ? 0.08 : 1,
          ),
        borderRadius: 2,
      }}
    >
      {/* Column header */}
      <Stack
        direction="row"
        spacing={1}
        sx={{ px: 2, pt: 1.5, pb: 1, alignItems: 'center' }}
      >
        <Typography
          variant="subtitle2"
          fontWeight={700}
          data-testid={tid.header(status)}
        >
          {meta.label}
        </Typography>
        <Chip
          label={items.length}
          size="small"
          data-testid={tid.count(status)}
          sx={{
            height: 20,
            minWidth: 20,
            fontSize: '0.7rem',
            fontWeight: 700,
            bgcolor: accentColor,
            color: '#fff',
          }}
        />
      </Stack>

      <Divider />

      {/* Scrollable card area */}
      <CardContent
        sx={{
          flex: 1,
          overflowY: 'auto',
          px: 1.5,
          pt: 1.5,
          '&:last-child': { pb: 1.5 },
        }}
      >
        {items.length === 0 ? (
          <Typography
            variant="body2"
            color="text.disabled"
            sx={{ textAlign: 'center', py: 3 }}
            data-testid={tid.empty(status)}
          >
            No items
          </Typography>
        ) : (
          <Stack spacing={0} data-testid={tid.cardList(status)}>
            {items.map((item) => (
              <RelatedItemCard
                key={item.id}
                item={item}
                allowedTransitions={selectAllowedTransitions(item)}
                canFinalize={canFinalize(item)}
                canUnfinalize={canUnfinalize(item)}
                requiresAttention={!!attentionMap[item.id]}
                isUpdating={!!updatingIds[item.id]}
                onStatusChange={(newStatus) =>
                  onStatusChange(item.id, newStatus)
                }
                onFinalizeToggle={() =>
                  onFinalizeToggle(
                    item.id,
                    item.isFinalized,
                    item.workRequestId,
                  )
                }
              />
            ))}
          </Stack>
        )}
      </CardContent>
    </Card>
  );
};

export default KanbanColumn;
