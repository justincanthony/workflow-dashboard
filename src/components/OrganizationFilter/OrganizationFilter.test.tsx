import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { Organization } from '../../domain/types';
import OrganizationFilter from './index';
import { OrganizationFilterTestIds as tid } from './OrganizationFilterTestIds';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

type Props = Parameters<typeof OrganizationFilter>[0];

const orgs: Organization[] = [
  { id: 'org-1', name: 'Acme Corp' },
  { id: 'org-2', name: 'Globex Inc' },
];

const defaultProps: Props = {
  organizations: orgs,
  selectedId: null,
  onChange: vi.fn(),
};

const renderFilter = (overrides: Partial<Props> = {}) => {
  const props: Props = { ...defaultProps, onChange: vi.fn(), ...overrides };
  const result = render(<OrganizationFilter {...props} />);
  return { ...result, props };
};

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

describe('rendering', () => {
  it('renders the select element', () => {
    renderFilter();
    expect(screen.getByTestId(tid.select)).toBeInTheDocument();
  });

  it('shows "All Organizations" as the displayed value when selectedId is null', () => {
    renderFilter({ selectedId: null });
    expect(screen.getByTestId(tid.select)).toHaveTextContent(
      'All Organizations',
    );
  });

  it('shows the selected org name when selectedId is set', () => {
    renderFilter({ selectedId: 'org-2' });
    expect(screen.getByTestId(tid.select)).toHaveTextContent('Globex Inc');
  });

  it('renders all org options in the dropdown', async () => {
    renderFilter();
    // Open the dropdown by clicking the select
    const select = screen.getByRole('combobox');
    await userEvent.click(select);

    const listbox = screen.getByRole('listbox');
    const options = within(listbox).getAllByRole('option');

    // "All Organizations" + 2 orgs = 3 options
    expect(options).toHaveLength(3);
    expect(options[0]).toHaveTextContent('All Organizations');
    expect(options[1]).toHaveTextContent('Acme Corp');
    expect(options[2]).toHaveTextContent('Globex Inc');
  });
});

// ---------------------------------------------------------------------------
// Interaction
// ---------------------------------------------------------------------------

describe('interaction', () => {
  it('calls onChange with org id when an org is selected', async () => {
    const { props } = renderFilter({ selectedId: null });
    const select = screen.getByRole('combobox');
    await userEvent.click(select);

    const option = screen.getByTestId(tid.option('org-1'));
    await userEvent.click(option);

    expect(props.onChange).toHaveBeenCalledWith('org-1');
  });

  it('calls onChange with null when "All Organizations" is selected', async () => {
    const { props } = renderFilter({ selectedId: 'org-1' });
    const select = screen.getByRole('combobox');
    await userEvent.click(select);

    const option = screen.getByTestId(tid.allOption);
    await userEvent.click(option);

    expect(props.onChange).toHaveBeenCalledWith(null);
  });
});

// ---------------------------------------------------------------------------
// Disabled state
// ---------------------------------------------------------------------------

describe('disabled state', () => {
  it('disables the select when disabled prop is true', () => {
    renderFilter({ disabled: true });
    const select = screen.getByRole('combobox');
    expect(select).toHaveAttribute('aria-disabled', 'true');
  });

  it('disables the select when loading prop is true', () => {
    renderFilter({ loading: true });
    const select = screen.getByRole('combobox');
    expect(select).toHaveAttribute('aria-disabled', 'true');
  });
});
