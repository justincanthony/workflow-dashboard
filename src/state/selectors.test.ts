// @vitest-environment node
import { describe, expect, it } from 'vitest';

import type { RelatedItem, WorkRequest } from '../domain/types';
import type { AppState } from './reducer';
import { initialState } from './reducer';
import {
  selectAllowedTransitions,
  selectFilteredWorkRequests,
  selectFinalizedItem,
  selectFinalizedItemByWorkRequest,
  selectIsUpdating,
  selectItemAttentionMap,
  selectItemRequiresAttention,
  selectOrganizations,
  selectRelatedItemsGroupedByStatus,
  selectSelectedOrganizationId,
  selectUpdateError,
  selectUpdatingRelatedItemIds,
  selectWorkRequestAttentionMap,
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

const makeWR = (overrides: Partial<WorkRequest> = {}): WorkRequest => ({
  id: 'wr-1',
  organizationId: 'org-1',
  organizationName: 'Acme Corp',
  title: 'WR 1',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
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
    const state = makeState({ selectedWorkRequestId: 'wr-1' });
    const result = selectRelatedItemsGroupedByStatus(state);

    expect(result.todo).toEqual([]);
    expect(result.in_progress).toEqual([]);
    expect(result.blocked).toEqual([]);
    expect(result.done).toEqual([]);
  });

  it('returns empty arrays when no WR is selected', () => {
    const items: RelatedItem[] = [
      makeItem({ id: 'ri-1', status: 'todo' }),
    ];
    const state = makeState({
      selectedWorkRequestId: null,
      relatedItems: { data: items, loading: false, error: null },
    });
    const result = selectRelatedItemsGroupedByStatus(state);

    expect(result.todo).toEqual([]);
    expect(result.done).toEqual([]);
  });

  it('groups items by their status, filtered by selected WR', () => {
    const items: RelatedItem[] = [
      makeItem({ id: 'ri-1', status: 'todo' }),
      makeItem({ id: 'ri-2', status: 'in_progress' }),
      makeItem({ id: 'ri-3', status: 'in_progress' }),
      makeItem({ id: 'ri-4', status: 'done' }),
      makeItem({ id: 'ri-other', workRequestId: 'wr-2', status: 'blocked' }),
    ];

    const state = makeState({
      selectedWorkRequestId: 'wr-1',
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
      selectedWorkRequestId: 'wr-1',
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
      selectedWorkRequestId: 'wr-1',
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
  it('returns null when items are still loading', () => {
    const state = makeState({
      relatedItems: { data: [], loading: true, error: null },
    });
    expect(selectWorkRequestRequiresAttention(state, 'wr-1')).toBeNull();
  });

  it('returns "none" when no items belong to the WR', () => {
    const state = makeState({
      relatedItems: { data: [], loading: false, error: null },
    });
    expect(selectWorkRequestRequiresAttention(state, 'wr-1')).toBe('none');
  });

  it('returns "needs-attention" when a done item exists but none is finalized', () => {
    const state = makeState({
      relatedItems: {
        data: [
          makeItem({ id: 'ri-1', status: 'todo' }),
          makeItem({ id: 'ri-2', status: 'done' }),
        ],
        loading: false,
        error: null,
      },
    });
    expect(selectWorkRequestRequiresAttention(state, 'wr-1')).toBe(
      'needs-attention',
    );
  });

  it('returns "none" when no items are done yet', () => {
    const state = makeState({
      relatedItems: {
        data: [
          makeItem({ id: 'ri-1', status: 'todo' }),
          makeItem({ id: 'ri-2', status: 'in_progress' }),
        ],
        loading: false,
        error: null,
      },
    });
    expect(selectWorkRequestRequiresAttention(state, 'wr-1')).toBe('none');
  });

  it('returns "resolved" when an item is finalized', () => {
    const state = makeState({
      relatedItems: {
        data: [
          makeItem({ id: 'ri-1', status: 'todo' }),
          makeItem({ id: 'ri-2', status: 'done', isFinalized: true }),
        ],
        loading: false,
        error: null,
      },
    });
    expect(selectWorkRequestRequiresAttention(state, 'wr-1')).toBe('resolved');
  });

  it('returns "needs-attention" after unfinalizing the only finalized item', () => {
    const state = makeState({
      relatedItems: {
        data: [
          makeItem({ id: 'ri-1', status: 'todo' }),
          makeItem({ id: 'ri-2', status: 'done', isFinalized: false }),
        ],
        loading: false,
        error: null,
      },
    });
    expect(selectWorkRequestRequiresAttention(state, 'wr-1')).toBe(
      'needs-attention',
    );
  });

  it('does not affect other WRs', () => {
    const state = makeState({
      relatedItems: {
        data: [
          makeItem({ id: 'ri-1', status: 'done', isFinalized: true }),
          makeItem({ id: 'ri-2', workRequestId: 'wr-2', status: 'done' }),
        ],
        loading: false,
        error: null,
      },
    });
    expect(selectWorkRequestRequiresAttention(state, 'wr-1')).toBe('resolved');
    expect(selectWorkRequestRequiresAttention(state, 'wr-2')).toBe(
      'needs-attention',
    );
  });
});

// ---------------------------------------------------------------------------
// selectFinalizedItem
// ---------------------------------------------------------------------------

describe('selectFinalizedItem', () => {
  it('returns undefined when no items are finalized', () => {
    const state = makeState({
      relatedItems: {
        data: [
          makeItem({ id: 'ri-1', status: 'done', isFinalized: false }),
          makeItem({ id: 'ri-2', status: 'todo', isFinalized: false }),
        ],
        loading: false,
        error: null,
      },
    });
    expect(selectFinalizedItem(state, 'wr-1')).toBeUndefined();
  });

  it('returns the finalized item when one exists', () => {
    const finalized = makeItem({
      id: 'ri-2',
      status: 'done',
      isFinalized: true,
    });
    const state = makeState({
      relatedItems: {
        data: [
          makeItem({ id: 'ri-1', status: 'todo', isFinalized: false }),
          finalized,
        ],
        loading: false,
        error: null,
      },
    });
    expect(selectFinalizedItem(state, 'wr-1')).toBe(finalized);
  });

  it('only matches items belonging to the given workRequestId', () => {
    const state = makeState({
      relatedItems: {
        data: [
          makeItem({
            id: 'ri-1',
            workRequestId: 'wr-2',
            status: 'done',
            isFinalized: true,
          }),
          makeItem({
            id: 'ri-2',
            workRequestId: 'wr-1',
            status: 'done',
            isFinalized: false,
          }),
        ],
        loading: false,
        error: null,
      },
    });
    expect(selectFinalizedItem(state, 'wr-1')).toBeUndefined();
    expect(selectFinalizedItem(state, 'wr-2')?.id).toBe('ri-1');
  });

  it('returns undefined when relatedItems.data is empty', () => {
    const state = makeState();
    expect(selectFinalizedItem(state, 'wr-1')).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// selectAllowedTransitions
// ---------------------------------------------------------------------------

describe('selectAllowedTransitions', () => {
  it('excludes the current status and includes all others', () => {
    const item = makeItem({ status: 'todo' });
    const result = selectAllowedTransitions(item);
    expect(result).toEqual(['in_progress', 'blocked', 'done']);
  });

  it('returns 3 transitions for each possible status', () => {
    const statuses = ['todo', 'in_progress', 'blocked', 'done'] as const;
    for (const status of statuses) {
      const result = selectAllowedTransitions(makeItem({ status }));
      expect(result).toHaveLength(3);
      expect(result).not.toContain(status);
    }
  });
});

// ---------------------------------------------------------------------------
// selectIsUpdating
// ---------------------------------------------------------------------------

describe('selectIsUpdating', () => {
  it('returns true when the item ID is tracked as updating', () => {
    const state = makeState({
      updatingRelatedItemIds: { 'ri-1': true },
    });
    expect(selectIsUpdating(state, 'ri-1')).toBe(true);
  });

  it('returns false when the item ID is not in the updating map', () => {
    const state = makeState();
    expect(selectIsUpdating(state, 'ri-1')).toBe(false);
  });

  it('returns false when the item ID is explicitly false', () => {
    const state = makeState({
      updatingRelatedItemIds: { 'ri-1': false },
    });
    expect(selectIsUpdating(state, 'ri-1')).toBe(false);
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

// ---------------------------------------------------------------------------
// selectOrganizations
// ---------------------------------------------------------------------------

describe('selectOrganizations', () => {
  it('returns the organizations RequestState', () => {
    const orgs = {
      data: [{ id: 'org-1', name: 'Acme Corp' }],
      loading: false,
      error: null,
    };
    const state = makeState({ organizations: orgs });

    expect(selectOrganizations(state)).toEqual(orgs);
  });
});

// ---------------------------------------------------------------------------
// selectSelectedOrganizationId
// ---------------------------------------------------------------------------

describe('selectSelectedOrganizationId', () => {
  it('returns null when no org is selected', () => {
    expect(selectSelectedOrganizationId(initialState)).toBeNull();
  });

  it('returns the selected org ID', () => {
    const state = makeState({ selectedOrganizationId: 'org-2' });
    expect(selectSelectedOrganizationId(state)).toBe('org-2');
  });
});

// ---------------------------------------------------------------------------
// selectFilteredWorkRequests
// ---------------------------------------------------------------------------

describe('selectFilteredWorkRequests', () => {
  const wrs = [
    makeWR({ id: 'wr-1', organizationId: 'org-1' }),
    makeWR({ id: 'wr-2', organizationId: 'org-1' }),
    makeWR({ id: 'wr-3', organizationId: 'org-2' }),
  ];

  it('returns all work requests when no org is selected', () => {
    const state = makeState({
      workRequests: { data: wrs, loading: false, error: null },
      selectedOrganizationId: null,
    });

    expect(selectFilteredWorkRequests(state)).toEqual(wrs);
  });

  it('filters work requests by selected org', () => {
    const state = makeState({
      workRequests: { data: wrs, loading: false, error: null },
      selectedOrganizationId: 'org-2',
    });

    const result = selectFilteredWorkRequests(state);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('wr-3');
  });

  it('returns empty array when selected org has no work requests', () => {
    const state = makeState({
      workRequests: { data: wrs, loading: false, error: null },
      selectedOrganizationId: 'org-999',
    });

    expect(selectFilteredWorkRequests(state)).toEqual([]);
  });

  it('returns empty array when work requests data is empty', () => {
    const state = makeState({
      workRequests: { data: [], loading: false, error: null },
      selectedOrganizationId: 'org-1',
    });

    expect(selectFilteredWorkRequests(state)).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// selectWorkRequestAttentionMap
// ---------------------------------------------------------------------------

describe('selectWorkRequestAttentionMap', () => {
  it('returns an empty record when items are still loading', () => {
    const state = makeState({
      relatedItems: { data: [], loading: true, error: null },
    });
    expect(selectWorkRequestAttentionMap(state)).toEqual({});
  });

  it('returns an empty record when no items exist', () => {
    const state = makeState({
      relatedItems: { data: [], loading: false, error: null },
    });
    expect(selectWorkRequestAttentionMap(state)).toEqual({});
  });

  it('returns "needs-attention" when a done item exists but none is finalized', () => {
    const state = makeState({
      relatedItems: {
        data: [
          makeItem({ id: 'ri-1', status: 'todo' }),
          makeItem({ id: 'ri-2', status: 'done' }),
        ],
        loading: false,
        error: null,
      },
    });
    expect(selectWorkRequestAttentionMap(state)['wr-1']).toBe(
      'needs-attention',
    );
  });

  it('returns "resolved" when a finalized item exists', () => {
    const state = makeState({
      relatedItems: {
        data: [
          makeItem({ id: 'ri-1', status: 'done', isFinalized: true }),
        ],
        loading: false,
        error: null,
      },
    });
    expect(selectWorkRequestAttentionMap(state)['wr-1']).toBe('resolved');
  });

  it('returns "none" when no items are done', () => {
    const state = makeState({
      relatedItems: {
        data: [makeItem({ id: 'ri-1', status: 'in_progress' })],
        loading: false,
        error: null,
      },
    });
    expect(selectWorkRequestAttentionMap(state)['wr-1']).toBe('none');
  });

  it('computes independently per WR', () => {
    const state = makeState({
      relatedItems: {
        data: [
          makeItem({ id: 'ri-1', status: 'done', isFinalized: true }),
          makeItem({
            id: 'ri-2',
            workRequestId: 'wr-2',
            status: 'done',
          }),
        ],
        loading: false,
        error: null,
      },
    });
    const map = selectWorkRequestAttentionMap(state);
    expect(map['wr-1']).toBe('resolved');
    expect(map['wr-2']).toBe('needs-attention');
  });
});

// ---------------------------------------------------------------------------
// selectItemAttentionMap
// ---------------------------------------------------------------------------

describe('selectItemAttentionMap', () => {
  it('returns an empty record when no items exist', () => {
    const state = makeState();
    expect(selectItemAttentionMap(state)).toEqual({});
  });

  it('returns true for a done, non-finalized item with no finalized sibling', () => {
    const item = makeItem({ status: 'done', isFinalized: false });
    const state = makeState({
      relatedItems: { data: [item], loading: false, error: null },
    });
    expect(selectItemAttentionMap(state)[item.id]).toBe(true);
  });

  it('returns false for non-done statuses', () => {
    const item = makeItem({ status: 'todo' });
    const state = makeState({
      relatedItems: { data: [item], loading: false, error: null },
    });
    expect(selectItemAttentionMap(state)[item.id]).toBe(false);
  });

  it('returns false for a done, finalized item', () => {
    const item = makeItem({ status: 'done', isFinalized: true });
    const state = makeState({
      relatedItems: { data: [item], loading: false, error: null },
    });
    expect(selectItemAttentionMap(state)[item.id]).toBe(false);
  });

  it('suppresses attention when a sibling is finalized', () => {
    const doneItem = makeItem({ id: 'ri-1', status: 'done' });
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
    expect(selectItemAttentionMap(state)[doneItem.id]).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// selectUpdatingRelatedItemIds
// ---------------------------------------------------------------------------

describe('selectUpdatingRelatedItemIds', () => {
  it('returns the updating record from state', () => {
    const state = makeState({
      updatingRelatedItemIds: { 'ri-1': true, 'ri-2': false },
    });
    expect(selectUpdatingRelatedItemIds(state)).toEqual({
      'ri-1': true,
      'ri-2': false,
    });
  });

  it('returns an empty record by default', () => {
    expect(selectUpdatingRelatedItemIds(initialState)).toEqual({});
  });
});

// ---------------------------------------------------------------------------
// selectFinalizedItemByWorkRequest
// ---------------------------------------------------------------------------

describe('selectFinalizedItemByWorkRequest', () => {
  it('returns an empty record when no items are finalized', () => {
    const state = makeState({
      relatedItems: {
        data: [makeItem({ status: 'done', isFinalized: false })],
        loading: false,
        error: null,
      },
    });
    expect(selectFinalizedItemByWorkRequest(state)).toEqual({});
  });

  it('maps the finalized item by workRequestId', () => {
    const finalized = makeItem({
      id: 'ri-2',
      status: 'done',
      isFinalized: true,
    });
    const state = makeState({
      relatedItems: {
        data: [
          makeItem({ id: 'ri-1', status: 'todo' }),
          finalized,
        ],
        loading: false,
        error: null,
      },
    });
    const map = selectFinalizedItemByWorkRequest(state);
    expect(map['wr-1']).toBe(finalized);
  });

  it('handles multiple WRs independently', () => {
    const f1 = makeItem({
      id: 'ri-1',
      workRequestId: 'wr-1',
      status: 'done',
      isFinalized: true,
    });
    const f2 = makeItem({
      id: 'ri-2',
      workRequestId: 'wr-2',
      status: 'done',
      isFinalized: true,
    });
    const state = makeState({
      relatedItems: { data: [f1, f2], loading: false, error: null },
    });
    const map = selectFinalizedItemByWorkRequest(state);
    expect(map['wr-1']).toBe(f1);
    expect(map['wr-2']).toBe(f2);
  });

  it('returns an empty record when relatedItems.data is empty', () => {
    expect(selectFinalizedItemByWorkRequest(initialState)).toEqual({});
  });
});
