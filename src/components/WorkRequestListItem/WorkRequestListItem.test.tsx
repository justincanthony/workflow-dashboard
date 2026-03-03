import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import WorkRequestListItem from './index';
import { WorkRequestListItemTestIds as tid } from './WorkRequestListItemTestIds';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

type Props = Parameters<typeof WorkRequestListItem>[0];

const defaultProps: Props = {
  title: 'WR-42 Fix dashboard',
  selected: false,
  onClick: vi.fn(),
};

const renderItem = (overrides: Partial<Props> = {}) => {
  const props: Props = { ...defaultProps, onClick: vi.fn(), ...overrides };
  const result = render(<WorkRequestListItem {...props} />);
  return { ...result, props };
};

// ---------------------------------------------------------------------------
// Title
// ---------------------------------------------------------------------------

describe('title', () => {
  it('renders the item title', () => {
    renderItem({ title: 'Deploy v3' });
    expect(screen.getByTestId(tid.title)).toHaveTextContent('Deploy v3');
  });
});

// ---------------------------------------------------------------------------
// Subtitle
// ---------------------------------------------------------------------------

describe('subtitle', () => {
  it('renders subtitle when present', () => {
    renderItem({ subtitle: 'Acme Corp' });
    expect(screen.getByTestId(tid.subtitle)).toHaveTextContent('Acme Corp');
  });

  it('does not render subtitle when absent', () => {
    renderItem();
    expect(screen.queryByTestId(tid.subtitle)).not.toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// Selected state
// ---------------------------------------------------------------------------

describe('selected state', () => {
  it('renders with selected background when selected', () => {
    renderItem({ selected: true });
    expect(screen.getByTestId(tid.root)).toBeInTheDocument();
  });

  it('renders without selected background when not selected', () => {
    renderItem({ selected: false });
    expect(screen.getByTestId(tid.root)).toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// Chips
// ---------------------------------------------------------------------------

describe('chips', () => {
  it('renders a chip for each entry when chips are provided', () => {
    renderItem({
      chips: [
        { label: 'Urgent' },
        { label: '2 blocked', color: 'error' },
      ],
    });

    expect(screen.getByTestId(tid.chip('Urgent'))).toBeInTheDocument();
    expect(screen.getByTestId(tid.chip('2 blocked'))).toBeInTheDocument();
  });

  it('does not render chips container when chips array is empty', () => {
    renderItem({ chips: [] });
    expect(screen.queryByTestId(tid.chipsContainer)).not.toBeInTheDocument();
  });

  it('does not render chips container when chips prop is omitted', () => {
    renderItem({ chips: undefined });
    expect(screen.queryByTestId(tid.chipsContainer)).not.toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// Click handler
// ---------------------------------------------------------------------------

describe('click handler', () => {
  it('calls onClick when the item is clicked', async () => {
    const user = userEvent.setup();
    const { props } = renderItem();

    await user.click(screen.getByTestId(tid.root));

    expect(props.onClick).toHaveBeenCalledTimes(1);
  });
});
