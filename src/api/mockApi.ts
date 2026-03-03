// ---------------------------------------------------------------------------
// Mock API — Async functions that read/write the in-memory mock DB.
// All responses are normalized before being returned to callers.
// ---------------------------------------------------------------------------

import type {
  Organization,
  RelatedItem,
  RelatedItemId,
  RelatedItemStatus,
  WorkRequest,
  WorkRequestId,
} from '../domain/types';
import { db, delay, findOrThrow } from './mockDb';

/**
 * DEV-ONLY — Manual QA knob for simulating API failures.
 *
 * Flip any flag to `true` to make the corresponding mock-API call reject
 * with a network-style error. Useful for visually verifying loading states,
 * error banners, and snackbar behaviour during local development.
 *
 * **Not used in automated tests.** Test suites mock the entire `mockApi`
 * module via `vi.mock`, so these flags have no effect during `vitest run`.
 */
const SIMULATE_ERRORS = {
  // DEV-ONLY
  getOrganizations: false,
  getWorkRequests: false,
  getAllRelatedItems: false,
  fetchRelatedItems: false,
  updateRelatedItemStatus: false,
  updateRelatedItemFinalization: false,
};

// --- Normalizers (defensive boundary) -------------------------------------

export const normalizeWorkRequest = (data: unknown): WorkRequest => {
  const w = data as Partial<WorkRequest> | undefined;
  return {
    id: w?.id ?? '',
    organizationId: w?.organizationId ?? '',
    organizationName: w?.organizationName ?? '',
    title: w?.title ?? '',
    description: w?.description,
    createdAt: w?.createdAt ?? '',
    updatedAt: w?.updatedAt ?? '',
  };
};

export const normalizeRelatedItem = (data: unknown): RelatedItem => {
  const r = data as Partial<RelatedItem> | undefined;
  return {
    id: r?.id ?? '',
    workRequestId: r?.workRequestId ?? '',
    title: r?.title ?? '',
    description: r?.description,
    status: r?.status ?? 'todo',
    isFinalized: r?.isFinalized ?? false,
  };
};

// --- Organizations --------------------------------------------------------

export const normalizeOrganization = (data: unknown): Organization => {
  const o = data as Partial<Organization> | undefined;
  return {
    id: o?.id ?? '',
    name: o?.name ?? '',
  };
};

export const getOrganizations = async (): Promise<Organization[]> => {
  await delay();
  if (SIMULATE_ERRORS.getOrganizations)
    throw new Error('Simulated: failed to load organizations');
  return db.organizations.map(normalizeOrganization);
};

// --- Work Requests --------------------------------------------------------

export const getWorkRequests = async (): Promise<WorkRequest[]> => {
  await delay();
  if (SIMULATE_ERRORS.getWorkRequests)
    throw new Error('Simulated: failed to load work requests');
  return db.workRequests.map(normalizeWorkRequest);
};

export const fetchWorkRequestById = async (
  id: WorkRequestId,
): Promise<WorkRequest> => {
  await delay();
  const wr = findOrThrow(db.workRequests, id, 'WorkRequest');
  return normalizeWorkRequest(wr);
};

// --- Related Items --------------------------------------------------------

export const getAllRelatedItems = async (): Promise<RelatedItem[]> => {
  await delay();
  if (SIMULATE_ERRORS.getAllRelatedItems)
    throw new Error('Simulated: failed to load related items');
  return db.relatedItems.map(normalizeRelatedItem);
};

export const fetchRelatedItems = async (
  workRequestId: WorkRequestId,
  signal?: AbortSignal,
): Promise<RelatedItem[]> => {
  await delay();
  signal?.throwIfAborted();
  if (SIMULATE_ERRORS.fetchRelatedItems)
    throw new Error('Simulated: failed to load related items');
  return db.relatedItems
    .filter((ri) => ri.workRequestId === workRequestId)
    .map(normalizeRelatedItem);
};

export const updateRelatedItemStatus = async (
  id: RelatedItemId,
  status: RelatedItemStatus,
): Promise<RelatedItem> => {
  await delay();
  if (SIMULATE_ERRORS.updateRelatedItemStatus)
    throw new Error('Simulated: failed to update status');
  const idx = db.relatedItems.findIndex((ri) => ri.id === id);
  if (idx === -1) throw new Error(`RelatedItem not found: ${id}`);

  const updated: RelatedItem = {
    ...db.relatedItems[idx],
    status,
    // Auto-unfinalize when moving away from 'done'
    isFinalized: status === 'done' ? db.relatedItems[idx].isFinalized : false,
  };

  db.relatedItems[idx] = updated;
  return normalizeRelatedItem(updated);
};

export const updateRelatedItemFinalization = async (
  id: RelatedItemId,
  isFinalized: boolean,
): Promise<RelatedItem> => {
  await delay();
  if (SIMULATE_ERRORS.updateRelatedItemFinalization)
    throw new Error('Simulated: failed to update finalization');
  const idx = db.relatedItems.findIndex((ri) => ri.id === id);
  if (idx === -1) throw new Error(`RelatedItem not found: ${id}`);

  const item = db.relatedItems[idx];

  if (isFinalized && item.status !== 'done') {
    throw new Error('Only items with status "done" can be finalized.');
  }

  // Enforce single-finalized invariant server-side
  if (isFinalized) {
    db.relatedItems = db.relatedItems.map((ri) =>
      ri.workRequestId === item.workRequestId && ri.id !== id
        ? { ...ri, isFinalized: false }
        : ri,
    );
  }

  const updated: RelatedItem = { ...item, isFinalized };
  db.relatedItems[db.relatedItems.findIndex((ri) => ri.id === id)] = updated;

  return normalizeRelatedItem(updated);
};
