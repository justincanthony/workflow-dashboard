// ---------------------------------------------------------------------------
// ErrorSnackbar
// ---------------------------------------------------------------------------
// Thin wrapper around MUI Snackbar + Alert for displaying transient
// update errors. Renders only when `error` is non-null.
// See ADR 009 for the transient-error contract.
// ---------------------------------------------------------------------------

import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';

import { ErrorSnackbarTestIds as tid } from './ErrorSnackbarTestIds';

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

type ErrorSnackbarProps = {
  /** The error message to display, or `null` to hide the snackbar. */
  error: string | null;
  /** Called when the user dismisses the snackbar (close button or click-away). */
  onDismiss: () => void;
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

const ErrorSnackbar = ({ error, onDismiss }: ErrorSnackbarProps) => (
  <Snackbar
    open={error !== null}
    onClose={onDismiss}
    anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
  >
    <Alert
      severity="error"
      variant="filled"
      onClose={onDismiss}
      data-testid={tid.alert}
    >
      {error} — please try again.
    </Alert>
  </Snackbar>
);

export default ErrorSnackbar;
