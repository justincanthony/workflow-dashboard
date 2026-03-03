import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { WorkRequest } from '../../domain/types';
import type { AppState } from '../../state/reducer';
import { initialState } from '../../state/reducer';
import { WorkRequestListItemTestIds as itemTid } from '../WorkRequestListItem/WorkRequestListItemTestIds';
import WorkRequestsPanel from './index';
import { WorkRequestsPanelTestIds as tid } from './WorkRequestsPanelTestIds';

// ---------------------------------------------------------------------------
// Mock hooks — return controlled state without needing a real provider
// ---------------------------------------------------------------------------

const mockState = vi.fn<() => AppState>();
const mockDispatch = vi.fn();

vi.mock('../../state/hooks', () => ({
  useAppSelector: (selector: (s: AppState) => unknown) => selector(mockState()),
  useAppState: () => mockState(),
  useAppDispatch: () => mockDispatch,
}));

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const makeWorkRequest = (
  overrides: Partial<WorkRequest> = {},
): WorkRequest => ({
  id: 'wr-1',
  organizationId: 'org-1',
  organizationName: 'Acme Corp',
  title: 'WR-1 Fix dashboard',
  createdAt: '2025-01-01T00:00:00Z',
  updatedAt: '2025-01-01T00:00:00Z',
  ...overrides,
});

const makeState = (overrides: Partial<AppState> = {}): AppState => ({
  ...initialState,
  ...overrides,
});

const renderPanel = (
  stateOverrides: Partial<AppState> = {},
  props: { onRetry?: () => void } = {},
) => {
  const state = makeState(stateOverrides);
  mockState.mockReturnValue(state);
  mockDispatch.mockClear();

  const result = render(<WorkRequestsPanel {...props} />);
  return { ...result, state };
};

// ---------------------------------------------------------------------------
// Loading
// ---------------------------------------------------------------------------

describe('loading', () => {
  it('shows spinner when work requests are loading', () => {
    renderPanel({
      workRequests: { data: [], loading: true, error: null },
    });
    expect(screen.getByTestId(tid.loading)).toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// Error
// ---------------------------------------------------------------------------

describe('error', () => {
  it('shows error message when fetching fails', () => {
    renderPanel({
      workRequests: { data: [], loading: false, error: 'Network failure' },
    });
    expect(screen.getByTestId(tid.errorMessage)).toHaveTextContent(
      'Network failure',
    );
  });

  it('shows retry button when onRetry is provided', () => {
    renderPanel(
      { workRequests: { data: [], loading: false, error: 'fail' } },
      { onRetry: vi.fn() },
    );
    expect(screen.getByTestId(tid.retryButton)).toBeInTheDocument();
  });

  it('hides retry button when onRetry is omitted', () => {
    renderPanel({
      workRequests: { data: [], loading: false, error: 'fail' },
    });
    expect(screen.queryByTestId(tid.retryButton)).not.toBeInTheDocument();
  });

  it('calls onRetry when retry button is clicked', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    renderPanel(
      { workRequests: { data: [], loading: false, error: 'fail' } },
      { onRetry },
    );

    await user.click(screen.getByTestId(tid.retryButton));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

// ---------------------------------------------------------------------------
// Empty
// ---------------------------------------------------------------------------

describe('empty', () => {
  it('shows "No items yet" when data is empty and not loading/error', () => {
    renderPanel({
      workRequests: { data: [], loading: false, error: null },
    });
    expect(screen.getByTestId(tid.emptyMessage)).toHaveTextContent(
      'No items yet',
    );
  });
});

// ---------------------------------------------------------------------------
// Items
// ---------------------------------------------------------------------------

describe('items', () => {
  const twoWRs: WorkRequest[] = [
    makeWorkRequest({ id: 'wr-1', title: 'First WR' }),
    makeWorkRequest({ id: 'wr-2', title: 'Second WR' }),
  ];

  it('renders a WorkRequestListItem per work request', () => {
    renderPanel({
      workRequests: { data: twoWRs, loading: false, error: null },
    });

    const items = screen.getAllByTestId(itemTid.root);
    expect(items).toHaveLength(2);
  });

  it('renders correct titles for each item', () => {
    renderPanel({
      workRequests: { data: twoWRs, loading: false, error: null },
    });

    const titles = screen.getAllByTestId(itemTid.title);
    expect(titles[0]).toHaveTextContent('First WR');
    expect(titles[1]).toHaveTextContent('Second WR');
  });

  it('renders organization name as subtitle', () => {
    renderPanel({
      workRequests: {
        data: [makeWorkRequest({ organizationName: 'Globex Inc' })],
        loading: false,
        error: null,
      },
    });

    expect(screen.getByTestId(itemTid.subtitle)).toHaveTextContent(
      'Globex Inc',
    );
  });

  it('dispatches WORK_REQUEST_SELECTED on click', async () => {
    const user = userEvent.setup();
    renderPanel({
      workRequests: {
        data: [makeWorkRequest({ id: 'wr-42' })],
        loading: false,
        error: null,
      },
    });

    await user.click(screen.getByTestId(itemTid.root));

    expect(mockDispatch).toHaveBeenCalledTimes(1);
    expect(mockDispatch).toHaveBeenCalledWith({
      type: 'WORK_REQUEST_SELECTED',
      payload: 'wr-42',
    });
  });
});

// ---------------------------------------------------------------------------
// Selected state
// ---------------------------------------------------------------------------

describe('selected state', () => {
  it('applies bold font weight to selected work request', () => {
    renderPanel({
      workRequests: {
        data: [
          makeWorkRequest({ id: 'wr-1', title: 'Selected WR' }),
          makeWorkRequest({ id: 'wr-2', title: 'Other WR' }),
        ],
        loading: false,
        error: null,
      },
      selectedWorkRequestId: 'wr-1',
    });

    const titles = screen.getAllByTestId(itemTid.title);
    expect(titles[0]).toHaveStyle({ fontWeight: '700' });
    expect(titles[1]).toHaveStyle({ fontWeight: '500' });
  });
});
