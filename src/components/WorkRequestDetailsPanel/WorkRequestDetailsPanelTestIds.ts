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
  header: 'work-request-details-header',
  backButton: 'work-request-details-back-button',
  kanbanBoard: 'work-request-details-kanban-board',
} as const;
