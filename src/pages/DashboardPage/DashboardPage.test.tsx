import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  type Mock,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import {
  fetchRelatedItems,
  getOrganizations,
  getWorkRequests,
  updateRelatedItemFinalization,
  updateRelatedItemStatus,
} from '../../api/mockApi';
import { RelatedItemCardTestIds as ritid } from '../../components/RelatedItemCard/RelatedItemCardTestIds';
import { WorkRequestDetailsPanelTestIds as dptid } from '../../components/WorkRequestDetailsPanel/WorkRequestDetailsPanelTestIds';
import { WorkRequestListItemTestIds as wrtid } from '../../components/WorkRequestListItem/WorkRequestListItemTestIds';
import { WorkRequestsPanelTestIds as wptid } from '../../components/WorkRequestsPanel/WorkRequestsPanelTestIds';
import type { Organization, RelatedItem, WorkRequest } from '../../domain/types';
import { AppProvider } from '../../state/context';
import DashboardPage from './index';

// ---------------------------------------------------------------------------
// Mock the entire API module
// ---------------------------------------------------------------------------

vi.mock('../../api/mockApi');

const mockedGetWorkRequests = getWorkRequests as Mock;
const mockedGetOrganizations = getOrganizations as Mock;
const mockedFetchRelatedItems = fetchRelatedItems as Mock;
const mockedUpdateRelatedItemStatus = updateRelatedItemStatus as Mock;
const mockedUpdateRelatedItemFinalization =
  updateRelatedItemFinalization as Mock;

// ---------------------------------------------------------------------------
// Test data
// ---------------------------------------------------------------------------

const mockOrganizations: Organization[] = [
  { id: 'org-1', name: 'Acme Corp' },
];

const mockWorkRequests: WorkRequest[] = [
  {
    id: 'wr-1',
    organizationId: 'org-1',
    organizationName: 'Acme Corp',
    title: 'WR Alpha',
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-01-01T00:00:00Z',
  },
];

