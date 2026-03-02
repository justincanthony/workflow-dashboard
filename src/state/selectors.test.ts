// @vitest-environment node
import { describe, expect, it } from 'vitest';

import type { RelatedItem } from '../domain/types';
import type { AppState } from './reducer';
import { initialState } from './reducer';
import {
  selectItemRequiresAttention,
  selectRelatedItemsGroupedByStatus,
  selectUpdateError,
  selectWorkRequestRequiresAttention,
} from './selectors';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const makeItem = (overrides: Partial<RelatedItem> = {}): RelatedItem => ({
  id: 'ri-1',
  workRequestId: 'wr-1',
  title: 'Test item',
  status: 'todo',
  isFinalized: false,
  ...overrides,
});

const makeState = (overrides: Partial<AppState> = {}): AppState => ({
  ...initialState,
  ...overrides,
});

// ---------------------------------------------------------------------------
// selectRelatedItemsGroupedByStatus
// ---------------------------------------------------------------------------

describe('selectRelatedItemsGroupedByStatus', () => {
  it('returns empty arrays for all statuses when no items exist', () => {
    const state = makeState();
    const result = selectRelatedItemsGroupedByStatus(state);

    expect(result.todo).toEqual([]);
    expect(result.in_progress).toEqual([]);
    expect(result.blocked).toEqual([]);
    expect(result.done).toEqual([]);
  });

  it('groups items by their status', () => {
    const items: RelatedItem[] = [
      makeItem({ id: 'ri-1', status: 'todo' }),
      makeItem({ id: 'ri-2', status: 'in_progress' }),
      makeItem({ id: 'ri-3', status: 'in_progress' }),
      makeItem({ id: 'ri-4', status: 'done' }),
    ];

    const state = makeState({
      relatedItems: { data: items, loading: false, error: null },
    });
    const result = selectRelatedItemsGroupedByStatus(state);

    expect(result.todo).toHaveLength(1);
    expect(result.todo[0].id).toBe('ri-1');
    expect(result.in_progress).toHaveLength(2);
    expect(result.blocked).toHaveLength(0);
    expect(result.done).toHaveLength(1);
    expect(result.done[0].id).toBe('ri-4');
  });

  it('always returns all 4 status keys even when only one has items', () => {
    const items: RelatedItem[] = [makeItem({ id: 'ri-1', status: 'blocked' })];

    const state = makeState({
      relatedItems: { data: items, loading: false, error: null },
    });
    const result = selectRelatedItemsGroupedByStatus(state);

    expect(Object.keys(result).sort()).toEqual([
      'blocked',
      'done',
      'in_progress',
      'todo',
    ]);
    expect(result.blocked).toHaveLength(1);
    expect(result.todo).toEqual([]);
    expect(result.in_progress).toEqual([]);
    expect(result.done).toEqual([]);
  });

  it('preserves item order within each status group', () => {
    const items: RelatedItem[] = [
      makeItem({ id: 'ri-1', status: 'todo', title: 'First' }),
      makeItem({ id: 'ri-2', status: 'todo', title: 'Second' }),
      makeItem({ id: 'ri-3', status: 'todo', title: 'Third' }),
    ];

    const state = makeState({
      relatedItems: { data: items, loading: false, error: null },
    });
    const result = selectRelatedItemsGroupedByStatus(state);

    expect(result.todo.map((i) => i.id)).toEqual(['ri-1', 'ri-2', 'ri-3']);
  });
});

// ---------------------------------------------------------------------------
// selectItemRequiresAttention
// ---------------------------------------------------------------------------

