// @vitest-environment node
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';

import { db, delay, findOrThrow } from './mockDb';

// ---------------------------------------------------------------------------
// Seed Data Assertions
// ---------------------------------------------------------------------------

describe('db seed data', () => {
  it('contains exactly 2 Organizations', () => {
    expect(db.organizations).toHaveLength(2);
  });

  it('every Organization has required fields', () => {
    for (const org of db.organizations) {
      expect(org.id).toBeTruthy();
      expect(org.name).toBeTruthy();
    }
  });

  it('contains exactly 3 WorkRequests', () => {
    expect(db.workRequests).toHaveLength(3);
  });

  it('contains exactly 7 RelatedItems', () => {
    expect(db.relatedItems).toHaveLength(7);
  });

  it('every WorkRequest has required fields', () => {
    for (const wr of db.workRequests) {
      expect(wr.id).toBeTruthy();
      expect(wr.organizationId).toBeTruthy();
      expect(wr.organizationName).toBeTruthy();
      expect(wr.title).toBeTruthy();
      expect(wr.createdAt).toBeTruthy();
      expect(wr.updatedAt).toBeTruthy();
    }
  });

  it('every RelatedItem has required fields', () => {
    for (const ri of db.relatedItems) {
      expect(ri.id).toBeTruthy();
      expect(ri.workRequestId).toBeTruthy();
      expect(ri.title).toBeTruthy();
      expect(typeof ri.status).toBe('string');
      expect(typeof ri.isFinalized).toBe('boolean');
    }
  });

  it('RelatedItems reference existing WorkRequests', () => {
    const wrIds = new Set(db.workRequests.map((wr) => wr.id));
    for (const ri of db.relatedItems) {
      expect(wrIds.has(ri.workRequestId)).toBe(true);
    }
  });
});

// ---------------------------------------------------------------------------
// delay()
// ---------------------------------------------------------------------------

describe('delay', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('resolves after the specified timeout', async () => {
    let resolved = false;
    const promise = delay(500).then(() => {
      resolved = true;
    });

    // Not yet resolved
    expect(resolved).toBe(false);

    // Advance timers past the delay
    vi.advanceTimersByTime(500);
    await promise;

    expect(resolved).toBe(true);
  });

  it('uses default delay when called without arguments', async () => {
    let resolved = false;
    const promise = delay().then(() => {
      resolved = true;
    });

    // Default is 300ms — advance only 299ms, should not resolve
    vi.advanceTimersByTime(299);
    await Promise.resolve(); // flush microtasks
    expect(resolved).toBe(false);

    vi.advanceTimersByTime(1);
    await promise;
    expect(resolved).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// findOrThrow
// ---------------------------------------------------------------------------

describe('findOrThrow', () => {
  const collection = [
    { id: 'a', name: 'Alpha' },
    { id: 'b', name: 'Bravo' },
  ];

  it('returns the matching item when found', () => {
    const result = findOrThrow(collection, 'a', 'TestItem');
    expect(result).toEqual({ id: 'a', name: 'Alpha' });
  });

  it('throws with correct message when not found', () => {
    expect(() => findOrThrow(collection, 'z', 'TestItem')).toThrowError(
      'TestItem not found: z',
    );
  });
});
