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
  attentionIcon: 'related-item-attention-icon',
  finalizedIcon: 'related-item-finalized-icon',
  progressBar: 'related-item-progress',
  kebabButton: 'related-item-kebab-button',
  kebabMenu: 'related-item-kebab-menu',
  kebabMenuItem: (status: string) => `related-item-kebab-${status}`,
  finalizeButton: 'related-item-finalize-button',
} as const;
