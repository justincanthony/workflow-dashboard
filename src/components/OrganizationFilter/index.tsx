import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import type { SelectChangeEvent } from '@mui/material/Select';

import type { Organization } from '../../domain/types';
import { OrganizationFilterTestIds as tid } from './OrganizationFilterTestIds';

const ALL_ORGS_VALUE = '__all__';

type OrganizationFilterProps = {
  organizations: Organization[];
  selectedId: string | null;
  onChange: (id: string | null) => void;
  disabled?: boolean;
  loading?: boolean;
};

const OrganizationFilter = ({
  organizations,
  selectedId,
  onChange,
  disabled = false,
  loading = false,
}: OrganizationFilterProps) => {
  const handleChange = (event: SelectChangeEvent) => {
    const value = event.target.value;
    onChange(value === ALL_ORGS_VALUE ? null : value);
  };

  return (
    <FormControl fullWidth size="small" disabled={disabled || loading}>
      <InputLabel id="organization-filter-label">Organization</InputLabel>
      <Select
        labelId="organization-filter-label"
        value={selectedId ?? ALL_ORGS_VALUE}
        label="Organization"
        onChange={handleChange}
        data-testid={tid.select}
      >
        <MenuItem value={ALL_ORGS_VALUE} data-testid={tid.allOption}>
          All Organizations
        </MenuItem>
        {organizations.map((org) => (
          <MenuItem
            key={org.id}
            value={org.id}
            data-testid={tid.option(org.id)}
          >
            {org.name}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
};

export default OrganizationFilter;
