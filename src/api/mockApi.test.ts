// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { normalizeOrganization, normalizeRelatedItem, normalizeWorkRequest } from './mockApi';

// ---------------------------------------------------------------------------
// normalizeWorkRequest
// ---------------------------------------------------------------------------

describe('normalizeWorkRequest', () => {
  it('returns defaults for null input', () => {
    const result = normalizeWorkRequest(null);

    expect(result).toEqual({
      id: '',
      organizationId: '',
      organizationName: '',
      title: '',
      description: undefined,
      createdAt: '',
      updatedAt: '',
    });
  });

  it('returns defaults for undefined input', () => {
    const result = normalizeWorkRequest(undefined);

    expect(result).toEqual({
      id: '',
      organizationId: '',
      organizationName: '',
      title: '',
      description: undefined,
      createdAt: '',
      updatedAt: '',
    });
  });

  it('returns defaults for an empty object', () => {
    const result = normalizeWorkRequest({});

    expect(result.id).toBe('');
    expect(result.organizationId).toBe('');
    expect(result.organizationName).toBe('');
    expect(result.title).toBe('');
    expect(result.description).toBeUndefined();
    expect(result.createdAt).toBe('');
    expect(result.updatedAt).toBe('');
  });

  it('retains present fields and defaults missing ones', () => {
    const result = normalizeWorkRequest({
      id: 'wr-1',
      title: 'My request',
    });

    expect(result.id).toBe('wr-1');
    expect(result.title).toBe('My request');
    expect(result.organizationId).toBe('');
    expect(result.organizationName).toBe('');
    expect(result.createdAt).toBe('');
    expect(result.updatedAt).toBe('');
  });

  it('round-trips a complete valid input', () => {
    const full = {
      id: 'wr-1',
      organizationId: 'org-1',
      organizationName: 'Acme',
      title: 'Full WR',
      description: 'A description',
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-02T00:00:00Z',
    };
    const result = normalizeWorkRequest(full);

    expect(result).toEqual(full);
  });

  it('returns defaults for non-object input (number)', () => {
    const result = normalizeWorkRequest(42);

    expect(result.id).toBe('');
    expect(result.title).toBe('');
  });

  it('returns defaults for non-object input (string)', () => {
    const result = normalizeWorkRequest('garbage');

    expect(result.id).toBe('');
    expect(result.title).toBe('');
  });

  it('returns defaults for non-object input (array)', () => {
    const result = normalizeWorkRequest([1, 2, 3]);

    expect(result.id).toBe('');
    expect(result.title).toBe('');
  });

  it('leaves description undefined when not provided', () => {
    const result = normalizeWorkRequest({ id: 'wr-1' });

    expect(result.description).toBeUndefined();
  });

  it('preserves description when explicitly provided', () => {
    const result = normalizeWorkRequest({
      id: 'wr-1',
      description: 'some notes',
    });

    expect(result.description).toBe('some notes');
  });
});

// ---------------------------------------------------------------------------
// normalizeRelatedItem
// ---------------------------------------------------------------------------

describe('normalizeRelatedItem', () => {
  it('returns defaults for null input', () => {
    const result = normalizeRelatedItem(null);

    expect(result).toEqual({
      id: '',
      workRequestId: '',
      title: '',
      description: undefined,
      status: 'todo',
      isFinalized: false,
    });
  });

  it('returns defaults for undefined input', () => {
    const result = normalizeRelatedItem(undefined);

    expect(result).toEqual({
      id: '',
      workRequestId: '',
      title: '',
      description: undefined,
      status: 'todo',
      isFinalized: false,
    });
  });

  it('returns defaults for an empty object', () => {
    const result = normalizeRelatedItem({});

    expect(result.id).toBe('');
    expect(result.workRequestId).toBe('');
    expect(result.title).toBe('');
    expect(result.description).toBeUndefined();
    expect(result.status).toBe('todo');
    expect(result.isFinalized).toBe(false);
  });

  it('retains present fields and defaults missing ones', () => {
    const result = normalizeRelatedItem({
      id: 'ri-1',
      status: 'done',
    });

    expect(result.id).toBe('ri-1');
    expect(result.status).toBe('done');
    expect(result.workRequestId).toBe('');
    expect(result.title).toBe('');
    expect(result.isFinalized).toBe(false);
  });

  it('round-trips a complete valid input', () => {
    const full = {
      id: 'ri-1',
      workRequestId: 'wr-1',
      title: 'Full item',
      description: 'Details here',
      status: 'in_progress' as const,
      isFinalized: false,
    };
    const result = normalizeRelatedItem(full);

    expect(result).toEqual(full);
  });

  it('returns defaults for non-object input (number)', () => {
    const result = normalizeRelatedItem(99);

    expect(result.id).toBe('');
    expect(result.status).toBe('todo');
    expect(result.isFinalized).toBe(false);
  });

  it('returns defaults for non-object input (string)', () => {
    const result = normalizeRelatedItem('garbage');

    expect(result.id).toBe('');
    expect(result.status).toBe('todo');
  });

  it('returns defaults for non-object input (array)', () => {
    const result = normalizeRelatedItem([1, 2, 3]);

    expect(result.id).toBe('');
    expect(result.isFinalized).toBe(false);
  });

  it('defaults status to todo when not provided', () => {
    const result = normalizeRelatedItem({ id: 'ri-1' });

    expect(result.status).toBe('todo');
  });

  it('defaults isFinalized to false when not provided', () => {
    const result = normalizeRelatedItem({ id: 'ri-1' });

    expect(result.isFinalized).toBe(false);
  });

  it('leaves description undefined when not provided', () => {
    const result = normalizeRelatedItem({ id: 'ri-1' });

    expect(result.description).toBeUndefined();
  });

  it('preserves description when explicitly provided', () => {
    const result = normalizeRelatedItem({
      id: 'ri-1',
      description: 'item notes',
    });

    expect(result.description).toBe('item notes');
  });
});

// ---------------------------------------------------------------------------
// normalizeOrganization
// ---------------------------------------------------------------------------

describe('normalizeOrganization', () => {
  it('returns defaults for null input', () => {
    const result = normalizeOrganization(null);

    expect(result).toEqual({ id: '', name: '' });
  });

  it('returns defaults for undefined input', () => {
    const result = normalizeOrganization(undefined);

    expect(result).toEqual({ id: '', name: '' });
  });

  it('returns defaults for an empty object', () => {
    const result = normalizeOrganization({});

    expect(result.id).toBe('');
    expect(result.name).toBe('');
  });

  it('retains present fields and defaults missing ones', () => {
    const result = normalizeOrganization({ id: 'org-1' });

    expect(result.id).toBe('org-1');
    expect(result.name).toBe('');
  });

  it('round-trips a complete valid input', () => {
    const full = { id: 'org-1', name: 'Acme Corp' };
    const result = normalizeOrganization(full);

    expect(result).toEqual(full);
  });

  it('returns defaults for non-object input (number)', () => {
    const result = normalizeOrganization(42);

    expect(result.id).toBe('');
    expect(result.name).toBe('');
  });

  it('returns defaults for non-object input (string)', () => {
    const result = normalizeOrganization('garbage');

    expect(result.id).toBe('');
    expect(result.name).toBe('');
  });

  it('returns defaults for non-object input (array)', () => {
    const result = normalizeOrganization([1, 2, 3]);

    expect(result.id).toBe('');
    expect(result.name).toBe('');
  });
});
