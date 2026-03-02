// ---------------------------------------------------------------------------
// ErrorState — Reusable centered error display with optional retry.
// ---------------------------------------------------------------------------
// Both WorkRequestDetailsPanel and WorkRequestsPanel use this component.
// Each consumer passes its own test-ID overrides so existing tests remain
// stable without changes.
// ---------------------------------------------------------------------------

import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';

import { ErrorStateTestIds as tid } from './ErrorStateTestIds';

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

type ErrorStateProps = {
  /** The error message to display. */
  message: string;
  /** Called when the user clicks Retry. Omit to hide the button. */
  onRetry?: () => void;
  /** data-testid override for the error message (for backward compat). */
  messageTestId?: string;
  /** data-testid override for the retry button (for backward compat). */
  retryTestId?: string;
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

const ErrorState = ({
  message,
  onRetry,
  messageTestId = tid.message,
  retryTestId = tid.retryButton,
}: ErrorStateProps) => (
  <Box
    role="alert"
    data-testid={tid.root}
    sx={{
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 2,
    }}
  >
    <ErrorOutlineIcon
      data-testid={tid.icon}
      sx={{ fontSize: 48, color: 'error.main' }}
    />
    <Typography data-testid={messageTestId} variant="body1" color="error">
      {message}
    </Typography>
    {onRetry && (
      <Button
        data-testid={retryTestId}
        variant="outlined"
        color="error"
        onClick={onRetry}
      >
        Retry
      </Button>
    )}
  </Box>
);

export default ErrorState;
