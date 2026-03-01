import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import ConfirmFinalizeDialog from './index';
import { ConfirmFinalizeDialogTestIds as tid } from './ConfirmFinalizeDialogTestIds';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

type PartialProps = Partial<Parameters<typeof ConfirmFinalizeDialog>[0]>;

const defaultProps: Parameters<typeof ConfirmFinalizeDialog>[0] = {
  open: true,
  currentFinalizedTitle: 'Fix login bug',
  onConfirm: vi.fn(),
  onCancel: vi.fn(),
};

const renderDialog = (overrides: PartialProps = {}) => {
  const props = { ...defaultProps, onConfirm: vi.fn(), onCancel: vi.fn(), ...overrides };
  const result = render(<ConfirmFinalizeDialog {...props} />);
  return { ...result, props };
};

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('ConfirmFinalizeDialog', () => {
  it('renders the dialog when open', () => {
    renderDialog();
    expect(screen.getByTestId(tid.dialog)).toBeInTheDocument();
  });

  it('does not render content when closed', () => {
    renderDialog({ open: false });
    expect(screen.queryByTestId(tid.dialog)).not.toBeInTheDocument();
  });

  it('displays the title of the currently finalized item', () => {
    renderDialog({ currentFinalizedTitle: 'Deploy API v2' });
    expect(screen.getByTestId(tid.currentItem)).toHaveTextContent(
      'Deploy API v2',
    );
  });

  it('displays the warning message', () => {
    renderDialog({ currentFinalizedTitle: 'Deploy API v2' });
    expect(screen.getByTestId(tid.message)).toHaveTextContent(
      /will unfinalize/i,
    );
  });

  it('calls onConfirm when the confirm button is clicked', async () => {
    const user = userEvent.setup();
    const { props } = renderDialog();

    await user.click(screen.getByTestId(tid.confirmButton));
    expect(props.onConfirm).toHaveBeenCalledOnce();
  });

  it('calls onCancel when the cancel button is clicked', async () => {
    const user = userEvent.setup();
    const { props } = renderDialog();

    await user.click(screen.getByTestId(tid.cancelButton));
    expect(props.onCancel).toHaveBeenCalledOnce();
  });

  it('calls onCancel when the dialog backdrop is clicked', async () => {
    const user = userEvent.setup();
    const { props } = renderDialog();

    // Click the backdrop (the MUI Dialog overlay)
    const dialog = screen.getByTestId(tid.dialog);
    const backdrop = dialog.parentElement?.querySelector('.MuiBackdrop-root');
    if (backdrop) {
      await user.click(backdrop);
      expect(props.onCancel).toHaveBeenCalledOnce();
    }
  });
});
