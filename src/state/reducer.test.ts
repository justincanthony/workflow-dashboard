// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';

import type { RelatedItem, WorkRequest } from '../domain/types';
import type { AppAction, AppState } from './reducer';
import { appReducer, initialState } from './reducer';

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
  organizationName: 'Acme',
  title: 'WR 1',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  ...overrides,
});

const stateWith = (overrides: Partial<AppState>): AppState => ({
  ...initialState,
  ...overrides,
});

// ---------------------------------------------------------------------------
// initialState
// ---------------------------------------------------------------------------

describe('initialState', () => {
  it('has empty work requests with loading false and no error', () => {
    expect(initialState.workRequests).toEqual({
      data: [],
      loading: false,
      error: null,
    });
  });

  it('has empty related items with loading false and no error', () => {
    expect(initialState.relatedItems).toEqual({
      data: [],
      loading: false,
      error: null,
    });
  });

  it('has an empty updatingRelatedItemIds record', () => {
    expect(initialState.updatingRelatedItemIds).toEqual({});
  });

  it('has an empty relatedItemsByWorkRequest cache', () => {
    expect(initialState.relatedItemsByWorkRequest).toEqual({});
  });

  it('has selectedWorkRequestId as null', () => {
    expect(initialState.selectedWorkRequestId).toBeNull();
  });

  it('has empty organizations with loading false and no error', () => {
    expect(initialState.organizations).toEqual({
      data: [],
      loading: false,
      error: null,
    });
  });

  it('has selectedOrganizationId as null', () => {
    expect(initialState.selectedOrganizationId).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// FETCH_ORGANIZATIONS_*
// ---------------------------------------------------------------------------

describe('FETCH_ORGANIZATIONS_REQUESTED', () => {
  it('sets loading true and clears error', () => {
    const prev = stateWith({
      organizations: { data: [], loading: false, error: 'old error' },
    });
    const next = appReducer(prev, { type: 'FETCH_ORGANIZATIONS_REQUESTED' });

    expect(next.organizations.loading).toBe(true);
    expect(next.organizations.error).toBeNull();
  });
});

describe('FETCH_ORGANIZATIONS_SUCCEEDED', () => {
  it('stores organizations and clears loading', () => {
    const orgs = [{ id: 'org-1', name: 'Acme Corp' }];
    const prev = stateWith({
      organizations: { data: [], loading: true, error: null },
    });
    const next = appReducer(prev, {
      type: 'FETCH_ORGANIZATIONS_SUCCEEDED',
      payload: orgs,
    });

    expect(next.organizations.data).toEqual(orgs);
    expect(next.organizations.loading).toBe(false);
    expect(next.organizations.error).toBeNull();
  });
});

describe('FETCH_ORGANIZATIONS_FAILED', () => {
  it('stores error and clears loading', () => {
    const prev = stateWith({
      organizations: { data: [], loading: true, error: null },
    });
    const next = appReducer(prev, {
      type: 'FETCH_ORGANIZATIONS_FAILED',
      payload: 'Network error',
    });

    expect(next.organizations.loading).toBe(false);
    expect(next.organizations.error).toBe('Network error');
  });
});

// ---------------------------------------------------------------------------
// ORGANIZATION_SELECTED
// ---------------------------------------------------------------------------

describe('ORGANIZATION_SELECTED', () => {
  it('sets selectedOrganizationId', () => {
    const next = appReducer(initialState, {
      type: 'ORGANIZATION_SELECTED',
      payload: 'org-1',
    });

    expect(next.selectedOrganizationId).toBe('org-1');
  });

  it('resets selectedWorkRequestId to null', () => {
    const prev = stateWith({ selectedWorkRequestId: 'wr-1' });
    const next = appReducer(prev, {
      type: 'ORGANIZATION_SELECTED',
      payload: 'org-1',
    });

    expect(next.selectedWorkRequestId).toBeNull();
  });

  it('resets relatedItems to initial state', () => {
    const prev = stateWith({
      relatedItems: {
        data: [makeItem()],
        loading: false,
        error: null,
      },
    });
    const next = appReducer(prev, {
      type: 'ORGANIZATION_SELECTED',
      payload: 'org-2',
    });

    expect(next.relatedItems).toEqual({
      data: [],
      loading: false,
      error: null,
    });
  });

  it('resets updateError', () => {
    const prev = stateWith({ updateError: 'some error' });
    const next = appReducer(prev, {
      type: 'ORGANIZATION_SELECTED',
      payload: 'org-1',
    });

    expect(next.updateError).toBeNull();
  });

  it('accepts null to deselect (All Organizations)', () => {
    const prev = stateWith({ selectedOrganizationId: 'org-1' });
    const next = appReducer(prev, {
      type: 'ORGANIZATION_SELECTED',
      payload: null,
    });

    expect(next.selectedOrganizationId).toBeNull();
  });

  it('does not affect organizations data', () => {
    const orgs = [{ id: 'org-1', name: 'Acme Corp' }];
    const prev = stateWith({
      organizations: { data: orgs, loading: false, error: null },
    });
    const next = appReducer(prev, {
      type: 'ORGANIZATION_SELECTED',
      payload: 'org-1',
    });

    expect(next.organizations.data).toEqual(orgs);
  });
});

// ---------------------------------------------------------------------------
// FETCH_WORK_REQUESTS_*
// ---------------------------------------------------------------------------

describe('FETCH_WORK_REQUESTS_REQUESTED', () => {
  it('sets loading true and clears error', () => {
    const prev = stateWith({
      workRequests: { data: [], loading: false, error: 'old error' },
    });
    const next = appReducer(prev, { type: 'FETCH_WORK_REQUESTS_REQUESTED' });

    expect(next.workRequests.loading).toBe(true);
    expect(next.workRequests.error).toBeNull();
  });
});

describe('FETCH_WORK_REQUESTS_SUCCEEDED', () => {
  it('stores the payload, sets loading false and error null', () => {
    const wrs = [makeWR()];
    const prev = stateWith({
      workRequests: { data: [], loading: true, error: null },
    });
    const next = appReducer(prev, {
      type: 'FETCH_WORK_REQUESTS_SUCCEEDED',
      payload: wrs,
    });

    expect(next.workRequests).toEqual({
      data: wrs,
      loading: false,
      error: null,
    });
  });
});

describe('FETCH_WORK_REQUESTS_FAILED', () => {
  it('stores the error and sets loading false', () => {
    const prev = stateWith({
      workRequests: { data: [], loading: true, error: null },
    });
    const next = appReducer(prev, {
      type: 'FETCH_WORK_REQUESTS_FAILED',
      payload: 'Network error',
    });

    expect(next.workRequests.loading).toBe(false);
    expect(next.workRequests.error).toBe('Network error');
  });
});

// ---------------------------------------------------------------------------
// PREFETCH_RELATED_ITEMS_SUCCEEDED
// ---------------------------------------------------------------------------

describe('PREFETCH_RELATED_ITEMS_SUCCEEDED', () => {
  it('merges items into an empty cache', () => {
    const items = [makeItem({ id: 'ri-1', workRequestId: 'wr-1' })];
    const prev = stateWith({ relatedItemsByWorkRequest: {} });
    const next = appReducer(prev, {
      type: 'PREFETCH_RELATED_ITEMS_SUCCEEDED',
      payload: { 'wr-1': items },
    });

    expect(next.relatedItemsByWorkRequest).toEqual({ 'wr-1': items });
  });

  it('preserves existing cache entries for other WRs', () => {
    const existing = [makeItem({ id: 'ri-1', workRequestId: 'wr-1' })];
    const incoming = [makeItem({ id: 'ri-2', workRequestId: 'wr-2' })];
    const prev = stateWith({
      relatedItemsByWorkRequest: { 'wr-1': existing },
    });
    const next = appReducer(prev, {
      type: 'PREFETCH_RELATED_ITEMS_SUCCEEDED',
      payload: { 'wr-2': incoming },
    });

    expect(next.relatedItemsByWorkRequest).toEqual({
      'wr-1': existing,
      'wr-2': incoming,
    });
  });

  it('overwrites a cache entry when the same WR ID appears in payload', () => {
    const old = [
      makeItem({ id: 'ri-1', workRequestId: 'wr-1', status: 'todo' }),
    ];
    const updated = [
      makeItem({ id: 'ri-1', workRequestId: 'wr-1', status: 'done' }),
    ];
    const prev = stateWith({
      relatedItemsByWorkRequest: { 'wr-1': old },
    });
    const next = appReducer(prev, {
      type: 'PREFETCH_RELATED_ITEMS_SUCCEEDED',
      payload: { 'wr-1': updated },
    });

    expect(next.relatedItemsByWorkRequest['wr-1']).toEqual(updated);
  });

  it('does not mutate other state slices', () => {
    const prev = stateWith({
      selectedWorkRequestId: 'wr-1',
      workRequests: { data: [makeWR()], loading: false, error: null },
      relatedItems: { data: [makeItem()], loading: false, error: null },
      updateError: 'some error',
    });
    const next = appReducer(prev, {
      type: 'PREFETCH_RELATED_ITEMS_SUCCEEDED',
      payload: { 'wr-2': [makeItem({ id: 'ri-2', workRequestId: 'wr-2' })] },
    });

    expect(next.selectedWorkRequestId).toBe(prev.selectedWorkRequestId);
    expect(next.workRequests).toBe(prev.workRequests);
    expect(next.relatedItems).toBe(prev.relatedItems);
    expect(next.updatingRelatedItemIds).toBe(prev.updatingRelatedItemIds);
    expect(next.updateError).toBe(prev.updateError);
  });

  it('handles an empty payload (no prefetches fulfilled)', () => {
    const existing = { 'wr-1': [makeItem()] };
    const prev = stateWith({ relatedItemsByWorkRequest: existing });
    const next = appReducer(prev, {
      type: 'PREFETCH_RELATED_ITEMS_SUCCEEDED',
      payload: {},
    });

    expect(next.relatedItemsByWorkRequest).toEqual(existing);
  });
});

// ---------------------------------------------------------------------------
// FETCH_RELATED_ITEMS_*
// ---------------------------------------------------------------------------

describe('FETCH_RELATED_ITEMS_REQUESTED', () => {
  it('sets loading true and clears error', () => {
    const prev = stateWith({
      relatedItems: { data: [], loading: false, error: 'stale' },
    });
    const next = appReducer(prev, {
      type: 'FETCH_RELATED_ITEMS_REQUESTED',
    });

    expect(next.relatedItems.loading).toBe(true);
    expect(next.relatedItems.error).toBeNull();
  });
});

describe('FETCH_RELATED_ITEMS_SUCCEEDED', () => {
  it('stores the payload, sets loading false and error null', () => {
    const items = [makeItem()];
    const prev = stateWith({
      relatedItems: { data: [], loading: true, error: null },
      selectedWorkRequestId: 'wr-1',
    });
    const next = appReducer(prev, {
      type: 'FETCH_RELATED_ITEMS_SUCCEEDED',
      payload: items,
    });

    expect(next.relatedItems).toEqual({
      data: items,
      loading: false,
      error: null,
    });
  });

  it('populates the relatedItemsByWorkRequest cache for the selected WR', () => {
    const items = [makeItem({ workRequestId: 'wr-1' })];
    const prev = stateWith({
      selectedWorkRequestId: 'wr-1',
      relatedItems: { data: [], loading: true, error: null },
    });
    const next = appReducer(prev, {
      type: 'FETCH_RELATED_ITEMS_SUCCEEDED',
      payload: items,
    });

    expect(next.relatedItemsByWorkRequest['wr-1']).toEqual(items);
  });

  it('preserves cache entries for other WRs', () => {
    const existingCache = {
      'wr-2': [makeItem({ id: 'ri-other', workRequestId: 'wr-2' })],
    };
    const newItems = [makeItem({ workRequestId: 'wr-1' })];
    const prev = stateWith({
      selectedWorkRequestId: 'wr-1',
      relatedItemsByWorkRequest: existingCache,
      relatedItems: { data: [], loading: true, error: null },
    });
    const next = appReducer(prev, {
      type: 'FETCH_RELATED_ITEMS_SUCCEEDED',
      payload: newItems,
    });

    expect(next.relatedItemsByWorkRequest['wr-1']).toEqual(newItems);
    expect(next.relatedItemsByWorkRequest['wr-2']).toEqual(
      existingCache['wr-2'],
    );
  });
});

describe('FETCH_RELATED_ITEMS_FAILED', () => {
  it('stores the error and sets loading false', () => {
    const prev = stateWith({
      relatedItems: { data: [], loading: true, error: null },
    });
    const next = appReducer(prev, {
      type: 'FETCH_RELATED_ITEMS_FAILED',
      payload: 'Timeout',
    });

    expect(next.relatedItems.loading).toBe(false);
    expect(next.relatedItems.error).toBe('Timeout');
  });
});

// ---------------------------------------------------------------------------
// UPDATE_RELATED_ITEM_STATUS_*
// ---------------------------------------------------------------------------

describe('UPDATE_RELATED_ITEM_STATUS_REQUESTED', () => {
  it('marks the item id as updating', () => {
    const next = appReducer(initialState, {
      type: 'UPDATE_RELATED_ITEM_STATUS_REQUESTED',
      payload: { id: 'ri-1' },
    });

    expect(next.updatingRelatedItemIds['ri-1']).toBe(true);
  });
});

describe('UPDATE_RELATED_ITEM_STATUS_SUCCEEDED', () => {
  it('replaces the item and clears updating flag on valid transition', () => {
    const existing = makeItem({ status: 'todo' });
    const updated = { ...existing, status: 'in_progress' as const };
    const prev = stateWith({
      relatedItems: { data: [existing], loading: false, error: null },
      updatingRelatedItemIds: { 'ri-1': true },
      selectedWorkRequestId: 'wr-1',
    });
    const next = appReducer(prev, {
      type: 'UPDATE_RELATED_ITEM_STATUS_SUCCEEDED',
      payload: updated,
    });

    expect(next.relatedItems.data[0].status).toBe('in_progress');
    expect(next.updatingRelatedItemIds).not.toHaveProperty('ri-1');
  });

  it('syncs the relatedItemsByWorkRequest cache on status update', () => {
    const existing = makeItem({ status: 'todo' });
    const updated = { ...existing, status: 'in_progress' as const };
    const prev = stateWith({
      relatedItems: { data: [existing], loading: false, error: null },
      selectedWorkRequestId: 'wr-1',
    });
    const next = appReducer(prev, {
      type: 'UPDATE_RELATED_ITEM_STATUS_SUCCEEDED',
      payload: updated,
    });

    expect(next.relatedItemsByWorkRequest['wr-1']?.[0].status).toBe(
      'in_progress',
    );
  });
});

describe('UPDATE_RELATED_ITEM_STATUS_FAILED', () => {
  it('sets updateError and clears updating flag without touching relatedItems', () => {
    const items = [makeItem()];
    const prev = stateWith({
      relatedItems: { data: items, loading: false, error: null },
      updatingRelatedItemIds: { 'ri-1': true },
    });
    const next = appReducer(prev, {
      type: 'UPDATE_RELATED_ITEM_STATUS_FAILED',
      payload: { id: 'ri-1', error: 'Server error' },
    });

    expect(next.updateError).toBe('Server error');
    expect(next.relatedItems.error).toBeNull();
    expect(next.relatedItems.data).toBe(items);
    expect(next.updatingRelatedItemIds).not.toHaveProperty('ri-1');
  });
});

// ---------------------------------------------------------------------------
// UPDATE_RELATED_ITEM_FINALIZATION_*
// ---------------------------------------------------------------------------

describe('UPDATE_RELATED_ITEM_FINALIZATION_REQUESTED', () => {
  it('marks the item id as updating', () => {
    const next = appReducer(initialState, {
      type: 'UPDATE_RELATED_ITEM_FINALIZATION_REQUESTED',
      payload: { id: 'ri-2' },
    });

    expect(next.updatingRelatedItemIds['ri-2']).toBe(true);
  });
});

describe('UPDATE_RELATED_ITEM_FINALIZATION_SUCCEEDED', () => {
  it('replaces the item and clears updating flag when finalizing a done item', () => {
    const existing = makeItem({ status: 'done', isFinalized: false });
    const updated = { ...existing, isFinalized: true };
    const prev = stateWith({
      relatedItems: { data: [existing], loading: false, error: null },
      updatingRelatedItemIds: { 'ri-1': true },
      selectedWorkRequestId: 'wr-1',
    });
    const next = appReducer(prev, {
      type: 'UPDATE_RELATED_ITEM_FINALIZATION_SUCCEEDED',
      payload: { updated, workRequestId: 'wr-1' },
    });

    expect(next.relatedItems.data[0].isFinalized).toBe(true);
    expect(next.updatingRelatedItemIds).not.toHaveProperty('ri-1');
  });

  it('handles unfinalizing an item', () => {
    const existing = makeItem({ status: 'done', isFinalized: true });
    const updated = { ...existing, isFinalized: false };
    const prev = stateWith({
      relatedItems: { data: [existing], loading: false, error: null },
      updatingRelatedItemIds: { 'ri-1': true },
      selectedWorkRequestId: 'wr-1',
    });
    const next = appReducer(prev, {
      type: 'UPDATE_RELATED_ITEM_FINALIZATION_SUCCEEDED',
      payload: { updated, workRequestId: 'wr-1' },
    });

    expect(next.relatedItems.data[0].isFinalized).toBe(false);
  });

  it('syncs the relatedItemsByWorkRequest cache on finalization', () => {
    const existing = makeItem({ status: 'done', isFinalized: false });
    const updated = { ...existing, isFinalized: true };
    const prev = stateWith({
      relatedItems: { data: [existing], loading: false, error: null },
      selectedWorkRequestId: 'wr-1',
    });
    const next = appReducer(prev, {
      type: 'UPDATE_RELATED_ITEM_FINALIZATION_SUCCEEDED',
      payload: { updated, workRequestId: 'wr-1' },
    });

    expect(next.relatedItemsByWorkRequest['wr-1']?.[0].isFinalized).toBe(true);
  });
});

describe('UPDATE_RELATED_ITEM_FINALIZATION_FAILED', () => {
  it('sets updateError and clears updating flag without touching relatedItems', () => {
    const items = [makeItem({ status: 'done' })];
    const prev = stateWith({
      relatedItems: { data: items, loading: false, error: null },
      updatingRelatedItemIds: { 'ri-1': true },
    });
    const next = appReducer(prev, {
      type: 'UPDATE_RELATED_ITEM_FINALIZATION_FAILED',
      payload: { id: 'ri-1', error: 'Conflict' },
    });

    expect(next.updateError).toBe('Conflict');
    expect(next.relatedItems.error).toBeNull();
    expect(next.relatedItems.data).toBe(items);
    expect(next.updatingRelatedItemIds).not.toHaveProperty('ri-1');
  });
});

// ---------------------------------------------------------------------------
// DISMISS_UPDATE_ERROR
// ---------------------------------------------------------------------------

describe('DISMISS_UPDATE_ERROR', () => {
  it('clears the transient update error', () => {
    const prev = stateWith({ updateError: 'Something went wrong' });
    const next = appReducer(prev, { type: 'DISMISS_UPDATE_ERROR' });
    expect(next.updateError).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// WORK_REQUEST_SELECTED
// ---------------------------------------------------------------------------

describe('WORK_REQUEST_SELECTED', () => {
  it('sets selectedWorkRequestId and resets relatedItems with loading true', () => {
    const prev = stateWith({
      relatedItems: {
        data: [makeItem()],
        loading: false,
        error: 'something',
      },
      updateError: 'stale error',
    });
    const next = appReducer(prev, {
      type: 'WORK_REQUEST_SELECTED',
      payload: 'wr-99',
    });

    expect(next.selectedWorkRequestId).toBe('wr-99');
    expect(next.relatedItems).toEqual({
      data: [],
      loading: true,
      error: null,
    });
    expect(next.updateError).toBeNull();
  });

  it('preserves the relatedItemsByWorkRequest cache on selection change', () => {
    const cachedItems = [makeItem({ workRequestId: 'wr-1' })];
    const prev = stateWith({
      selectedWorkRequestId: 'wr-1',
      relatedItemsByWorkRequest: { 'wr-1': cachedItems },
      relatedItems: { data: cachedItems, loading: false, error: null },
    });
    const next = appReducer(prev, {
      type: 'WORK_REQUEST_SELECTED',
      payload: 'wr-99',
    });

    expect(next.selectedWorkRequestId).toBe('wr-99');
    expect(next.relatedItemsByWorkRequest['wr-1']).toEqual(cachedItems);
  });

  it('accepts null to deselect and sets loading false', () => {
    const prev = stateWith({ selectedWorkRequestId: 'wr-1' });
    const next = appReducer(prev, {
      type: 'WORK_REQUEST_SELECTED',
      payload: null,
    });

    expect(next.selectedWorkRequestId).toBeNull();
    expect(next.relatedItems.loading).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Invariant: invalid status transition rejected
// ---------------------------------------------------------------------------

describe('Invariant — self-transition rejected', () => {
  it('returns data unchanged and warns on self-transition', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const existing = makeItem({ status: 'todo' });
    const updated = { ...existing, status: 'todo' as const };

    const prev = stateWith({
      relatedItems: { data: [existing], loading: false, error: null },
      updatingRelatedItemIds: { 'ri-1': true },
    });
    const next = appReducer(prev, {
      type: 'UPDATE_RELATED_ITEM_STATUS_SUCCEEDED',
      payload: updated,
    });

    // Data unchanged
    expect(next.relatedItems.data[0].status).toBe('todo');
    // Updating flag cleared
    expect(next.updatingRelatedItemIds).not.toHaveProperty('ri-1');
    // console.warn called
    expect(warnSpy).toHaveBeenCalledWith(
      'Invalid transition rejected: todo → todo',
    );

    warnSpy.mockRestore();
  });

  it('accepts todo → done (any-to-any allowed)', () => {
    const existing = makeItem({ status: 'todo' });
    const updated = { ...existing, status: 'done' as const };

    const prev = stateWith({
      relatedItems: { data: [existing], loading: false, error: null },
    });
    const next = appReducer(prev, {
      type: 'UPDATE_RELATED_ITEM_STATUS_SUCCEEDED',
      payload: updated,
    });

    expect(next.relatedItems.data[0].status).toBe('done');
  });

  it('accepts todo → blocked (any-to-any allowed)', () => {
    const existing = makeItem({ status: 'todo' });
    const updated = { ...existing, status: 'blocked' as const };

    const prev = stateWith({
      relatedItems: { data: [existing], loading: false, error: null },
    });
    const next = appReducer(prev, {
      type: 'UPDATE_RELATED_ITEM_STATUS_SUCCEEDED',
      payload: updated,
    });

    expect(next.relatedItems.data[0].status).toBe('blocked');
  });
});

// ---------------------------------------------------------------------------
// Invariant: auto-unfinalize
// ---------------------------------------------------------------------------

describe('Invariant — auto-unfinalize on status change away from done', () => {
  it('clears isFinalized when a finalized item moves away from done', () => {
    const existing = makeItem({
      status: 'done',
      isFinalized: true,
    });
    // done → in_progress is valid (reopen)
    const updated: RelatedItem = {
      ...existing,
      status: 'in_progress',
      isFinalized: true, // API might still send true
    };

    const prev = stateWith({
      relatedItems: { data: [existing], loading: false, error: null },
    });
    const next = appReducer(prev, {
      type: 'UPDATE_RELATED_ITEM_STATUS_SUCCEEDED',
      payload: updated,
    });

    expect(next.relatedItems.data[0].status).toBe('in_progress');
    expect(next.relatedItems.data[0].isFinalized).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Invariant: single finalized per WorkRequest
// ---------------------------------------------------------------------------

describe('Invariant — single finalized per WorkRequest', () => {
  it('unfinalizes existing finalized item B when item A is finalized', () => {
    const itemA = makeItem({
      id: 'ri-A',
      workRequestId: 'wr-1',
      status: 'done',
      isFinalized: false,
    });
    const itemB = makeItem({
      id: 'ri-B',
      workRequestId: 'wr-1',
      status: 'done',
      isFinalized: true,
    });
    const itemC = makeItem({
      id: 'ri-C',
      workRequestId: 'wr-2', // different WR — should be unaffected
      status: 'done',
      isFinalized: true,
    });

    const updatedA: RelatedItem = { ...itemA, isFinalized: true };

    const prev = stateWith({
      relatedItems: {
        data: [itemA, itemB, itemC],
        loading: false,
        error: null,
      },
      updatingRelatedItemIds: { 'ri-A': true },
    });
    const next = appReducer(prev, {
      type: 'UPDATE_RELATED_ITEM_FINALIZATION_SUCCEEDED',
      payload: { updated: updatedA, workRequestId: 'wr-1' },
    });

    const dataMap = Object.fromEntries(
      next.relatedItems.data.map((ri) => [ri.id, ri]),
    );

    expect(dataMap['ri-A'].isFinalized).toBe(true);
    expect(dataMap['ri-B'].isFinalized).toBe(false); // unfinalized
    expect(dataMap['ri-C'].isFinalized).toBe(true); // other WR untouched
  });
});

// ---------------------------------------------------------------------------
// Invariant: finalization rejected when status ≠ done
// ---------------------------------------------------------------------------

describe('Invariant — finalization rejected when status ≠ done', () => {
  it('returns state unchanged and warns when finalizing a non-done item', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const existing = makeItem({
      id: 'ri-1',
      status: 'in_progress',
      isFinalized: false,
    });
    const updated: RelatedItem = { ...existing, isFinalized: true };

    const prev = stateWith({
      relatedItems: { data: [existing], loading: false, error: null },
      updatingRelatedItemIds: { 'ri-1': true },
    });
    const next = appReducer(prev, {
      type: 'UPDATE_RELATED_ITEM_FINALIZATION_SUCCEEDED',
      payload: { updated, workRequestId: 'wr-1' },
    });

    // Data unchanged
    expect(next.relatedItems.data[0].isFinalized).toBe(false);
    expect(next.relatedItems.data[0]).toEqual(existing);
    // Updating flag cleared
    expect(next.updatingRelatedItemIds).not.toHaveProperty('ri-1');
    // Warning issued
    expect(warnSpy).toHaveBeenCalledWith(
      'Finalization rejected: item status is not done.',
    );

    warnSpy.mockRestore();
  });
});

// ---------------------------------------------------------------------------
// Edge: replaceItem when item id not in list
// ---------------------------------------------------------------------------

describe('Edge — replaceItem when item id not in list', () => {
  it('leaves data unchanged when the updated item id does not exist', () => {
    const existing = makeItem({ id: 'ri-1', status: 'todo' });
    const ghost = makeItem({ id: 'ri-ghost', status: 'in_progress' });

    const prev = stateWith({
      relatedItems: { data: [existing], loading: false, error: null },
    });
    const next = appReducer(prev, {
      type: 'UPDATE_RELATED_ITEM_STATUS_SUCCEEDED',
      payload: ghost,
    });

    // The original item is still there untouched; ghost is not inserted
    expect(next.relatedItems.data).toHaveLength(1);
    expect(next.relatedItems.data[0].id).toBe('ri-1');
  });
});

// ---------------------------------------------------------------------------
// Edge: setUpdating(false) removes key from record
// ---------------------------------------------------------------------------

describe('Edge — setUpdating(false) removes key from record', () => {
  it('removes the key entirely rather than setting it to false', () => {
    const existing = makeItem({ status: 'todo' });
    const updated = { ...existing, status: 'in_progress' as const };

    const prev = stateWith({
      relatedItems: { data: [existing], loading: false, error: null },
      updatingRelatedItemIds: { 'ri-1': true, 'ri-other': true },
    });
    const next = appReducer(prev, {
      type: 'UPDATE_RELATED_ITEM_STATUS_SUCCEEDED',
      payload: updated,
    });

    expect(next.updatingRelatedItemIds).not.toHaveProperty('ri-1');
    expect('ri-1' in next.updatingRelatedItemIds).toBe(false);
    // Other entries preserved
    expect(next.updatingRelatedItemIds['ri-other']).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Edge: unknown action returns state unchanged
// ---------------------------------------------------------------------------

describe('Edge — unknown action returns state unchanged', () => {
  it('returns the same state reference for an unrecognized action type', () => {
    const prev = stateWith({ selectedWorkRequestId: 'wr-1' });
    // Cast to bypass the discriminated-union type check
    const next = appReducer(prev, {
      type: 'UNKNOWN_ACTION',
    } as unknown as AppAction);

    expect(next).toBe(prev); // referential equality
  });
});
