// @vitest-environment node
import { describe, expect, it } from 'vitest';

import type { RelatedItemStatus } from './types';
import { RELATED_ITEM_STATUSES, statusChipColor } from './types';

const ALL_STATUSES: RelatedItemStatus[] = [
  'todo',
  'in_progress',
  'blocked',
  'done',
];

const HEX_COLOR_RE = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

describe('statusChipColor', () => {
  it('statusChipColor has entries for all statuses', () => {
    expect(Object.keys(statusChipColor).sort()).toEqual(
      [...ALL_STATUSES].sort(),
    );
  });

  it.each(ALL_STATUSES)('"%s" maps to a valid hex color string', (status) => {
    expect(statusChipColor[status]).toMatch(HEX_COLOR_RE);
  });
});

describe('RELATED_ITEM_STATUSES', () => {
  it('contains exactly the 4 known statuses in display order', () => {
    expect(RELATED_ITEM_STATUSES).toEqual([
      'todo',
      'in_progress',
      'blocked',
      'done',
    ]);
  });

  it('has the same members as the statusChipColor keys', () => {
    expect([...RELATED_ITEM_STATUSES].sort()).toEqual(
      Object.keys(statusChipColor).sort(),
    );
  });
});
