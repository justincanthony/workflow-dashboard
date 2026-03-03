import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { RelatedItem } from '../../domain/types';
import type { AppState } from '../../state/reducer';
import { initialState } from '../../state/reducer';
import { KanbanColumnTestIds as colTid } from '../KanbanColumn/KanbanColumnTestIds';
import { RelatedItemCardTestIds as cardTid } from '../RelatedItemCard/RelatedItemCardTestIds';
import WorkRequestDetailsPanel from './index';
import { WorkRequestDetailsPanelTestIds as tid } from './WorkRequestDetailsPanelTestIds';

// ---------------------------------------------------------------------------
// Mock hooks — return controlled state without needing a real provider
// ---------------------------------------------------------------------------

const mockState = vi.fn<() => AppState>();

vi.mock('../../state/hooks', () => ({
  useAppSelector: (selector: (s: AppState) => unknown) => selector(mockState()),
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
// Kanban board layout
// ---------------------------------------------------------------------------

describe('kanban board', () => {
  it('renders the kanban board container when items are loaded', () => {
    renderPanel({
      selectedWorkRequestId: 'wr-1',
      relatedItems: { data: [makeItem()], loading: false, error: null },
    });
    expect(screen.getByTestId(tid.kanbanBoard)).toBeInTheDocument();
  });

  it('renders all 4 status columns', () => {
    renderPanel({
      selectedWorkRequestId: 'wr-1',
      relatedItems: { data: [], loading: false, error: null },
    });

    expect(screen.getByTestId(colTid.column('todo'))).toBeInTheDocument();
    expect(
      screen.getByTestId(colTid.column('in_progress')),
    ).toBeInTheDocument();
    expect(screen.getByTestId(colTid.column('blocked'))).toBeInTheDocument();
    expect(screen.getByTestId(colTid.column('done'))).toBeInTheDocument();
  });

  it('shows empty columns when no items exist (no separate empty message)', () => {
    renderPanel({
      selectedWorkRequestId: 'wr-1',
      relatedItems: { data: [], loading: false, error: null },
    });

    expect(screen.getByTestId(colTid.empty('todo'))).toBeInTheDocument();
    expect(screen.getByTestId(colTid.empty('in_progress'))).toBeInTheDocument();
    expect(screen.getByTestId(colTid.empty('blocked'))).toBeInTheDocument();
    expect(screen.getByTestId(colTid.empty('done'))).toBeInTheDocument();
  });

  it('groups items into the correct columns by status', () => {
    const items: RelatedItem[] = [
      makeItem({ id: 'ri-1', title: 'Todo item', status: 'todo' }),
      makeItem({ id: 'ri-2', title: 'Done item', status: 'done' }),
      makeItem({ id: 'ri-3', title: 'Blocked item', status: 'blocked' }),
    ];

    renderPanel({
      selectedWorkRequestId: 'wr-1',
      relatedItems: { data: items, loading: false, error: null },
    });

    // 3 cards total
    const cards = screen.getAllByTestId(cardTid.card);
    expect(cards).toHaveLength(3);

    // Correct counts in column badges
    expect(screen.getByTestId(colTid.count('todo'))).toHaveTextContent('1');
    expect(screen.getByTestId(colTid.count('in_progress'))).toHaveTextContent(
      '0',
    );
    expect(screen.getByTestId(colTid.count('blocked'))).toHaveTextContent('1');
    expect(screen.getByTestId(colTid.count('done'))).toHaveTextContent('1');
  });

  it('shows column counts reflecting correct grouping', () => {
    const items: RelatedItem[] = [
      makeItem({ id: 'ri-1', status: 'in_progress' }),
      makeItem({ id: 'ri-2', status: 'in_progress' }),
      makeItem({ id: 'ri-3', status: 'done' }),
    ];

    renderPanel({
      selectedWorkRequestId: 'wr-1',
      relatedItems: { data: items, loading: false, error: null },
    });

    expect(screen.getByTestId(colTid.count('todo'))).toHaveTextContent('0');
    expect(screen.getByTestId(colTid.count('in_progress'))).toHaveTextContent(
      '2',
    );
    expect(screen.getByTestId(colTid.count('blocked'))).toHaveTextContent('0');
    expect(screen.getByTestId(colTid.count('done'))).toHaveTextContent('1');
  });
});

// ---------------------------------------------------------------------------
// Header visibility
// ---------------------------------------------------------------------------

describe('header', () => {
  it('shown when items are loaded (even if empty)', () => {
    renderPanel({
      selectedWorkRequestId: 'wr-1',
      relatedItems: { data: [], loading: false, error: null },
    });
    expect(screen.getByTestId(tid.header)).toBeInTheDocument();
  });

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
  });

  it('hidden when no selection', () => {
    renderPanel({ selectedWorkRequestId: null });
    expect(screen.queryByTestId(tid.header)).not.toBeInTheDocument();
  });

  it('hidden when loading', () => {
    renderPanel({
      selectedWorkRequestId: 'wr-1',
      relatedItems: { data: [], loading: true, error: null },
    });
    expect(screen.queryByTestId(tid.header)).not.toBeInTheDocument();
  });

  it('hidden when error', () => {
    renderPanel({
      selectedWorkRequestId: 'wr-1',
      relatedItems: { data: [], loading: false, error: 'fail' },
    });
    expect(screen.queryByTestId(tid.header)).not.toBeInTheDocument();
  });
});
