// ---------------------------------------------------------------------------
// WorkRequestListItem — Test IDs
// ---------------------------------------------------------------------------
// Centralised data-testid constants for the WorkRequestListItem component.
// Consumed by both the component and its test file to avoid magic strings.
// ---------------------------------------------------------------------------

export const WorkRequestListItemTestIds = {
  root: 'work-request-list-item',
  title: 'work-request-list-item-title',
  subtitle: 'work-request-list-item-subtitle',
  chipsContainer: 'work-request-list-item-chips',
  chip: (label: string) => `work-request-list-item-chip-${label}`,
} as const;
