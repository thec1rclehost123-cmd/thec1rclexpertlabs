import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import AdminsDesk from '@/app/admins/page';
import AuditDesk from '@/app/audit/page';
import ChargebacksDesk from '@/app/chargebacks/page';
import CommissionsDesk from '@/app/commissions/page';
import DisputesDesk from '@/app/disputes/page';
import EventsDesk from '@/app/events/page';
import ExternalVenuesDesk from '@/app/external-venues/page';
import HostsDesk from '@/app/hosts/page';
import KycReviewDesk from '@/app/kyc-review/page';
import LookupDesk from '@/app/lookup/page';
import OnboardingDesk from '@/app/onboarding/page';
import OrdersDesk from '@/app/orders/page';
import PayoutsDesk from '@/app/payouts/page';
import PromotersDesk from '@/app/promoters/page';
import PromotionsDesk from '@/app/promotions/page';
import ProposalsDesk from '@/app/proposals/page';
import ReconciliationDesk from '@/app/reconciliation/page';
import RefundsDesk from '@/app/refunds/page';
import SupportDesk from '@/app/support/page';
import TicketsDesk from '@/app/tickets/page';
import UsersDesk from '@/app/users/page';
import VenuesDesk from '@/app/venues/page';

import type { ComponentType } from 'react';

const { get, post, url } = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  url: { search: '' },
}));

vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(url.search) }));
vi.mock('@/lib/api', () => ({
  getAdminApiClient: () => ({ get, post }),
  getAdminBffClient: () => ({ get, post }),
  newIdempotencyKey: () => 'key',
}));

interface Schema {
  parse: (value: unknown) => unknown;
}
interface Call {
  readonly path: string;
  readonly query?: Record<string, unknown>;
  readonly schema: Schema;
}

const AT = '2026-10-28T12:00:00.000Z';
const listOf = (items: unknown[], pageInfo: object = {}) => ({
  items,
  pageInfo: { page: 1, pageSize: 20, total: items.length, hasNextPage: false, ...pageInfo },
});
const venue = {
  id: 'venue_full_identifier_1',
  organizationId: 'org_full_identifier_1',
  name: 'Skyline',
  slug: 'skyline',
  city: 'Pune',
  status: 'active',
  capacity: 100,
  createdAt: AT,
  updatedAt: AT,
};
const run = {
  id: 'run_1',
  status: 'completed',
  requestedBy: 'admin_1',
  startedAt: AT,
  completedAt: AT,
  scannedCounts: {},
  discrepancyCount: 3,
  failureReason: null,
};

/** Answers by path, through the real response schema; other lists are empty. */
function serve(responses: Record<string, unknown> = {}) {
  get.mockImplementation(({ path, schema }: Call) =>
    Promise.resolve().then(() =>
      schema.parse(responses[path.replace('/api/v2/admin/', '')] ?? listOf([])),
    ),
  );
}
const queriesTo = (path: string) =>
  get.mock.calls
    .map(([call]) => call as Call)
    .filter((call) => call.path === `/api/v2/admin/${path}`)
    .map((call) => call.query);

function show(Page: ComponentType) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <Page />
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

beforeEach(() => {
  vi.resetAllMocks();
  url.search = '';
  serve();
});

