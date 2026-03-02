import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';

import ErrorBoundary from '.';
import { ErrorStateTestIds } from '../ErrorState/ErrorStateTestIds';
import { ErrorBoundaryTestIds as tid } from './ErrorBoundaryTestIds';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** A component that unconditionally throws during render. */
const ThrowingChild = ({ shouldThrow = true }: { shouldThrow?: boolean }) => {
  if (shouldThrow) {
    throw new Error('Boom');
  }
  return <div data-testid="child">OK</div>;
};

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('ErrorBoundary', () => {
  // React logs noisy console.error output for error boundaries — suppress it.
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders children normally when no error occurs', () => {
    render(
      <ErrorBoundary>
        <ThrowingChild shouldThrow={false} />
      </ErrorBoundary>,
    );

    expect(screen.getByTestId('child')).toBeInTheDocument();
    expect(screen.queryByTestId(tid.wrapper)).not.toBeInTheDocument();
  });

  it('shows ErrorState when a child throws during render', () => {
    render(
      <ErrorBoundary>
        <ThrowingChild />
      </ErrorBoundary>,
    );

    expect(screen.getByTestId(tid.wrapper)).toBeInTheDocument();
    expect(screen.getByTestId(ErrorStateTestIds.message)).toHaveTextContent(
      'Something went wrong',
    );
    expect(screen.queryByTestId('child')).not.toBeInTheDocument();
  });

  it('resets and re-renders children when retry is clicked', async () => {
    // We need to control whether the child throws so it succeeds after reset.
    let shouldThrow = true;

    const ControlledChild = () => {
      if (shouldThrow) {
        throw new Error('Boom');
      }
      return <div data-testid="child">Recovered</div>;
    };

    render(
      <ErrorBoundary>
        <ControlledChild />
      </ErrorBoundary>,
    );

    // Error state is shown
    expect(screen.getByTestId(tid.wrapper)).toBeInTheDocument();

    // Stop throwing before clicking retry
    shouldThrow = false;

    const user = userEvent.setup();
    await user.click(screen.getByTestId(ErrorStateTestIds.retryButton));

    // Children re-render successfully
    expect(screen.getByTestId('child')).toHaveTextContent('Recovered');
    expect(screen.queryByTestId(tid.wrapper)).not.toBeInTheDocument();
  });
});
