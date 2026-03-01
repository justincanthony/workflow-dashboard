import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { RelatedItem } from '../../domain/types';
import type { AppState } from '../../state/reducer';
import { initialState } from '../../state/reducer';
import { RelatedItemCardTestIds as cardTid } from '../RelatedItemCard/RelatedItemCardTestIds';
import WorkRequestDetailsPanel from './index';
import { WorkRequestDetailsPanelTestIds as tid } from './WorkRequestDetailsPanelTestIds';

// ---------------------------------------------------------------------------
// Mock hooks — return controlled state without needing a real provider
// ---------------------------------------------------------------------------

const mockState = vi.fn<() => AppState>();

vi.mock('../../state/hooks', () => ({
  useAppState: () => mockState(),
}));

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const makeItem = (overrides: Partial<RelatedItem> = {}): RelatedItem => ({
  id: 'ri-1',
  workRequestId: 'wr-1',
  title: 'Fix login bug',
  status: 'todo',
  isFinalized: false,
  ...overrides,
});

const makeState = (overrides: Partial<AppState> = {}): AppState => ({
  ...initialState,
  ...overrides,
});

type PartialProps = Partial<Parameters<typeof WorkRequestDetailsPanel>[0]>;

const renderPanel = (
  stateOverrides: Partial<AppState> = {},
  propOverrides: PartialProps = {},
) => {
  const state = makeState(stateOverrides);
  mockState.mockReturnValue(state);

  const props = {
    onRetry: vi.fn(),
    onStatusChange: vi.fn(),
    onFinalizeToggle: vi.fn(),
    ...propOverrides,
  };

  const result = render(<WorkRequestDetailsPanel {...props} />);
  return { ...result, props, state };
};

// ---------------------------------------------------------------------------
// Empty state (no selection)
// ---------------------------------------------------------------------------

describe('empty state', () => {
  it('shows "Select a work request" when no WR is selected', () => {
    renderPanel({ selectedWorkRequestId: null });
    expect(screen.getByTestId(tid.emptyState)).toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// Loading state
// ---------------------------------------------------------------------------

describe('loading state', () => {
  it('shows spinner when a WR is selected and related items are loading', () => {
    renderPanel({
      selectedWorkRequestId: 'wr-1',
      relatedItems: { data: [], loading: true, error: null },
    });
    expect(screen.getByTestId(tid.loading)).toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// Error state
// ---------------------------------------------------------------------------

describe('error state', () => {
  it('shows error message when loading fails', () => {
    renderPanel({
      selectedWorkRequestId: 'wr-1',
      relatedItems: { data: [], loading: false, error: 'Network failure' },
    });
    expect(screen.getByTestId(tid.errorMessage)).toHaveTextContent(
      'Network failure',
    );
  });

  it('fires onRetry when the retry button is clicked', async () => {
    const user = userEvent.setup();
    const { props } = renderPanel({
      selectedWorkRequestId: 'wr-1',
      relatedItems: { data: [], loading: false, error: 'Boom' },
    });

    await user.click(screen.getByTestId(tid.retryButton));

    expect(props.onRetry).toHaveBeenCalledTimes(1);
  });
});

// ---------------------------------------------------------------------------
// Empty items
// ---------------------------------------------------------------------------

describe('empty items', () => {
  it('shows "No related items" when selection has zero items', () => {
    renderPanel({
      selectedWorkRequestId: 'wr-1',
      relatedItems: { data: [], loading: false, error: null },
    });
    expect(screen.getByTestId(tid.emptyItems)).toHaveTextContent(
      'No related items',
    );
  });
});

// ---------------------------------------------------------------------------
// Item list
// ---------------------------------------------------------------------------

describe('item list', () => {
  const twoItems: RelatedItem[] = [
    makeItem({ id: 'ri-1', title: 'Item A' }),
    makeItem({ id: 'ri-2', title: 'Item B' }),
  ];

  it('renders a RelatedItemCard for each item', () => {
    renderPanel({
      selectedWorkRequestId: 'wr-1',
      relatedItems: { data: twoItems, loading: false, error: null },
    });

    const cards = screen.getAllByTestId(cardTid.card);
    expect(cards).toHaveLength(2);
  });

  it('passes correct title to each card', () => {
    renderPanel({
      selectedWorkRequestId: 'wr-1',
      relatedItems: { data: twoItems, loading: false, error: null },
    });

    const titles = screen.getAllByTestId(cardTid.title);
    expect(titles[0]).toHaveTextContent('Item A');
    expect(titles[1]).toHaveTextContent('Item B');
  });

  it('shows finalize chip for a done, non-finalized item', () => {
    renderPanel({
      selectedWorkRequestId: 'wr-1',
      relatedItems: {
        data: [makeItem({ status: 'done', isFinalized: false })],
        loading: false,
        error: null,
      },
    });

    const chip = screen.getByTestId(cardTid.finalizeChip);
    expect(chip).toHaveTextContent('Finalize');
  });

  it('shows allowed transition chips based on item status', () => {
    renderPanel({
      selectedWorkRequestId: 'wr-1',
      relatedItems: {
        data: [makeItem({ status: 'in_progress' })],
        loading: false,
        error: null,
      },
    });

    // in_progress → [blocked, done]
    expect(
      screen.getByTestId(cardTid.transitionChip('blocked')),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId(cardTid.transitionChip('done')),
    ).toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// Header / Divider visibility
// ---------------------------------------------------------------------------

describe('header and divider', () => {
  it('shown when items exist and not loading or error', () => {
    renderPanel({
      selectedWorkRequestId: 'wr-1',
      relatedItems: {
        data: [makeItem()],
        loading: false,
        error: null,
      },
    });

    expect(screen.getByTestId(tid.header)).toBeInTheDocument();
    expect(screen.getByTestId(tid.divider)).toBeInTheDocument();
  });

  it('hidden when no selection', () => {
    renderPanel({ selectedWorkRequestId: null });
    expect(screen.queryByTestId(tid.header)).not.toBeInTheDocument();
    expect(screen.queryByTestId(tid.divider)).not.toBeInTheDocument();
  });

  it('hidden when loading', () => {
    renderPanel({
      selectedWorkRequestId: 'wr-1',
      relatedItems: { data: [], loading: true, error: null },
    });
    expect(screen.queryByTestId(tid.header)).not.toBeInTheDocument();
    expect(screen.queryByTestId(tid.divider)).not.toBeInTheDocument();
  });

  it('hidden when error', () => {
    renderPanel({
      selectedWorkRequestId: 'wr-1',
      relatedItems: { data: [], loading: false, error: 'fail' },
    });
    expect(screen.queryByTestId(tid.header)).not.toBeInTheDocument();
    expect(screen.queryByTestId(tid.divider)).not.toBeInTheDocument();
  });

  it('hidden when items list is empty', () => {
    renderPanel({
      selectedWorkRequestId: 'wr-1',
      relatedItems: { data: [], loading: false, error: null },
    });
    expect(screen.queryByTestId(tid.header)).not.toBeInTheDocument();
    expect(screen.queryByTestId(tid.divider)).not.toBeInTheDocument();
  });
});
