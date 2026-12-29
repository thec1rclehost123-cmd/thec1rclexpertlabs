import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CODE, MANAGEMENT, TICKET, TRANSFER } from '../fixtures/ticket-management.test-fixtures';

import { OrderPane } from './OrderPane';

import type { UserTicketItem } from '../types/tickets.types';

const { mockGet, mockPost, print } = vi.hoisted(() => ({
  mockGet: vi.fn<(...args: unknown[]) => Promise<unknown>>(),
  mockPost: vi.fn<(...args: unknown[]) => Promise<unknown>>(),
  print: vi.fn(),
}));
vi.mock('@/lib/bff/bff-client', () => ({
  bffClient: {
    get: (...args: unknown[]) => mockGet(...args),
    post: (...args: unknown[]) => mockPost(...args),
  },
}));
vi.mock('@/lib/bff/csrf', () => ({ csrfHeaders: () => ({ 'x-csrf-token': 'tok' }) }));
vi.mock('../print-tickets', () => ({ printTickets: print }));

const pathOf = (input: unknown) => (input as { path: string }).path;
const qrCount = () => mockGet.mock.calls.filter(([input]) => pathOf(input).endsWith('/qr')).length;

function pane(first: UserTicketItem, ...rest: UserTicketItem[]) {
  return <OrderPane order={{ key: 'order', tickets: [first, ...rest], primaryTicket: first }} />;
}
const showCode = async () => {
  fireEvent.click(await screen.findByRole('button', { name: 'Show QR code' }));
};

