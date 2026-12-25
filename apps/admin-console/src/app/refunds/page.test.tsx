import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import RefundsDesk from '@/app/refunds/page';

import type * as AdminApi from '@/lib/admin/admin-api';

vi.mock('@/lib/admin/admin-api', async (importOriginal) => {
  const actual = await importOriginal<typeof AdminApi>();
  return {
    ...actual,
    listRefunds: vi.fn(),
    approveRefund: vi.fn(),
  };
});

const adminApi = await import('@/lib/admin/admin-api');

type RefundRequest = AdminApi.AdminRefundRequestPage['items'][number];

const pendingRefund: RefundRequest = {
  id: 'ref_1',
  orderId: 'ord_1',
  organizationId: 'org_1',
  amountPaise: 250000,
  requestedBy: 'user_1',
  reason: 'Event cancelled',
  scope: 'amount_only',
  ticketLines: [],
  targetEntitlementIds: [],
  providerStatus: null,
  executionIdempotencyKey: 'exec_1',
  executionAttempts: 0,
  approversRequired: 1,
  approvals: [],
  status: 'pending',
  rejectedBy: null,
  rejectionReason: null,
  providerRefundId: null,
  failureReason: null,
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

function renderDesk() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <RefundsDesk />
    </QueryClientProvider>,
  );
}

describe('Refunds desk — approve confirmation', () => {
  beforeEach(() => {
    vi.mocked(adminApi.approveRefund).mockReset();
    vi.mocked(adminApi.listRefunds).mockResolvedValue({
      items: [pendingRefund],
      pageInfo: { page: 1, pageSize: 100, total: 1, hasNextPage: false },
    });
  });

  it('does not approve on the first click — it asks for confirmation', async () => {
    const user = userEvent.setup();
    renderDesk();

    await user.click(await screen.findByRole('button', { name: 'Approve' }));

    expect(screen.getByRole('dialog', { name: 'Approve this refund?' })).toBeInTheDocument();
    expect(screen.getByText(/Yours is the final approval/)).toBeInTheDocument();
    expect(adminApi.approveRefund).not.toHaveBeenCalled();
  });

  it('cancelling closes the box without approving', async () => {
    const user = userEvent.setup();
    renderDesk();

    await user.click(await screen.findByRole('button', { name: 'Approve' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(adminApi.approveRefund).not.toHaveBeenCalled();
  });

  it('approves after confirming and shows a success message', async () => {
    const user = userEvent.setup();
    vi.mocked(adminApi.approveRefund).mockResolvedValue({
      request: { ...pendingRefund, status: 'settled', approvals: [] },
    });
    renderDesk();

    await user.click(await screen.findByRole('button', { name: 'Approve' }));
    await user.click(screen.getByRole('button', { name: /Yes, approve/ }));

    await waitFor(() => {
      expect(adminApi.approveRefund).toHaveBeenCalledWith('ref_1');
    });
    expect(await screen.findByRole('status')).toHaveTextContent(/Refund approved/);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('says the money still has to be executed after the final approval', async () => {
    const user = userEvent.setup();
    vi.mocked(adminApi.approveRefund).mockResolvedValue({
      request: { ...pendingRefund, status: 'approved' },
    });
    renderDesk();

    await user.click(await screen.findByRole('button', { name: 'Approve' }));
    await user.click(screen.getByRole('button', { name: /Yes, approve/ }));

    expect(await screen.findByRole('status')).toHaveTextContent(/has not been sent yet/);
  });

  it('keeps the box open and explains when the approval fails', async () => {
    const user = userEvent.setup();
    vi.mocked(adminApi.approveRefund).mockRejectedValue(new Error('network'));
    renderDesk();

    await user.click(await screen.findByRole('button', { name: 'Approve' }));
    await user.click(screen.getByRole('button', { name: /Yes, approve/ }));

    expect(await screen.findByText(/could not be confirmed/)).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
