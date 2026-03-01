// ---------------------------------------------------------------------------
// WorkRequestDetailsPanel — Test IDs
// ---------------------------------------------------------------------------
// Centralised data-testid constants for the WorkRequestDetailsPanel component.
// Consumed by both the component and its test file to avoid magic strings.
// ---------------------------------------------------------------------------

export const WorkRequestDetailsPanelTestIds = {
  root: 'work-request-details-panel',
  emptyState: 'work-request-details-empty',
  loading: 'work-request-details-loading',
  errorMessage: 'work-request-details-error-message',
  retryButton: 'work-request-details-retry-button',
  emptyItems: 'work-request-details-empty-items',
  header: 'work-request-details-header',
  divider: 'work-request-details-divider',
  itemList: 'work-request-details-item-list',
} as const;