beforeEach(() => {
  vi.stubGlobal('scrollTo', vi.fn());
  print.mockReset();
  mockPost.mockReset();
  mockGet.mockReset();
  mockGet.mockImplementation((input: unknown) =>
    Promise.resolve(pathOf(input).endsWith('/qr') ? CODE : MANAGEMENT),
  );
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('entry code', () => {
  it('requests no entry credential until the guest asks for it', async () => {
    render(pane(TICKET));
    expect(await screen.findByRole('button', { name: 'Show QR code' })).toBeInTheDocument();
    expect(screen.getByText('Guest')).toBeInTheDocument();
    expect(qrCount()).toBe(0);
    await showCode();
    expect(
      await screen.findByRole('img', { name: 'Entry code for RSVP Night' }),
    ).toBeInTheDocument();
    expect(qrCount()).toBe(1);
  });

  it('refreshes the rotating credential on the server interval and stops when closed', async () => {
    vi.useFakeTimers();
    const { unmount } = render(pane(TICKET));
    const tick = (ms: number) =>
      act(async () => {
        await vi.advanceTimersByTimeAsync(ms);
      });
    await tick(0);
    fireEvent.click(screen.getByRole('button', { name: 'Show QR code' }));
    await tick(0);
    expect(qrCount()).toBe(1);
    await tick(29_000);
    expect(qrCount()).toBe(1);
    await tick(1_000);
    expect(qrCount()).toBe(2);
    unmount();
    await tick(60_000);
    expect(qrCount()).toBe(2);
  });

  it('retries a failed QR read without fabricating an entry code', async () => {
    mockGet.mockImplementation((input: unknown) =>
      pathOf(input).endsWith('/qr')
        ? Promise.reject(new Error('offline'))
        : Promise.resolve(MANAGEMENT),
    );
    render(pane(TICKET));
    await showCode();
    expect(await screen.findByText('Your QR code didn’t load.')).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /Entry code/ })).not.toBeInTheDocument();
    mockGet.mockImplementation((input: unknown) =>
      Promise.resolve(pathOf(input).endsWith('/qr') ? CODE : MANAGEMENT),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(
      await screen.findByRole('img', { name: 'Entry code for RSVP Night' }),
    ).toBeInTheDocument();
  });

  it('fails closed when the pass can’t be checked, even if the wallet said it was fine', async () => {
    mockGet.mockRejectedValue(new Error('Management unavailable'));
    render(pane({ ...TICKET, management: MANAGEMENT }));
    expect(await screen.findByRole('alert')).toHaveTextContent('We couldn’t check this pass.');
    expect(screen.queryByRole('button', { name: 'Show QR code' })).not.toBeInTheDocument();
    expect(qrCount()).toBe(0);
  });

  it.each([
    [
      'before the server allows it',
      { qrUnavailableReason: 'Your QR becomes available 24 hours before the event starts.' },
      'Your QR becomes available 24 hours before the event starts.',
    ],
    ['once used', { status: 'used' as const }, 'Checked in. This pass has been used.'],
    ['once refunded', { status: 'refunded' as const }, 'Refunded. This pass no longer works.'],
    [
      'while payment settles',
      { status: 'processing' as const },
      'Payment received. Your pass will be here soon.',
    ],
    [
      'for a pass someone else holds',
      { ownership: 'transferred' as const, holderName: 'Recipient', canTransfer: false },
      'Recipient has this pass now.',
    ],
  ])('never asks for a credential %s', async (_when, change, reason) => {
    mockGet.mockResolvedValue({ ...MANAGEMENT, canPresent: false, ...change });
    render(pane(TICKET));
    expect(await screen.findByText(reason)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Show QR code' })).not.toBeInTheDocument();
    expect(qrCount()).toBe(0);
  });

  it('hides the code of a postponed night, whatever canPresent says', async () => {
    mockGet.mockResolvedValue({
      ...MANAGEMENT,
      eventStatus: 'postponed',
      startsAt: null,
      endsAt: null,
      canPresent: true,
    });
    render(pane(TICKET));
    expect(
      await screen.findByRole('region', { name: 'This night is postponed' }),
    ).toBeInTheDocument();
    expect(await screen.findByText(/the code comes back with the date/)).toBeInTheDocument();
    expect(screen.queryByText(/10 December/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Show QR code' })).not.toBeInTheDocument();
    expect(qrCount()).toBe(0);
  });

  it('reads a separate code for each pass and drops the old one straight away', async () => {
    const second = { ...TICKET, id: 'ENT-second' };
    render(pane(TICKET, second));
    await showCode();
    await screen.findByRole('img', { name: 'Entry code for RSVP Night' });
    mockGet.mockImplementation(() => new Promise(() => undefined));
    fireEvent.click(screen.getByRole('button', { name: 'Next pass' }));
    expect(screen.queryByRole('img', { name: /Entry code/ })).not.toBeInTheDocument();
    expect(qrCount()).toBe(1);
    mockGet.mockImplementation((input: unknown) =>
      Promise.resolve(
        pathOf(input).endsWith('/qr') ? CODE : { ...MANAGEMENT, id: pathOf(input).split('/')[3] },
      ),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Previous pass' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next pass' }));
    await screen.findByRole('img', { name: 'Entry code for RSVP Night' });
    expect(mockGet).toHaveBeenCalledWith(
      expect.objectContaining({ path: '/api/tickets/ENT-second/qr' }),
    );
  });
});

describe('what a guest can do', () => {
  it('keeps the event name exactly as the server sends it', async () => {
    const title = 'NYE-20261231-VIP';
    render(pane({ ...TICKET, eventTitle: title }));
    expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
    await screen.findByRole('button', { name: 'Show QR code' });
  });

  it('says why a free pass can’t be sent, and offers no way to send or refund it', async () => {
    const free = {
      ...MANAGEMENT,
      unitKind: 'free_rsvp' as const,
      canTransfer: false,
      transferUnavailableReason: 'Free RSVPs cannot be transferred.',
    };
    mockGet.mockResolvedValue(free);
    render(pane({ ...TICKET, management: free }));
    expect(await screen.findByText('Free RSVPs cannot be transferred.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Send a pass' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Ask for a refund' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Give up my spot' })).toBeInTheDocument();
  });

  it('opens the invite of a pass that was already sent', async () => {
    const sent = { ...MANAGEMENT, canTransfer: false, pendingTransfer: TRANSFER };
    mockGet.mockResolvedValue(sent);
    render(pane({ ...TICKET, management: sent }));
    fireEvent.click(await screen.findByRole('button', { name: 'See the invite' }));
    expect(
      screen.getByRole('heading', { name: 'Waiting for them to claim it' }),
    ).toBeInTheDocument();
  });

  it('shows extras with what the server says about each', async () => {
    render(
      pane({
        ...TICKET,
        ticketAddons: [{ id: 'extra-1', name: 'Parking', kind: 'parking', status: 'redeemed' }],
      }),
    );
    expect(screen.getByRole('region', { name: 'Your extras' })).toHaveTextContent('ParkingUsed');
    await screen.findByRole('button', { name: 'Show QR code' });
  });

  it('prints every pass in the order', async () => {
    const second = { ...TICKET, id: 'ENT-second' };
    render(pane(TICKET, second));
    await screen.findByRole('button', { name: 'Show QR code' });
    fireEvent.click(screen.getByRole('button', { name: 'Print' }));
    expect(print).toHaveBeenCalledWith([TICKET, second]);
  });

  it('sends a refund request for the pass on screen, then shows it is being checked', async () => {
    mockPost.mockResolvedValue({
      id: 'review-one',
      status: 'open',
      requestedAt: '2026-11-04T00:00:00.000Z',
    });
    render(pane(TICKET));
    fireEvent.click(await screen.findByRole('button', { name: 'Ask for a refund' }));
    fireEvent.change(screen.getByLabelText('Why do you need a refund?'), {
      target: { value: 'I can’t come' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send request' }));
    expect(
      await screen.findByText('We have your request. No money has been sent back yet.'),
    ).toBeInTheDocument();
    expect(mockPost).toHaveBeenCalledWith(
      expect.objectContaining({ path: `/api/tickets/${TICKET.id}/refund-review` }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Back to your order' }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Your refund request' })).toBeInTheDocument();
    });
    expect(screen.queryByRole('button', { name: 'Ask for a refund' })).not.toBeInTheDocument();
  });

  it('gives the server’s reason when a refund can’t be asked for', async () => {
    mockGet.mockResolvedValue({
      ...MANAGEMENT,
      canRequestRefund: false,
      refundUnavailableReason: 'The refund window has closed.',
    });
    render(pane(TICKET));
    fireEvent.click(await screen.findByRole('button', { name: 'Ask for a refund' }));
    expect(screen.getByText('The refund window has closed.')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });
});
