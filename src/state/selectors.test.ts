// @vitest-environment node
import { describe, expect, it } from 'vitest';

import type { RelatedItem } from '../domain/types';
import { initialState } from './reducer';
import type { AppState } from './reducer';
import { selectRelatedItemsGroupedByStatus } from './selectors';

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
    const items: RelatedItem[] = [
      makeItem({ id: 'ri-1', status: 'blocked' }),
    ];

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
