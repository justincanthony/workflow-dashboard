// ---------------------------------------------------------------------------
// RelatedItemCard — Test IDs
// ---------------------------------------------------------------------------
// Centralised data-testid constants for the RelatedItemCard component.
// Consumed by both the component and its test file to avoid magic strings.
// ---------------------------------------------------------------------------

export const RelatedItemCardTestIds = {
  card: 'related-item-card',
  title: 'related-item-title',
  description: 'related-item-description',
  statusChip: 'related-item-status-chip',
  attentionIcon: 'related-item-attention-icon',
  finalizedIcon: 'related-item-finalized-icon',
  progressBar: 'related-item-progress',
  transitionChip: (status: string) => `related-item-transition-${status}`,
  finalizeChip: 'related-item-finalize-chip',
} as const;
