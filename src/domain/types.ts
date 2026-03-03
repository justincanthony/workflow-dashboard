// ---------------------------------------------------------------------------
// Domain Types — Single source of truth for the entire application.
// ---------------------------------------------------------------------------

// --- Identifiers (type aliases for clarity) ----------

export type OrganizationId = string;
export type WorkRequestId = string;
export type RelatedItemId = string;

// --- Related Item Status --------------------------------------------------

export type RelatedItemStatus = 'todo' | 'in_progress' | 'blocked' | 'done';

/** Ordered tuple of all statuses — single iteration source for column ordering. */
export const RELATED_ITEM_STATUSES: readonly RelatedItemStatus[] = [
  'todo',
  'in_progress',
  'blocked',
  'done',
] as const;

// --- Entities -------------------------------------------------------------

export type Organization = {
  id: OrganizationId;
  name: string;
};

export type WorkRequest = {
  id: WorkRequestId;
  organizationId: OrganizationId;
  organizationName: string;
  title: string;
  description?: string;
  createdAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
};

export type RelatedItem = {
  id: RelatedItemId;
  workRequestId: WorkRequestId;
  title: string;
  description?: string;
  status: RelatedItemStatus;
  isFinalized: boolean;
};

// --- Status Chip Colors ---------------------------------------------------

export const statusChipColor: Record<RelatedItemStatus, string> = {
  done: '#2e7d32',
  in_progress: '#7b1fa2',
  blocked: '#d32f2f',
  todo: '#1565c0',
};

// --- Async helper ---------------------------------------------------------

export type RequestState<T> = {
  data: T;
  loading: boolean;
  error: string | null;
};
