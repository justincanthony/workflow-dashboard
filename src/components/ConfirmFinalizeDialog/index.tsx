// ---------------------------------------------------------------------------
// ConfirmFinalizeDialog
// ---------------------------------------------------------------------------
// Displays a confirmation dialog when the user attempts to finalize a related
// item while another item in the same work request is already finalized.
//
// This is a UX guardrail only — the domain invariant ("only one finalized
// item per work request") is still enforced in the reducer. The dialog gives
// the user visibility into the side-effect (the existing finalized item will
// be unfinalized) and the opportunity to cancel.
// ---------------------------------------------------------------------------

import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';

import { ConfirmFinalizeDialogTestIds as tid } from './ConfirmFinalizeDialogTestIds';

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

type ConfirmFinalizeDialogProps = {
  /** Whether the dialog is open. */
  open: boolean;
  /** Title of the item that is currently finalized and will be replaced. */
  currentFinalizedTitle: string;
  /** Called when the user confirms the replacement. */
  onConfirm: () => void;
  /** Called when the user cancels. */
  onCancel: () => void;
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

const ConfirmFinalizeDialog = ({
  open,
  currentFinalizedTitle,
  onConfirm,
  onCancel,
}: ConfirmFinalizeDialogProps) => (
  <Dialog
    open={open}
    onClose={onCancel}
    aria-labelledby={tid.title}
    data-testid={tid.dialog}
    maxWidth="xs"
    fullWidth
  >
    <DialogTitle id={tid.title} data-testid={tid.title}>
      Replace finalized item?
    </DialogTitle>
    <DialogContent>
      <DialogContentText data-testid={tid.message}>
        Finalizing this item will unfinalize{' '}
        <strong data-testid={tid.currentItem}>{currentFinalizedTitle}</strong>.
        Only one item per work request can be finalized at a time.
      </DialogContentText>
    </DialogContent>
    <DialogActions>
      <Button
        onClick={onCancel}
        data-testid={tid.cancelButton}
      >
        Cancel
      </Button>
      <Button
        onClick={onConfirm}
        variant="contained"
        color="primary"
        data-testid={tid.confirmButton}
        autoFocus
      >
        Finalize
      </Button>
    </DialogActions>
  </Dialog>
);

export default ConfirmFinalizeDialog;
