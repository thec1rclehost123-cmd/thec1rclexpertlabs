import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import ProposalsPage from '@/app/proposals/page';

import type * as AdminApi from '@/lib/admin/admin-api';

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('@/lib/admin/admin-api', async (importOriginal) => {
  const actual = await importOriginal<typeof AdminApi>();
  return {
    ...actual,
    listProposals: vi.fn(),
    approveProposal: vi.fn(),
    rejectProposal: vi.fn(),
    cancelProposal: vi.fn(),
  };
});

const adminApi = await import('@/lib/admin/admin-api');

type Proposal = AdminApi.AdminProposalPage['items'][number];

function renderDesk(proposal: Proposal) {
  vi.mocked(adminApi.listProposals).mockResolvedValue({
    items: [proposal],
    pageInfo: { page: 1, pageSize: 100, total: 1, hasNextPage: false },
  });
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <ProposalsPage />
    </QueryClientProvider>,
  );
}

describe('Proposals desk — every decision is confirmed first', () => {
  const pending: Proposal = {
    id: 'prop_1',
    action: 'COMMISSION_ADJUST',
    proposedBy: 'admin_1',
    reason: 'Renegotiated rate',
    payload: { organizationId: 'org_1', platformFeePercent: 20 },
    status: 'pending',
    resolvedBy: null,
    resolvedAt: null,
    resolutionReason: null,
    version: 1,
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('Approve asks first, then sends the optional note', async () => {
    const user = userEvent.setup();
    vi.mocked(adminApi.approveProposal).mockResolvedValue({} as never);
    renderDesk(pending);

    await user.click(await screen.findByRole('button', { name: 'Approve' }));
    expect(screen.getByRole('dialog', { name: 'Approve this proposal?' })).toBeInTheDocument();
    expect(adminApi.approveProposal).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText('Note (optional)'), 'Checked with finance');
    await user.click(screen.getByRole('button', { name: 'Yes, approve' }));

    await waitFor(() => {
      expect(adminApi.approveProposal).toHaveBeenCalledWith('prop_1', 'Checked with finance');
    });
  });

  it('Reject cannot be confirmed without a reason', async () => {
    const user = userEvent.setup();
    vi.mocked(adminApi.rejectProposal).mockResolvedValue({} as never);
    renderDesk(pending);

    await user.click(await screen.findByRole('button', { name: 'Reject' }));
    const confirmButton = screen.getByRole('button', { name: 'Yes, reject' });
    expect(confirmButton).toBeDisabled();

    await user.type(screen.getByLabelText('Reason for rejecting'), 'Rate too high');
    await user.click(confirmButton);

    await waitFor(() => {
      expect(adminApi.rejectProposal).toHaveBeenCalledWith('prop_1', 'Rate too high');
    });
  });

  it('Cancel proposal can be backed out of without changing anything', async () => {
    const user = userEvent.setup();
    renderDesk(pending);

    await user.click(await screen.findByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('dialog', { name: 'Cancel this proposal?' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Keep proposal' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(adminApi.cancelProposal).not.toHaveBeenCalled();
  });
});
