import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

import { MANAGEMENT, TICKET } from '../fixtures/ticket-management.test-fixtures';

import { UserTicketsView } from './UserTicketsView';

import type { UserTicketItem } from '../types/tickets.types';

const get = vi.hoisted(() => vi.fn<(input: { path: string }) => Promise<unknown>>());
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('@/lib/bff/bff-client', () => ({ bffClient: { get } }));
vi.mock('@/lib/api/client', () => ({
  apiClient: { get: () => Promise.reject(new Error('unused')) },
}));

beforeEach(() => {
  vi.stubGlobal('scrollTo', vi.fn());
  window.history.replaceState(null, '', '/tickets');
  get
    .mockReset()
    .mockImplementation(({ path }) =>
      Promise.resolve(path.endsWith('/management') ? MANAGEMENT : { items: [] }),
    );
});

const lost: UserTicketItem = {
  ...TICKET,
  id: 'lost',
  orderId: 'lost',
  eventTitle: 'Event details unavailable',
  venueName: 'Venue unavailable',
  status: 'unavailable',
};

it('lists passes without event details apart, without calling the wallet empty or them past', () => {
  render(
    <UserTicketsView
      wallet={{ upcomingTickets: [], pastTickets: [], unavailableTickets: [lost] }}
    />,
  );
  expect(screen.getByRole('region', { name: 'Waiting for event details' })).toBeInTheDocument();
  expect(screen.queryByText('No upcoming tickets')).not.toBeInTheDocument();
  expect(screen.queryByText('Finished')).not.toBeInTheDocument();
});

it('opens one night and goes back to the list with the phone’s own Back', async () => {
  render(<UserTicketsView wallet={{ upcomingTickets: [TICKET], pastTickets: [] }} />);
  fireEvent.click(screen.getByRole('button', { name: /^RSVP Night, Confirmed/ }));
  expect(screen.getByRole('heading', { level: 1, name: 'Your order' })).toHaveFocus();
  expect(await screen.findByRole('button', { name: 'Show QR code' })).toBeInTheDocument();
  window.history.back();
  await waitFor(() => {
    expect(screen.getByRole('heading', { level: 1, name: 'Your tickets' })).toBeInTheDocument();
  });
  expect(screen.queryByRole('button', { name: 'Show QR code' })).not.toBeInTheDocument();
});

it('says plainly when the tickets on screen may be old', () => {
  const refresh = vi.fn();
  render(
    <UserTicketsView
      wallet={{ upcomingTickets: [TICKET], pastTickets: [] }}
      stale
      onRefresh={refresh}
    />,
  );
  expect(screen.getByRole('status')).toHaveTextContent('may be out of date');
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(refresh).toHaveBeenCalledOnce();
});
