// ---------------------------------------------------------------------------
// KanbanColumn — Test IDs
// ---------------------------------------------------------------------------
// Centralised data-testid constants for the KanbanColumn component.
// Consumed by both the component and its test file to avoid magic strings.
// ---------------------------------------------------------------------------

export const KanbanColumnTestIds = {
  column: (status: string) => `kanban-column-${status}`,
  header: (status: string) => `kanban-column-header-${status}`,
  count: (status: string) => `kanban-column-count-${status}`,
  empty: (status: string) => `kanban-column-empty-${status}`,
  cardList: (status: string) => `kanban-column-cards-${status}`,
} as const;