describe('every admin list', () => {
  it.each<[string, ComponentType, Record<string, string>]>([
    ['venues', VenuesDesk, {}],
    ['events', EventsDesk, {}],
    ['hosts', HostsDesk, {}],
    ['hosts', CommissionsDesk, {}],
    ['users', UsersDesk, {}],
    ['orders', OrdersDesk, {}],
    ['tickets', TicketsDesk, {}],
    ['promotions', PromotionsDesk, {}],
    ['promoters', PromotersDesk, {}],
    ['payouts', PayoutsDesk, {}],
    ['disputes', DisputesDesk, { status: 'open' }],
    ['refunds', RefundsDesk, { status: 'pending' }],
    ['chargebacks', ChargebacksDesk, {}],
    ['reconciliation/discrepancies', ReconciliationDesk, { state: 'open' }],
    ['onboarding/applications', OnboardingDesk, { status: 'submitted' }],
    ['onboarding/applications', KycReviewDesk, { status: 'changes_requested' }],
    ['proposals', ProposalsDesk, {}],
    ['admins', AdminsDesk, {}],
    ['audit', AuditDesk, {}],
    ['external-venue-requests', ExternalVenuesDesk, { status: 'pending' }],
  ])('%s sends its search, filters and page to the API', async (path, Page, filters) => {
    show(Page);
    await waitFor(() => {
      expect(queriesTo(path)).toContainEqual({ ...filters, page: 1, limit: 20 });
    });

    fireEvent.change(screen.getByLabelText('Search'), { target: { value: ' sky ' } });
    await waitFor(() => {
      expect(queriesTo(path)).toContainEqual({ ...filters, q: 'sky', page: 1, limit: 20 });
    });
  });

  it('support sends the text as `search`', async () => {
    show(SupportDesk);
    fireEvent.change(await screen.findByLabelText('Search'), { target: { value: 'refund' } });
    await waitFor(() => {
      expect(queriesTo('support/tickets').at(-1)).toEqual({ search: 'refund', page: 1, limit: 20 });
    });
  });

  it.each<[string, ComponentType, string, string, Record<string, string>]>([
    ['venues', VenuesDesk, 'Status', 'suspended', { status: 'suspended' }],
    ['users', UsersDesk, 'Banned', 'true', { isBanned: 'true' }],
    ['users', UsersDesk, 'Email verified', 'false', { emailVerified: 'false' }],
    ['promotions', PromotionsDesk, 'Active', 'false', { isActive: 'false' }],
    ['admins', AdminsDesk, 'Role', 'finance', { role: 'finance' }],
    ['audit', AuditDesk, 'Action', 'USER_BAN', { action: 'USER_BAN' }],
    ['chargebacks', ChargebacksDesk, 'Status', 'won', { status: 'won' }],
    ['refunds', RefundsDesk, 'Status', '', {}],
    ['external-venue-requests', ExternalVenuesDesk, 'Status', 'all', { status: 'all' }],
    ['support/tickets', SupportDesk, 'Priority', 'high', { priority: 'high' }],
  ])('%s filters by %s', async (path, Page, label, value, expected) => {
    show(Page);
    fireEvent.change(await screen.findByLabelText(label), { target: { value } });
    await waitFor(() => {
      expect(queriesTo(path).at(-1)).toEqual({ ...expected, page: 1, limit: 20 });
    });
  });

  it('filters the audit trail by an exact target, refusing text that cannot be an ID', async () => {
    const actor = show(AuditDesk);
    const box = await screen.findByLabelText('Target ID');
    await actor.type(box, 'not an id{Enter}');
    expect(screen.getByText('This is not a valid ID.')).toBeInTheDocument();
    await actor.clear(box);
    await actor.type(box, 'venue_1{Enter}');
    await waitFor(() => {
      expect(queriesTo('audit').at(-1)).toEqual({ targetId: 'venue_1', page: 1, limit: 20 });
    });
  });
});

describe('paging', () => {
  it.each([
    ['search', 'Search', 'sky', { q: 'sky' }],
    ['filter', 'Status', 'active', { status: 'active' }],
  ])('returns to page 1 when the %s changes', async (_what, label, value, expected) => {
    serve({ venues: listOf([venue], { total: 57, hasNextPage: true }) });
    const actor = show(VenuesDesk);

    expect(await screen.findByText('57 results')).toBeInTheDocument();
    expect(screen.getByText('Page 1 of 3')).toBeInTheDocument();
    await actor.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => {
      expect(queriesTo('venues').at(-1)).toEqual({ page: 2, limit: 20 });
    });

    fireEvent.change(screen.getByLabelText(label), { target: { value } });
    await waitFor(() => {
      expect(queriesTo('venues').at(-1)).toEqual({ ...expected, page: 1, limit: 20 });
    });
    // The new search or filter was never asked for with the old page number.
    expect(queriesTo('venues')).toHaveLength(3);
  });

  it('says when only part of the records were searched', async () => {
    serve({ venues: listOf([venue], { searchLimit: 1000 }) });
    show(VenuesDesk);
    expect(
      await screen.findByText(/Only the first 1,000 records were searched/),
    ).toBeInTheDocument();
  });

  it('opens a Lookup link with its search and without the default filter', async () => {
    url.search = 'q=refund_9';
    show(RefundsDesk);
    await waitFor(() => {
      expect(queriesTo('refunds')).toEqual([{ q: 'refund_9', page: 1, limit: 20 }]);
    });
  });
});

