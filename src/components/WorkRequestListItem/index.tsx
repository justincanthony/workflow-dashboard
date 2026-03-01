import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';

import { WorkRequestListItemTestIds as tid } from './WorkRequestListItemTestIds';

type WorkRequestListItemProps = {
  title: string;
  subtitle?: string;
  selected: boolean;
  chips?: { label: string; color?: string }[];
  onClick: () => void;
};

const WorkRequestListItem = ({
  title,
  subtitle,
  selected,
  chips,
  onClick,
}: WorkRequestListItemProps) => {
  return (
    <ButtonBase
      onClick={onClick}
      data-testid={tid.root}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        width: '100%',
        textAlign: 'left',
        px: 2,
        py: 1.5,
        minHeight: 72,
        borderRadius: 1.5,
        bgcolor: selected ? 'action.selected' : 'transparent',
        '&:hover': {
          bgcolor: selected ? 'action.selected' : 'action.hover',
        },
      }}
    >
      <Typography
        variant="body2"
        fontWeight={selected ? 700 : 500}
        data-testid={tid.title}
        sx={{
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          width: '100%',
        }}
      >
        {title}
      </Typography>

      {subtitle && (
        <Typography
          variant="caption"
          color="text.secondary"
          data-testid={tid.subtitle}
          sx={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            width: '100%',
            mt: 0.25,
          }}
        >
          {subtitle}
        </Typography>
      )}

      {chips && chips.length > 0 ? (
        <Box
          data-testid={tid.chipsContainer}
          sx={{
            display: 'flex',
            gap: 0.5,
            mt: 0.75,
            flexWrap: 'wrap',
            minHeight: 24,
          }}
        >
          {chips.map((chip) => (
            <Chip
              key={chip.label}
              label={chip.label}
              size="small"
              data-testid={tid.chip(chip.label)}
              sx={
                chip.color
                  ? {
                      bgcolor: `${chip.color}18`,
                      color: chip.color,
                      fontWeight: 600,
                    }
                  : undefined
              }
            />
          ))}
        </Box>
      ) : (
        <Box sx={{ minHeight: 24, mt: 0.75 }} />
      )}
    </ButtonBase>
  );
};

export default WorkRequestListItem;
