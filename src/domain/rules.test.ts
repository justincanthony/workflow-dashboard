// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  canFinalize,
  canUnfinalize,
  isValidTransition,
  requiresAttention,
  statusMeta,
} from './rules';
import type { RelatedItem, RelatedItemStatus } from './types';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const ALL_STATUSES: RelatedItemStatus[] = [
  'todo',
  'in_progress',
  'blocked',
  'done',
];

const makeItem = (overrides: Partial<RelatedItem> = {}): RelatedItem => ({
  id: '1',
  workRequestId: 'wr-1',
  title: 'Test item',
  status: 'todo',
  isFinalized: false,
  ...overrides,
});

// ---------------------------------------------------------------------------
// statusMeta
// ---------------------------------------------------------------------------

describe('statusMeta', () => {
  it.each(ALL_STATUSES)('has a non-empty label string for "%s"', (status) => {
    expect(statusMeta[status]).toBeDefined();
    expect(typeof statusMeta[status].label).toBe('string');
    expect(statusMeta[status].label.length).toBeGreaterThan(0);
  });

  it('covers exactly the 4 known statuses', () => {
    expect(Object.keys(statusMeta).sort()).toEqual([...ALL_STATUSES].sort());
  });
});

// ---------------------------------------------------------------------------
// isValidTransition — any-to-any (except self)
// ---------------------------------------------------------------------------

describe('isValidTransition', () => {
  const pairs = ALL_STATUSES.flatMap((from) =>
    ALL_STATUSES.map((to) => ({ from, to })),
  );

  it.each(pairs)('$from → $to is valid when from ≠ to', ({ from, to }) => {
    const expected = from !== to;
    expect(isValidTransition(from, to)).toBe(expected);
  });
});

// ---------------------------------------------------------------------------
// canFinalize
// ---------------------------------------------------------------------------

describe('canFinalize', () => {
  it('returns true when status is done and not finalized', () => {
    expect(canFinalize(makeItem({ status: 'done', isFinalized: false }))).toBe(
      true,
    );
  });

  it('returns false when status is not done', () => {
    expect(
      canFinalize(makeItem({ status: 'in_progress', isFinalized: false })),
    ).toBe(false);
  });

  it('returns false when already finalized', () => {
    expect(canFinalize(makeItem({ status: 'done', isFinalized: true }))).toBe(
      false,
    );
  });
});

// ---------------------------------------------------------------------------
// canUnfinalize
// ---------------------------------------------------------------------------

describe('canUnfinalize', () => {
  it('returns true when item is finalized', () => {
    expect(canUnfinalize(makeItem({ status: 'done', isFinalized: true }))).toBe(
      true,
    );
  });

  it('returns false when item is not finalized', () => {
    expect(
      canUnfinalize(makeItem({ status: 'done', isFinalized: false })),
    ).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// requiresAttention
// ---------------------------------------------------------------------------

describe('requiresAttention', () => {
  it('returns true for a done, non-finalized item', () => {
    expect(
      requiresAttention(makeItem({ status: 'done', isFinalized: false })),
    ).toBe(true);
  });

  it('returns false for a done, finalized item', () => {
    expect(
      requiresAttention(makeItem({ status: 'done', isFinalized: true })),
    ).toBe(false);
  });

  it.each<RelatedItemStatus>(['todo', 'in_progress', 'blocked'])(
    'returns false for status "%s" regardless of finalization',
    (status) => {
      expect(requiresAttention(makeItem({ status }))).toBe(false);
      expect(
        requiresAttention(makeItem({ status, isFinalized: false })),
      ).toBe(false);
    },
  );
});
