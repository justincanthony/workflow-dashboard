import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import ErrorState from './index';
import { ErrorStateTestIds as tid } from './ErrorStateTestIds';

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('ErrorState', () => {
  it('renders the error message', () => {
    render(<ErrorState message="Something broke" />);
    expect(screen.getByTestId(tid.message)).toHaveTextContent(
      'Something broke',
    );
  });

  it('renders the icon', () => {
    render(<ErrorState message="Oops" />);
    expect(screen.getByTestId(tid.icon)).toBeInTheDocument();
  });

  it('shows retry button when onRetry is provided', () => {
    render(<ErrorState message="Oops" onRetry={vi.fn()} />);
    expect(screen.getByTestId(tid.retryButton)).toBeInTheDocument();
  });

  it('hides retry button when onRetry is omitted', () => {
    render(<ErrorState message="Oops" />);
    expect(screen.queryByTestId(tid.retryButton)).not.toBeInTheDocument();
  });

  it('calls onRetry when retry button is clicked', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(<ErrorState message="Oops" onRetry={onRetry} />);

    await user.click(screen.getByTestId(tid.retryButton));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('uses custom test IDs when provided', () => {
    render(
      <ErrorState
        message="Custom"
        onRetry={vi.fn()}
        messageTestId="custom-msg"
        retryTestId="custom-retry"
      />,
    );
    expect(screen.getByTestId('custom-msg')).toBeInTheDocument();
    expect(screen.getByTestId('custom-retry')).toBeInTheDocument();
  });
});
