// ---------------------------------------------------------------------------
// Domain Types — Single source of truth for the entire application.
// ---------------------------------------------------------------------------

// --- Identifiers (type aliases for clarity) ----------

export type OrganizationId = string;
export type WorkRequestId = string;
export type RelatedItemId = string;

// --- Related Item Status --------------------------------------------------

export type RelatedItemStatus = 'todo' | 'in_progress' | 'blocked' | 'done';

// --- Entities -------------------------------------------------------------

export type Organization = {
  id: OrganizationId;
  name: string;
};

export type WorkRequest = {
  id: WorkRequestId;
  organizationId: OrganizationId;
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

// --- Async helper ---------------------------------------------------------

export type RequestState<T> = {
  data: T;
  loading: boolean;
  error: string | null;
};
