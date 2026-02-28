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

// --- Normalizers (defensive boundary) -------------------------------------

const normalizeOrganization = (data: unknown): Organization => {
  const o = data as Partial<Organization> | undefined;
  return {
    id: o?.id ?? '',
    name: o?.name ?? '',
  };
};

const normalizeWorkRequest = (data: unknown): WorkRequest => {
  const w = data as Partial<WorkRequest> | undefined;
  return {
    id: w?.id ?? '',
    organizationId: w?.organizationId ?? '',
    title: w?.title ?? '',
    description: w?.description,
    createdAt: w?.createdAt ?? '',
    updatedAt: w?.updatedAt ?? '',
  };
};

const normalizeRelatedItem = (data: unknown): RelatedItem => {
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

export const fetchOrganizations = async (): Promise<Organization[]> => {
  await delay();
  return db.organizations.map(normalizeOrganization);
};

// --- Work Requests --------------------------------------------------------

export const fetchWorkRequests = async (
  organizationId: string,
): Promise<WorkRequest[]> => {
  await delay();
  return db.workRequests
    .filter((wr) => wr.organizationId === organizationId)
    .map(normalizeWorkRequest);
};

export const fetchWorkRequestById = async (
  id: WorkRequestId,
): Promise<WorkRequest> => {
  await delay();
  const wr = findOrThrow(db.workRequests, id, 'WorkRequest');
  return normalizeWorkRequest(wr);
};

// --- Related Items --------------------------------------------------------

export const fetchRelatedItems = async (
  workRequestId: WorkRequestId,
): Promise<RelatedItem[]> => {
  await delay();
  return db.relatedItems
    .filter((ri) => ri.workRequestId === workRequestId)
    .map(normalizeRelatedItem);
};

export const updateRelatedItemStatus = async (
  id: RelatedItemId,
  status: RelatedItemStatus,
): Promise<RelatedItem> => {
  await delay();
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
