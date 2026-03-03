import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { RelatedItem } from '../../domain/types';
import type { AppState } from '../../state/reducer';
import { initialState } from '../../state/reducer';
import { RelatedItemCardTestIds as cardTid } from '../RelatedItemCard/RelatedItemCardTestIds';
import KanbanColumn from './index';
import { KanbanColumnTestIds as tid } from './KanbanColumnTestIds';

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

type PartialProps = Partial<Parameters<typeof KanbanColumn>[0]>;

const renderColumn = (
  stateOverrides: Partial<AppState> = {},
  propOverrides: PartialProps = {},
) => {
  const state = makeState(stateOverrides);
  mockState.mockReturnValue(state);

  const props = {
    status: 'todo' as const,
    items: [] as RelatedItem[],
    onStatusChange: vi.fn(),
    onFinalizeToggle: vi.fn(),
    ...propOverrides,
  };

  const result = render(<KanbanColumn {...props} />);
  return { ...result, props, state };
};

// ---------------------------------------------------------------------------
// Column rendering
// ---------------------------------------------------------------------------

describe('column header', () => {
  it('renders the status label in the header', () => {
    renderColumn({}, { status: 'in_progress' });
    expect(screen.getByTestId(tid.header('in_progress'))).toHaveTextContent(
      'In Progress',
    );
  });

  it('renders the item count chip', () => {
    const items = [makeItem({ id: 'ri-1' }), makeItem({ id: 'ri-2' })];
    renderColumn({}, { status: 'todo', items });
    expect(screen.getByTestId(tid.count('todo'))).toHaveTextContent('2');
  });

  it('renders count of 0 when column is empty', () => {
    renderColumn({}, { status: 'blocked', items: [] });
    expect(screen.getByTestId(tid.count('blocked'))).toHaveTextContent('0');
  });
});

// ---------------------------------------------------------------------------
// Empty column
// ---------------------------------------------------------------------------

describe('empty column', () => {
  it('shows "No items" placeholder when items array is empty', () => {
    renderColumn({}, { status: 'done', items: [] });
    expect(screen.getByTestId(tid.empty('done'))).toHaveTextContent('No items');
  });

  it('does not render card list when empty', () => {
    renderColumn({}, { status: 'todo', items: [] });
    expect(screen.queryByTestId(tid.cardList('todo'))).not.toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// Items rendering
// ---------------------------------------------------------------------------

describe('item cards', () => {
  const twoItems: RelatedItem[] = [
    makeItem({ id: 'ri-1', title: 'Item A', status: 'in_progress' }),
    makeItem({ id: 'ri-2', title: 'Item B', status: 'in_progress' }),
  ];

  it('renders a RelatedItemCard for each item', () => {
    renderColumn({}, { status: 'in_progress', items: twoItems });
    const cards = screen.getAllByTestId(cardTid.card);
    expect(cards).toHaveLength(2);
  });

  it('passes correct title to each card', () => {
    renderColumn({}, { status: 'in_progress', items: twoItems });
    const titles = screen.getAllByTestId(cardTid.title);
    expect(titles[0]).toHaveTextContent('Item A');
    expect(titles[1]).toHaveTextContent('Item B');
  });

  it('does not show empty placeholder when items exist', () => {
    renderColumn({}, { status: 'in_progress', items: twoItems });
    expect(
      screen.queryByTestId(tid.empty('in_progress')),
    ).not.toBeInTheDocument();
  });

  it('renders card list container when items exist', () => {
    renderColumn({}, { status: 'in_progress', items: twoItems });
    expect(screen.getByTestId(tid.cardList('in_progress'))).toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// Status-specific labels
// ---------------------------------------------------------------------------

describe('status labels', () => {
  it.each([
    ['todo', 'To Do'],
    ['in_progress', 'In Progress'],
    ['blocked', 'Blocked'],
    ['done', 'Done'],
  ] as const)('renders correct label for %s status', (status, label) => {
    renderColumn({}, { status, items: [] });
    expect(screen.getByTestId(tid.header(status))).toHaveTextContent(label);
  });
});
