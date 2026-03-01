// @vitest-environment node
import { describe, it, expect } from 'vitest';

import type { RelatedItemStatus } from './types';
import { statusChipColor } from './types';

const ALL_STATUSES: RelatedItemStatus[] = [
  'todo',
  'in_progress',
  'blocked',
  'done',
];

const HEX_COLOR_RE = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

describe('statusChipColor', () => {
  it('covers exactly the 4 known statuses', () => {
    expect(Object.keys(statusChipColor).sort()).toEqual(
      [...ALL_STATUSES].sort(),
    );
  });

  it.each(ALL_STATUSES)(
    '"%s" maps to a valid hex color string',
    (status) => {
      expect(statusChipColor[status]).toMatch(HEX_COLOR_RE);
    },
  );
});
