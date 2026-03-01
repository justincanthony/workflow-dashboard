// @vitest-environment node
import { describe, it, expect } from 'vitest';

import type { RelatedItem, RelatedItemStatus } from './types';
import {
  statusMeta,
  statusTransitions,
  isValidTransition,
  canFinalize,
  canUnfinalize,
  requiresAttention,
} from './rules';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const ALL_STATUSES: RelatedItemStatus[] = [
  'todo',
  'in_progress',
  'blocked',
  'done',
];

const makeItem = (
  overrides: Partial<RelatedItem> = {},
): RelatedItem => ({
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
// statusTransitions
// ---------------------------------------------------------------------------

describe('statusTransitions', () => {
  it('covers exactly the 4 known statuses', () => {
    expect(Object.keys(statusTransitions).sort()).toEqual(
      [...ALL_STATUSES].sort(),
    );
  });

  it('todo → [in_progress]', () => {
    expect(statusTransitions.todo).toEqual(['in_progress']);
  });

  it('in_progress → [blocked, done]', () => {
    expect(statusTransitions.in_progress).toEqual(['blocked', 'done']);
  });

  it('blocked → [in_progress]', () => {
    expect(statusTransitions.blocked).toEqual(['in_progress']);
  });

  it('done → [in_progress] (reopen)', () => {
    expect(statusTransitions.done).toEqual(['in_progress']);
  });
});

// ---------------------------------------------------------------------------
// isValidTransition — exhaustive 4×4 matrix
// ---------------------------------------------------------------------------

describe('isValidTransition', () => {
  // Build an explicit expected-result map for every (from, to) pair.
  const expected: Record<string, boolean> = {
    'todo→todo': false,
    'todo→in_progress': true,
    'todo→blocked': false,
    'todo→done': false,

    'in_progress→todo': false,
    'in_progress→in_progress': false,
    'in_progress→blocked': true,
    'in_progress→done': true,

    'blocked→todo': false,
    'blocked→in_progress': true,
    'blocked→blocked': false,
    'blocked→done': false,

    'done→todo': false,
    'done→in_progress': true,
    'done→blocked': false,
    'done→done': false,
  };

  const pairs = ALL_STATUSES.flatMap((from) =>
    ALL_STATUSES.map((to) => ({ from, to, key: `${from}→${to}` })),
  );

  it.each(pairs)(
    '$from → $to should be $key',
    ({ from, to, key }) => {
      expect(isValidTransition(from, to)).toBe(expected[key]);
    },
  );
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
    expect(
      canUnfinalize(makeItem({ status: 'done', isFinalized: true })),
    ).toBe(true);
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
  it.each<[RelatedItemStatus, boolean]>([
    ['todo', true],
    ['in_progress', true],
    ['blocked', true],
    ['done', false],
  ])('status "%s" → %s', (status, expected) => {
    expect(requiresAttention(makeItem({ status }))).toBe(expected);
  });
});
