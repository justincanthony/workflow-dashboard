// ---------------------------------------------------------------------------
// Mock Database — In-memory seed data with simulated latency.
// ---------------------------------------------------------------------------

import type { Organization, RelatedItem, WorkRequest } from '../domain/types';

// --- Seed data ------------------------------------------------------------

const now = new Date().toISOString();

/** Seed organization list — exposed via `db.organizations`. */
const organizations: Organization[] = [
  { id: 'org-1', name: 'Acme Corp' },
  { id: 'org-2', name: 'Globex Inc' },
];

/** Internal org-name lookup built from the seed list. */
const organizationNames: Record<string, string> = Object.fromEntries(
  organizations.map((o) => [o.id, o.name]),
);

/** Defensive org name lookup with fallback. */
const orgName = (id: string): string =>
  organizationNames[id] ?? 'Unknown Organization';

const workRequests: WorkRequest[] = [
  {
    id: 'wr-1',
    organizationId: 'org-1',
    organizationName: orgName('org-1'),
    title: 'Website Redesign',
    description: 'Redesign the public-facing marketing site.',
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'wr-2',
    organizationId: 'org-1',
    organizationName: orgName('org-1'),
    title: 'API Integration',
    description: 'Integrate with the third-party payments API.',
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'wr-3',
    organizationId: 'org-2',
    organizationName: orgName('org-2'),
    title: 'Mobile App Launch',
    description: 'Ship v1 of the mobile companion app.',
    createdAt: now,
    updatedAt: now,
  },
];

const relatedItems: RelatedItem[] = [
  {
    id: 'ri-1',
    workRequestId: 'wr-1',
    title: 'Create wireframes',
    status: 'done',
    isFinalized: true,
  },
  {
    id: 'ri-2',
    workRequestId: 'wr-1',
    title: 'Build component library',
    status: 'in_progress',
    isFinalized: false,
  },
  {
    id: 'ri-3',
    workRequestId: 'wr-1',
    title: 'Write copy',
    status: 'todo',
    isFinalized: false,
  },
  {
    id: 'ri-4',
    workRequestId: 'wr-2',
    title: 'Define API contract',
    status: 'done',
    isFinalized: false,
  },
  {
    id: 'ri-5',
    workRequestId: 'wr-2',
    title: 'Implement webhook handler',
    status: 'blocked',
    isFinalized: false,
  },
  {
    id: 'ri-6',
    workRequestId: 'wr-3',
    title: 'Set up CI pipeline',
    status: 'in_progress',
    isFinalized: false,
  },
  {
    id: 'ri-7',
    workRequestId: 'wr-3',
    title: 'Design onboarding flow',
    status: 'todo',
    isFinalized: false,
  },
];

// --- Database (mutable in-memory store) -----------------------------------

export const db = {
  organizations: [...organizations],
  workRequests: [...workRequests],
  relatedItems: [...relatedItems],
};

// --- Helpers --------------------------------------------------------------

const SIMULATED_DELAY_MS = 300;

/** Simulate network latency. */
export const delay = (ms: number = SIMULATED_DELAY_MS): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

/** Typed helper – find or throw (simulates a 404). */
export const findOrThrow = <T extends { id: string }>(
  collection: T[],
  id: string,
  label: string,
): T => {
  const item = collection.find((entry) => entry.id === id);
  if (!item) throw new Error(`${label} not found: ${id}`);
  return item;
};
