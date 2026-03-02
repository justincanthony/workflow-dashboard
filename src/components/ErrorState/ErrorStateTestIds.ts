// ---------------------------------------------------------------------------
// ErrorState — Test IDs
// ---------------------------------------------------------------------------
// Centralised data-testid constants for the ErrorState component.
// Consumed by both the component and its test file to avoid magic strings.
// ---------------------------------------------------------------------------

export const ErrorStateTestIds = {
  root: 'error-state',
  icon: 'error-state-icon',
  message: 'error-state-message',
  retryButton: 'error-state-retry-button',
} as const;
