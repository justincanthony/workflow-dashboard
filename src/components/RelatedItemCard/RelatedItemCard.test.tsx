import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { statusMeta } from '../../domain/rules';
import type { RelatedItem, RelatedItemStatus } from '../../domain/types';
import RelatedItemCard from './index';
import { RelatedItemCardTestIds as tid } from './RelatedItemCardTestIds';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const makeItem = (overrides: Partial<RelatedItem> = {}): RelatedItem => ({
  id: 'ri-1',
  workRequestId: 'wr-1',
  title: 'Fix login bug',
  status: 'todo',
  isFinalized: false,
  ...overrides,
});

type PartialProps = Partial<
  Omit<Parameters<typeof RelatedItemCard>[0], 'item'> & {
    item: Partial<RelatedItem>;
  }
>;

const renderCard = (overrides: PartialProps = {}) => {
  const { item: itemOverrides, ...restOverrides } = overrides;

  const props = {
    item: makeItem(itemOverrides),
    allowedTransitions: [] as RelatedItemStatus[],
    canFinalize: false,
    canUnfinalize: false,
    requiresAttention: false,
    isUpdating: false,
    onStatusChange: vi.fn(),
    onFinalizeToggle: vi.fn(),
    ...restOverrides,
  };

  const result = render(<RelatedItemCard {...props} />);
  return { ...result, props };
};

// ---------------------------------------------------------------------------
// Title
// ---------------------------------------------------------------------------

describe('title', () => {
  it('renders the item title', () => {
    renderCard({ item: { title: 'Deploy v2' } });
    expect(screen.getByTestId(tid.title)).toHaveTextContent('Deploy v2');
  });
});

// ---------------------------------------------------------------------------
// Description
// ---------------------------------------------------------------------------

describe('description', () => {
  it('renders description when present', () => {
    renderCard({ item: { description: 'Some detail' } });
    expect(screen.getByTestId(tid.description)).toHaveTextContent(
      'Some detail',
    );
  });

  it('does not render description when absent', () => {
    renderCard();
    expect(screen.queryByTestId(tid.description)).not.toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// Status chip
// ---------------------------------------------------------------------------

describe('status chip', () => {
  const statuses: RelatedItemStatus[] = [
    'todo',
    'in_progress',
    'blocked',
    'done',
  ];

  it.each(statuses)('shows the correct label for status "%s"', (status) => {
    renderCard({ item: { status } });
    expect(screen.getByTestId(tid.statusChip)).toHaveTextContent(
      statusMeta[status].label,
    );
  });
});

// ---------------------------------------------------------------------------
// Attention icon
// ---------------------------------------------------------------------------

describe('attention icon', () => {
  it('shows when requiresAttention is true', () => {
    renderCard({ requiresAttention: true });
    expect(screen.getByTestId(tid.attentionIcon)).toBeInTheDocument();
  });

  it('hidden when requiresAttention is false', () => {
    renderCard({ requiresAttention: false });
    expect(screen.queryByTestId(tid.attentionIcon)).not.toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// Finalized icon
// ---------------------------------------------------------------------------

describe('finalized icon', () => {
  it('shows when item.isFinalized is true', () => {
    renderCard({ item: { isFinalized: true } });
    expect(screen.getByTestId(tid.finalizedIcon)).toBeInTheDocument();
  });

  it('hidden when item.isFinalized is false', () => {
    renderCard({ item: { isFinalized: false } });
    expect(screen.queryByTestId(tid.finalizedIcon)).not.toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// Transition chips
// ---------------------------------------------------------------------------

describe('transition chips', () => {
  it('renders a chip for each allowed transition', () => {
    renderCard({ allowedTransitions: ['in_progress', 'blocked'] });

    expect(
      screen.getByTestId(tid.transitionChip('in_progress')),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId(tid.transitionChip('blocked')),
    ).toBeInTheDocument();
  });

  it('renders no transition chips when none are allowed', () => {
    renderCard({ allowedTransitions: [] });

    expect(
      screen.queryByTestId(tid.transitionChip('in_progress')),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId(tid.transitionChip('done')),
    ).not.toBeInTheDocument();
  });

  it('calls onStatusChange with the target status on click', async () => {
    const user = userEvent.setup();
    const { props } = renderCard({ allowedTransitions: ['in_progress'] });

    await user.click(screen.getByTestId(tid.transitionChip('in_progress')));

    expect(props.onStatusChange).toHaveBeenCalledTimes(1);
    expect(props.onStatusChange).toHaveBeenCalledWith('in_progress');
  });
});

// ---------------------------------------------------------------------------
// Finalize / Unfinalize chip
// ---------------------------------------------------------------------------

describe('finalize chip', () => {
  it('shows "Finalize" label when canFinalize is true', () => {
    renderCard({ canFinalize: true });
    const chip = screen.getByTestId(tid.finalizeChip);
    expect(chip).toHaveTextContent('Finalize');
  });

  it('shows "Unfinalize" label when canUnfinalize is true', () => {
    renderCard({ canUnfinalize: true });
    const chip = screen.getByTestId(tid.finalizeChip);
    expect(chip).toHaveTextContent('Unfinalize');
  });

  it('hidden when both canFinalize and canUnfinalize are false', () => {
    renderCard({ canFinalize: false, canUnfinalize: false });
    expect(screen.queryByTestId(tid.finalizeChip)).not.toBeInTheDocument();
  });

  it('calls onFinalizeToggle on click', async () => {
    const user = userEvent.setup();
    const { props } = renderCard({ canFinalize: true });

    await user.click(screen.getByTestId(tid.finalizeChip));

    expect(props.onFinalizeToggle).toHaveBeenCalledTimes(1);
  });
});

// ---------------------------------------------------------------------------
// Updating state (isUpdating)
// ---------------------------------------------------------------------------

describe('updating state', () => {
  it('shows progress bar when isUpdating is true', () => {
    renderCard({ isUpdating: true });
    expect(screen.getByTestId(tid.progressBar)).toBeInTheDocument();
  });

  it('hides progress bar when isUpdating is false', () => {
    renderCard({ isUpdating: false });
    expect(screen.queryByTestId(tid.progressBar)).not.toBeInTheDocument();
  });

  it('reduces card opacity when isUpdating is true', () => {
    renderCard({ isUpdating: true });
    const card = screen.getByTestId(tid.card);
    expect(card).toHaveStyle({ opacity: '0.6' });
  });

  it('disables transition chips when isUpdating is true', () => {
    renderCard({
      isUpdating: true,
      allowedTransitions: ['in_progress'],
    });

    const chip = screen.getByTestId(tid.transitionChip('in_progress'));
    expect(chip).toHaveAttribute('aria-disabled', 'true');
  });

  it('disables finalize chip when isUpdating is true', () => {
    renderCard({ isUpdating: true, canFinalize: true });

    const chip = screen.getByTestId(tid.finalizeChip);
    expect(chip).toHaveAttribute('aria-disabled', 'true');
  });
});

// ---------------------------------------------------------------------------
// CardActions visibility
// ---------------------------------------------------------------------------

describe('card actions section', () => {
  it('does not render actions row when no transitions and no finalize action', () => {
    renderCard({
      allowedTransitions: [],
      canFinalize: false,
      canUnfinalize: false,
    });

    // Neither transition chips nor finalize chip should appear
    expect(screen.queryByTestId(tid.finalizeChip)).not.toBeInTheDocument();
    expect(
      screen.queryByTestId(tid.transitionChip('in_progress')),
    ).not.toBeInTheDocument();
  });
});