describe('selectItemRequiresAttention', () => {
  it('returns true for a done, non-finalized item with no finalized sibling', () => {
    const item = makeItem({ status: 'done', isFinalized: false });
    const state = makeState({
      relatedItems: { data: [item], loading: false, error: null },
    });
    expect(selectItemRequiresAttention(state, item)).toBe(true);
  });

  it('returns false for a done, finalized item', () => {
    const item = makeItem({ status: 'done', isFinalized: true });
    const state = makeState({
      relatedItems: { data: [item], loading: false, error: null },
    });
    expect(selectItemRequiresAttention(state, item)).toBe(false);
  });

  it('returns false for non-done statuses', () => {
    const state = makeState();
    expect(
      selectItemRequiresAttention(state, makeItem({ status: 'todo' })),
    ).toBe(false);
    expect(
      selectItemRequiresAttention(state, makeItem({ status: 'in_progress' })),
    ).toBe(false);
    expect(
      selectItemRequiresAttention(state, makeItem({ status: 'blocked' })),
    ).toBe(false);
  });

  it('suppresses attention when a sibling is finalized', () => {
    const doneItem = makeItem({
      id: 'ri-1',
      status: 'done',
      isFinalized: false,
    });
    const finalizedItem = makeItem({
      id: 'ri-2',
      status: 'done',
      isFinalized: true,
    });
    const state = makeState({
      relatedItems: {
        data: [doneItem, finalizedItem],
        loading: false,
        error: null,
      },
    });
    expect(selectItemRequiresAttention(state, doneItem)).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// selectWorkRequestRequiresAttention (cache-based)
// ---------------------------------------------------------------------------

describe('selectWorkRequestRequiresAttention', () => {
  it('returns null when the WR has never been loaded', () => {
    const state = makeState();
    expect(selectWorkRequestRequiresAttention(state, 'wr-1')).toBeNull();
  });

  it('returns "none" when the cached items array is empty', () => {
    const state = makeState({
      relatedItemsByWorkRequest: { 'wr-1': [] },
    });
    expect(selectWorkRequestRequiresAttention(state, 'wr-1')).toBe('none');
  });

  it('returns "needs-attention" when a done item exists but none is finalized', () => {
    const state = makeState({
      relatedItemsByWorkRequest: {
        'wr-1': [
          makeItem({ id: 'ri-1', status: 'todo' }),
          makeItem({ id: 'ri-2', status: 'done' }),
        ],
      },
    });
    expect(selectWorkRequestRequiresAttention(state, 'wr-1')).toBe(
      'needs-attention',
    );
  });

  it('returns "none" when no items are done yet', () => {
    const state = makeState({
      relatedItemsByWorkRequest: {
        'wr-1': [
          makeItem({ id: 'ri-1', status: 'todo' }),
          makeItem({ id: 'ri-2', status: 'in_progress' }),
        ],
      },
    });
    expect(selectWorkRequestRequiresAttention(state, 'wr-1')).toBe('none');
  });

  it('returns "resolved" when an item is finalized', () => {
    const state = makeState({
      relatedItemsByWorkRequest: {
        'wr-1': [
          makeItem({ id: 'ri-1', status: 'todo' }),
          makeItem({ id: 'ri-2', status: 'done', isFinalized: true }),
        ],
      },
    });
    expect(selectWorkRequestRequiresAttention(state, 'wr-1')).toBe('resolved');
  });

  it('returns "needs-attention" after unfinalizing the only finalized item', () => {
    const state = makeState({
      relatedItemsByWorkRequest: {
        'wr-1': [
          makeItem({ id: 'ri-1', status: 'todo' }),
          makeItem({ id: 'ri-2', status: 'done', isFinalized: false }),
        ],
      },
    });
    expect(selectWorkRequestRequiresAttention(state, 'wr-1')).toBe(
      'needs-attention',
    );
  });

  it('does not affect other WRs', () => {
    const state = makeState({
      relatedItemsByWorkRequest: {
        'wr-1': [makeItem({ id: 'ri-1', status: 'done', isFinalized: true })],
        'wr-2': [
          makeItem({ id: 'ri-2', workRequestId: 'wr-2', status: 'done' }),
        ],
      },
    });
    expect(selectWorkRequestRequiresAttention(state, 'wr-1')).toBe('resolved');
    expect(selectWorkRequestRequiresAttention(state, 'wr-2')).toBe(
      'needs-attention',
    );
  });
});

// ---------------------------------------------------------------------------
// selectUpdateError
// ---------------------------------------------------------------------------

describe('selectUpdateError', () => {
  it('returns null when no update error exists', () => {
    expect(selectUpdateError(initialState)).toBeNull();
  });

  it('returns the error string when present', () => {
    const state = makeState({ updateError: 'Server error' });
    expect(selectUpdateError(state)).toBe('Server error');
  });
});
