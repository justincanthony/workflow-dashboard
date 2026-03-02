// ---------------------------------------------------------------------------
// WorkRequestsPanel — Test IDs
// ---------------------------------------------------------------------------
// Centralised data-testid constants for the WorkRequestsPanel component.
// Consumed by both the component and its test file to avoid magic strings.
// ---------------------------------------------------------------------------

export const WorkRequestsPanelTestIds = {
  root: 'work-requests-panel',
  header: 'work-requests-panel-header',
  loading: 'work-requests-panel-loading',
  errorMessage: 'work-requests-panel-error',
  emptyMessage: 'work-requests-panel-empty',
  retryButton: 'work-requests-panel-retry',
  list: 'work-requests-panel-list',
} as const;