describe('row details', () => {
  it('opens by click or keyboard, but not from a button in the row', async () => {
    serve({ venues: listOf([venue]) });
    const actor = show(VenuesDesk);

    await actor.click(await screen.findByRole('button', { name: 'Suspend' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await actor.click(screen.getByText('Skyline'));
    const dialog = screen.getByRole('dialog', { name: 'Skyline' });
    expect(within(dialog).getByText('venue_full_identifier_1')).toBeInTheDocument();
    await actor.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.keyDown(screen.getByText('Skyline').closest('tr') as HTMLElement, { key: 'Enter' });
    expect(screen.getByRole('dialog', { name: 'Skyline' })).toBeInTheDocument();
  });
});

describe('lookup', () => {
  const search = async (response: unknown) => {
    serve({ lookup: response });
    const actor = show(LookupDesk);
    await actor.type(screen.getByLabelText('Name, email, booking reference or ID'), 'sky{Enter}');
  };

  it.each([
    ['venue', 'Venue', '/venues?q=x_1'],
    ['event', 'Event', '/events?q=x_1'],
    ['organization', 'Host', '/hosts?q=x_1'],
    ['user', 'User', '/users?q=x_1'],
    ['order', 'Order', '/orders?q=x_1'],
    ['ticket', 'Ticket', '/tickets?q=x_1'],
    ['refund', 'Refund', '/refunds?q=x_1'],
    ['payout', 'Payout', '/payouts?q=x_1'],
    ['proposal', 'Proposal', '/proposals?q=x_1'],
    ['onboarding_application', 'Onboarding application', '/onboarding?q=x_1'],
    ['support_ticket', 'Support ticket', '/support?ticket=x_1'],
    ['dispute', 'Dispute', '/disputes?q=x_1'],
    ['promotion', 'Promotion', '/promotions?q=x_1'],
    ['discrepancy', 'Discrepancy', '/reconciliation?q=x_1'],
  ])('labels and links a %s', async (type, label, href) => {
    await search({ items: [{ type, id: 'x_1', label: 'Match' }] });
    expect(await screen.findByText(label)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: `Open ${label} Match` })).toHaveAttribute('href', href);
    expect(screen.getByRole('button', { name: `Copy ${label} ID` })).toBeInTheDocument();
  });

  it('still shows a record type it does not know', async () => {
    await search({ items: [{ type: 'gift_card', id: 'x_1', label: 'Match' }] });
    expect(await screen.findByText('Gift card')).toBeInTheDocument();
  });

  it('shows the hint with and without results', async () => {
    await search({ items: [{ type: 'venue', id: 'x_1', label: 'Match' }], hint: 'More exist.' });
    expect(await screen.findByText('More exist.')).toBeInTheDocument();
    expect(screen.getByText('Match')).toBeInTheDocument();
  });

  it('shows the hint when nothing was found', async () => {
    await search({ items: [], hint: 'Type at least 3 characters.' });
    expect(await screen.findByText('Type at least 3 characters.')).toBeInTheDocument();
  });

  it('opens the ticket a support link names', async () => {
    url.search = 'ticket=ticket_7';
    show(SupportDesk);
    await waitFor(() => {
      expect(queriesTo('support/tickets/ticket_7')).toHaveLength(1);
    });
  });
});

describe('audit', () => {
  const record = {
    id: 'a1',
    adminId: 'admin_full_identifier_1',
    adminRole: 'ops',
    action: 'VENUE_SUSPEND',
    targetType: 'venue',
    targetId: 'venue_9',
    targetName: 'Skyline',
    before: { status: 'active' },
    after: { status: 'suspended' },
    reason: null,
    occurredAt: 1_790_000_000_000,
  };

  it('shows the admin name and what changed in words', async () => {
    serve({ audit: listOf([{ ...record, adminName: 'Asha Rao' }]) });
    show(AuditDesk);
    expect(await screen.findByText('Asha Rao')).toBeInTheDocument();
    expect(screen.getByText('Status:').closest('li')).toHaveTextContent(
      'Status: active → suspended',
    );
    expect(queriesTo('admins')).toEqual([]);
  });

  it.each([
    ['missing', record],
    ['null', { ...record, adminName: null }],
  ])('falls back to the full admin ID when the name is %s', async (_case, item) => {
    serve({ audit: listOf([item]) });
    show(AuditDesk);
    expect(await screen.findByText('admin_full_identifier_1')).toBeInTheDocument();
  });
});

describe('reconciliation runs', () => {
  it.each([
    ['completed', { ...run }, 'status', /completed on .*2026.*Discrepancies found: 3/],
    [
      'failed',
      { ...run, status: 'failed', failureReason: 'Provider offline' },
      'alert',
      /did not finish. Provider offline/,
    ],
  ])('reports a %s run', async (_status, response, role, message) => {
    post.mockResolvedValue(response);
    const actor = show(ReconciliationDesk);
    await actor.click(screen.getByRole('button', { name: 'Run reconciliation' }));
    expect(await screen.findByText(message)).toHaveAttribute('role', role);
  });

  it('searches past runs and shows the discrepancies of one', async () => {
    serve({ 'reconciliation/runs': listOf([run]) });
    const actor = show(ReconciliationDesk);
    await actor.click(await screen.findByRole('button', { name: 'Show discrepancies' }));
    await waitFor(() => {
      expect(queriesTo('reconciliation/discrepancies').at(-1)).toEqual({
        runId: 'run_1',
        page: 1,
        limit: 20,
      });
    });
    fireEvent.change(screen.getByLabelText('Search runs'), { target: { value: 'failed' } });
    await waitFor(() => {
      expect(queriesTo('reconciliation/runs').at(-1)).toEqual({ q: 'failed', page: 1, limit: 20 });
    });
  });
});
