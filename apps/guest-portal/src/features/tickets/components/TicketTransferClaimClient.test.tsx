import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { TicketTransferClaimClient } from './TicketTransferClaimClient';

const { mockGet, mockPost, mockUseSession } = vi.hoisted(() => ({
  mockGet: vi.fn<(...args: unknown[]) => Promise<unknown>>(),
  mockPost: vi.fn<(...args: readonly unknown[]) => Promise<unknown>>(),
  mockUseSession: vi.fn<() => { isAuthenticated: boolean; isLoading: boolean }>(),
}));

vi.mock('@/lib/bff/bff-client', () => ({
  bffClient: {
    get: (...args: unknown[]) => mockGet(...args),
    post: (...args: unknown[]) => mockPost(...args),
  },
}));
vi.mock('@c1rcle/auth', () => ({ useSession: () => mockUseSession() }));

const ACCEPTED = {
  transfer: {
    id: 'TRF-test-1',
    entitlementId: 'ENT-test-1',
    eventId: 'EVT-test-1',
    status: 'accepted',
    expiresAt: '2026-12-10T12:00:00.000Z',
    acceptedAt: '2026-12-10T11:05:00.000Z',
    resolvedAt: '2026-12-10T11:05:00.000Z',
    version: 2,
    createdAt: '2026-12-10T11:00:00.000Z',
    updatedAt: '2026-12-10T11:05:00.000Z',
  },
  entitlement: { id: 'ENT-test-1' },
};

const PREVIEW = {
  id: 'TRF-test-1',
  status: 'pending',
  expiresAt: '2026-12-10T12:00:00.000Z',
  eventTitle: 'A night out',
  startsAt: null,
  tierName: 'General',
  senderName: 'Sender',
  canAccept: true,
  unavailableReason: null,
};
beforeEach(() => {
  mockGet.mockReset();
  mockPost.mockReset();
  mockGet.mockResolvedValue(PREVIEW);
});

describe('TicketTransferClaimClient', () => {
  it('requires sign-in before showing an explicit accept action', () => {
    mockUseSession.mockReturnValue({ isAuthenticated: false, isLoading: false });
    render(<TicketTransferClaimClient transferId="TRF-test-1" />);

    expect(screen.getByRole('link', { name: 'Log in to claim' })).toHaveAttribute(
      'href',
      '/login?next=%2Fticket-transfer%2FTRF-test-1',
    );
    expect(screen.queryByRole('button', { name: 'Claim pass' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'No thanks' })).not.toBeInTheDocument();
  });

  it('accepts only after an explicit click and reports QR rotation', async () => {
    mockUseSession.mockReturnValue({ isAuthenticated: true, isLoading: false });
    mockPost.mockResolvedValue(ACCEPTED);
    render(<TicketTransferClaimClient transferId="TRF-test-1" />);

    fireEvent.click(await screen.findByRole('button', { name: 'Claim pass' }));

    expect(await screen.findByText(/code for this pass has stopped working/i)).toBeInTheDocument();
    expect(mockPost).toHaveBeenCalledWith(
      expect.objectContaining({
        path: '/api/ticket-transfers/TRF-test-1/accept',
        body: {},
      }),
    );
    expect(screen.getByRole('link', { name: 'Go to my tickets' })).toHaveAttribute(
      'href',
      '/tickets',
    );
  });

  it('does not reveal whether a transfer id exists when email binding fails', async () => {
    mockUseSession.mockReturnValue({ isAuthenticated: true, isLoading: false });
    mockPost.mockRejectedValue(new Error('not found'));
    render(<TicketTransferClaimClient transferId="TRF-test-1" />);

    fireEvent.click(await screen.findByRole('button', { name: 'Claim pass' }));

    expect(
      await screen.findByText(
        'That didn’t work. The pass may be gone, or this account does not match it.',
      ),
    ).toBeInTheDocument();
  });

  it('lets the authenticated invited recipient decline while leaving ownership unchanged', async () => {
    mockUseSession.mockReturnValue({ isAuthenticated: true, isLoading: false });
    mockPost.mockResolvedValue({
      transfer: { ...ACCEPTED.transfer, status: 'declined', acceptedAt: null },
    });
    render(<TicketTransferClaimClient transferId="TRF-test-1" />);

    fireEvent.click(await screen.findByRole('button', { name: 'No thanks' }));

    expect(await screen.findByText(/The pass stays with Sender/)).toBeInTheDocument();
    expect(mockPost).toHaveBeenCalledWith(
      expect.objectContaining({
        path: '/api/ticket-transfers/TRF-test-1/decline',
        body: {},
      }),
    );
  });
});

it('does not reveal a preview or offer acceptance after a mismatched identity', async () => {
  mockUseSession.mockReturnValue({ isAuthenticated: true, isLoading: false });
  mockGet.mockRejectedValue(new Error('not found'));
  render(<TicketTransferClaimClient transferId="TRF-test-1" />);
  expect(await screen.findByRole('alert')).toHaveTextContent('This account does not match it');
  expect(screen.queryByRole('button', { name: 'Claim pass' })).not.toBeInTheDocument();
  expect(mockPost).not.toHaveBeenCalled();
});
it('shows expired invitations without a claim action', async () => {
  mockUseSession.mockReturnValue({ isAuthenticated: true, isLoading: false });
  mockGet.mockResolvedValue({
    ...PREVIEW,
    status: 'expired',
    canAccept: false,
    unavailableReason: 'This invitation is expired.',
  });
  render(<TicketTransferClaimClient transferId="TRF-test-1" />);
  expect(await screen.findByText('This pass ran out of time')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Claim pass' })).not.toBeInTheDocument();
});
it.each([
  ['cancelled', 'Sender took this pass back'],
  ['frozen', 'This pass is on hold'],
])('explains a %s pass without a claim action', async (status, title) => {
  mockUseSession.mockReturnValue({ isAuthenticated: true, isLoading: false });
  mockGet.mockResolvedValue({ ...PREVIEW, status, canAccept: false });
  render(<TicketTransferClaimClient transferId="TRF-test-1" />);
  expect(await screen.findByRole('heading', { name: title })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Claim pass' })).not.toBeInTheDocument();
});