const mockRelatedItems: RelatedItem[] = [
  {
    id: 'ri-1',
    workRequestId: 'wr-1',
    title: 'Fix login bug',
    status: 'in_progress',
    isFinalized: false,
  },
  {
    id: 'ri-2',
    workRequestId: 'wr-1',
    title: 'Deploy v2',
    status: 'done',
    isFinalized: false,
  },
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const createDeferred = <T,>() => {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

const renderDashboard = () => {
  const user = userEvent.setup();
  const result = render(
    <AppProvider>
      <DashboardPage />
    </AppProvider>,
  );
  return { ...result, user };
};

/** Render → wait for WR list → select wr-1 → wait for kanban board. */
const navigateToItems = async () => {
  const dashboard = renderDashboard();
  await screen.findByTestId(wrtid.root);
  await dashboard.user.click(screen.getByTestId(wrtid.root));
  await screen.findByTestId(dptid.kanbanBoard);
  return dashboard;
};

// ---------------------------------------------------------------------------
// Setup / Teardown
// ---------------------------------------------------------------------------

beforeEach(() => {
  vi.clearAllMocks();
  mockedGetWorkRequests.mockResolvedValue(mockWorkRequests);
  mockedGetOrganizations.mockResolvedValue(mockOrganizations);
  mockedFetchRelatedItems.mockResolvedValue(mockRelatedItems);
  mockedUpdateRelatedItemStatus.mockResolvedValue(mockRelatedItems[0]);
  mockedUpdateRelatedItemFinalization.mockResolvedValue(mockRelatedItems[1]);
});

afterEach(() => {
  vi.restoreAllMocks();
});

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('DashboardPage', () => {
  // ----- Mount — fetching work requests -----------------------------------

  describe('mount — work requests', () => {
    it('shows loading indicator while fetching', async () => {
      mockedGetWorkRequests.mockReturnValue(new Promise(() => {}));
      renderDashboard();
      expect(await screen.findByTestId(wptid.loading)).toBeInTheDocument();
    });

    it('renders work request list on successful fetch', async () => {
      renderDashboard();
      const item = await screen.findByTestId(wrtid.root);
      expect(within(item).getByTestId(wrtid.title)).toHaveTextContent(
        'WR Alpha',
      );
    });

    it('shows error when fetch rejects with Error', async () => {
      mockedGetWorkRequests.mockRejectedValueOnce(new Error('Network fail'));
      renderDashboard();
      const el = await screen.findByTestId(wptid.errorMessage);
      expect(el).toHaveTextContent('Network fail');
    });

    it('shows "Unknown error" when fetch rejects with non-Error', async () => {
      mockedGetWorkRequests.mockRejectedValueOnce(42);
      renderDashboard();
      const el = await screen.findByTestId(wptid.errorMessage);
      expect(el).toHaveTextContent('Unknown error');
    });
  });

  // ----- Selection flow ---------------------------------------------------

  describe('selection flow', () => {
    it('shows empty state before any selection', async () => {
      renderDashboard();
      await screen.findByTestId(wrtid.root);
      expect(screen.getByTestId(dptid.emptyState)).toBeInTheDocument();
    });

    it('fetches related items after selecting a work request', async () => {
      const { user } = renderDashboard();
      await screen.findByTestId(wrtid.root);
      await user.click(screen.getByTestId(wrtid.root));
      await screen.findByTestId(dptid.kanbanBoard);
      expect(mockedFetchRelatedItems).toHaveBeenCalledWith('wr-1');
    });

    it('shows loading state while fetching related items', async () => {
      const deferred = createDeferred<RelatedItem[]>();
      mockedFetchRelatedItems.mockReturnValue(deferred.promise);

      const { user } = renderDashboard();
      await screen.findByTestId(wrtid.root);
      await user.click(screen.getByTestId(wrtid.root));

      expect(await screen.findByTestId(dptid.loading)).toBeInTheDocument();

      // Resolve to prevent leaking into the next test
      deferred.resolve(mockRelatedItems);
    });

    it('shows error when related items fetch fails with Error', async () => {
      const { user } = renderDashboard();
      // Wait for WR list + prefetch to settle
      await screen.findByTestId(wrtid.root);
      await waitFor(() => expect(mockedFetchRelatedItems).toHaveBeenCalled());

      // Now set the rejection for the user-triggered fetch
      mockedFetchRelatedItems.mockRejectedValueOnce(new Error('Items fail'));
      await user.click(screen.getByTestId(wrtid.root));

      const el = await screen.findByTestId(dptid.errorMessage);
      expect(el).toHaveTextContent('Items fail');
    });

    it('shows "Unknown error" when related items fetch fails with non-Error', async () => {
      const { user } = renderDashboard();
      // Wait for WR list + prefetch to settle
      await screen.findByTestId(wrtid.root);
      await waitFor(() => expect(mockedFetchRelatedItems).toHaveBeenCalled());

      // Now set the rejection for the user-triggered fetch
      mockedFetchRelatedItems.mockRejectedValueOnce('oops');
      await user.click(screen.getByTestId(wrtid.root));

      const el = await screen.findByTestId(dptid.errorMessage);
      expect(el).toHaveTextContent('Unknown error');
    });

    it('discards stale fetch when selection changes rapidly', async () => {
      const wr2: WorkRequest = {
        id: 'wr-2',
        organizationId: 'org-2',
        organizationName: 'Globex Inc',
        title: 'WR Beta',
        createdAt: '2025-02-01T00:00:00Z',
        updatedAt: '2025-02-01T00:00:00Z',
      };
      mockedGetWorkRequests.mockResolvedValue([...mockWorkRequests, wr2]);

      const wr1Items: RelatedItem[] = [
        {
          id: 'ri-stale',
          workRequestId: 'wr-1',
          title: 'Stale Item',
          status: 'todo',
          isFinalized: false,
        },
      ];
      const wr2Items: RelatedItem[] = [
        {
          id: 'ri-fresh',
          workRequestId: 'wr-2',
          title: 'Fresh Item',
          status: 'todo',
          isFinalized: false,
        },
      ];

      // Prefetch returns empty arrays for both WRs
      mockedFetchRelatedItems.mockResolvedValue([]);

      const { user } = renderDashboard();

      // Wait for WR list + prefetch to fully settle
      const wrItems = await screen.findAllByTestId(wrtid.root);
      await waitFor(() =>
        expect(mockedFetchRelatedItems).toHaveBeenCalledTimes(2),
      );

      // WR-1 fetch is slow (deferred), WR-2 fetch resolves immediately
      const wr1Deferred = createDeferred<RelatedItem[]>();
      mockedFetchRelatedItems
        .mockReturnValueOnce(wr1Deferred.promise)
        .mockResolvedValueOnce(wr2Items);

      // Click WR-1 (starts slow fetch)
      await user.click(wrItems[0]);

      // Immediately click WR-2 (aborts WR-1 fetch, starts fast fetch)
      await user.click(wrItems[1]);

      // WR-2's items appear in the kanban board
      await screen.findByTestId(dptid.kanbanBoard);
      expect(screen.getByText('Fresh Item')).toBeInTheDocument();

      // Resolve WR-1's stale promise — should be silently discarded
      wr1Deferred.resolve(wr1Items);

      // Stale data must not overwrite the current view
      await waitFor(() => {
        expect(screen.queryByText('Stale Item')).not.toBeInTheDocument();
        expect(screen.getByText('Fresh Item')).toBeInTheDocument();
      });
    });
  });

  // ----- Status change (pessimistic) --------------------------------------

  describe('status change', () => {
    it('shows progress then completes on success', async () => {
      const deferred = createDeferred<RelatedItem>();
      const { user } = await navigateToItems();

      mockedUpdateRelatedItemStatus.mockReturnValue(deferred.promise);

      const cards = screen.getAllByTestId(ritid.card);
      await user.click(within(cards[0]).getByTestId(ritid.kebabButton));
      await user.click(screen.getByTestId(ritid.kebabMenuItem('done')));

      // REQUESTED → progress bar visible on the in_progress card
      await waitFor(() => {
        const current = screen.getAllByTestId(ritid.card);
        expect(
          within(current[0]).getByTestId(ritid.progressBar),
        ).toBeInTheDocument();
      });

      expect(mockedUpdateRelatedItemStatus).toHaveBeenCalledWith(
        'ri-1',
        'done',
      );

      // Resolve the API call
      deferred.resolve({ ...mockRelatedItems[0], status: 'done' });

      // SUCCEEDED → progress bar gone
      await waitFor(() => {
        const current = screen.getAllByTestId(ritid.card);
        expect(
          within(current[0]).queryByTestId(ritid.progressBar),
        ).not.toBeInTheDocument();
      });
    });

    it('shows error snackbar on Error rejection and keeps kanban visible', async () => {
      mockedUpdateRelatedItemStatus.mockRejectedValueOnce(
        new Error('Status fail'),
      );
      const { user } = await navigateToItems();

      const cards = screen.getAllByTestId(ritid.card);
      await user.click(within(cards[0]).getByTestId(ritid.kebabButton));
      await user.click(screen.getByTestId(ritid.kebabMenuItem('done')));

      const alert = await screen.findByTestId('update-error-alert');
      expect(alert).toHaveTextContent('Status fail');
      // Kanban board remains visible
      expect(screen.getByTestId(dptid.kanbanBoard)).toBeInTheDocument();
    });

    it('shows "Unknown error" snackbar on non-Error rejection', async () => {
      mockedUpdateRelatedItemStatus.mockRejectedValueOnce('nope');
      const { user } = await navigateToItems();

      const cards = screen.getAllByTestId(ritid.card);
      await user.click(within(cards[0]).getByTestId(ritid.kebabButton));
      await user.click(screen.getByTestId(ritid.kebabMenuItem('done')));

      const alert = await screen.findByTestId('update-error-alert');
      expect(alert).toHaveTextContent('Unknown error');
      // Kanban board remains visible
      expect(screen.getByTestId(dptid.kanbanBoard)).toBeInTheDocument();
    });
  });

  // ----- Finalize toggle (pessimistic) ------------------------------------

  describe('finalize toggle', () => {
    it('shows progress then completes on finalize', async () => {
      const deferred = createDeferred<RelatedItem>();
      const { user } = await navigateToItems();

      mockedUpdateRelatedItemFinalization.mockReturnValue(deferred.promise);

      // ri-2 is done + not finalized → canFinalize = true → Finalize button shown
      const cards = screen.getAllByTestId(ritid.card);
      await user.click(within(cards[1]).getByTestId(ritid.finalizeButton));

      // REQUESTED → progress bar visible on the done card
      await waitFor(() => {
        const current = screen.getAllByTestId(ritid.card);
        expect(
          within(current[1]).getByTestId(ritid.progressBar),
        ).toBeInTheDocument();
      });

      expect(mockedUpdateRelatedItemFinalization).toHaveBeenCalledWith(
        'ri-2',
        true,
      );

      // Resolve the API call with finalized item
      deferred.resolve({ ...mockRelatedItems[1], isFinalized: true });

      // SUCCEEDED → progress bar gone, finalized icon appears
      await waitFor(() => {
        const current = screen.getAllByTestId(ritid.card);
        expect(
          within(current[1]).queryByTestId(ritid.progressBar),
        ).not.toBeInTheDocument();
        expect(
          within(current[1]).getByTestId(ritid.finalizedIcon),
        ).toBeInTheDocument();
      });
    });

    it('shows error snackbar on Error rejection and keeps kanban visible', async () => {
      mockedUpdateRelatedItemFinalization.mockRejectedValueOnce(
        new Error('Finalize fail'),
      );
      const { user } = await navigateToItems();

      const cards = screen.getAllByTestId(ritid.card);
      await user.click(within(cards[1]).getByTestId(ritid.finalizeButton));

      const alert = await screen.findByTestId('update-error-alert');
      expect(alert).toHaveTextContent('Finalize fail');
      expect(screen.getByTestId(dptid.kanbanBoard)).toBeInTheDocument();
    });

    it('shows "Unknown error" snackbar on non-Error rejection', async () => {
      mockedUpdateRelatedItemFinalization.mockRejectedValueOnce('boom');
      const { user } = await navigateToItems();

      const cards = screen.getAllByTestId(ritid.card);
      await user.click(within(cards[1]).getByTestId(ritid.finalizeButton));

      const alert = await screen.findByTestId('update-error-alert');
      expect(alert).toHaveTextContent('Unknown error');
      expect(screen.getByTestId(dptid.kanbanBoard)).toBeInTheDocument();
    });
  });

  // ----- Retry ------------------------------------------------------------

  describe('retry', () => {
    it('re-fetches related items after clicking Retry', async () => {
      const { user } = renderDashboard();
      // Wait for WR list + prefetch to settle
      await screen.findByTestId(wrtid.root);
      await waitFor(() => expect(mockedFetchRelatedItems).toHaveBeenCalled());

      // Set rejection for the user-triggered fetch
      mockedFetchRelatedItems.mockRejectedValueOnce(new Error('Temp error'));
      await user.click(screen.getByTestId(wrtid.root));

      // Error state visible
      const el = await screen.findByTestId(dptid.errorMessage);
      expect(el).toHaveTextContent('Temp error');

      // Reset mock to succeed on next call
      mockedFetchRelatedItems.mockResolvedValue(mockRelatedItems);

      // Click Retry
      await user.click(screen.getByTestId(dptid.retryButton));

      // Items appear
      await screen.findByTestId(dptid.kanbanBoard);
      // prefetch(1) + user-click-fail(1) + retry(1) = 3 calls
      expect(mockedFetchRelatedItems).toHaveBeenCalledTimes(3);
    });
  });
});
