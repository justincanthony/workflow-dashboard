export const OrganizationFilterTestIds = {
  select: 'organization-filter-select',
  option: (orgId: string) => `organization-filter-option-${orgId}`,
  allOption: 'organization-filter-option-all',
} as const;
