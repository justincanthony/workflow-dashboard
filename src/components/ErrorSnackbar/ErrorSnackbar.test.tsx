import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';

import ErrorSnackbar from '.';
import { ErrorSnackbarTestIds as tid } from './ErrorSnackbarTestIds';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const defaultProps = {
  error: 'Something broke' as string | null,
  onDismiss: vi.fn(),
};

const renderSnackbar = (overrides: Partial<typeof defaultProps> = {}) => {
  const props = { ...defaultProps, onDismiss: vi.fn(), ...overrides };
  const result = render(<ErrorSnackbar {...props} />);
  return { ...result, props };
};

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('ErrorSnackbar', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders the alert with the error message when error is non-null', () => {
    renderSnackbar({ error: 'Network failure' });

    const alert = screen.getByTestId(tid.alert);
    expect(alert).toBeInTheDocument();
    expect(alert).toHaveTextContent('Network failure');
  });

  it('does not render the alert when error is null', () => {
    renderSnackbar({ error: null });

    expect(screen.queryByTestId(tid.alert)).not.toBeInTheDocument();
  });

  it('calls onDismiss when the alert close button is clicked', async () => {
    const { props } = renderSnackbar({ error: 'Oops' });
    const user = userEvent.setup();

    // MUI Alert renders a close button inside the alert
    const closeButton = screen.getByTestId(tid.alert).querySelector('button');
    expect(closeButton).not.toBeNull();

    await user.click(closeButton!);
    expect(props.onDismiss).toHaveBeenCalledTimes(1);
  });
});
