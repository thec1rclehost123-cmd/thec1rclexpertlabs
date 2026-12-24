import { describe, expect, it } from 'vitest';

import { toProfileEventLists, toProfileIdentity, toTicketWallet } from './mappers';

import type { ManagedTicket, ProfileDetails } from './schemas';
import type { User } from '@c1rcle/contracts';

const NOW = Date.parse('2027-01-01T00:00:00.000Z');

const ticket: ManagedTicket = {
  id: 't1',
  orderId: 'o1',
  eventId: 'e1',
  tierId: 'vip',
  tierName: 'VIP Entry',
  ownership: 'you',
  status: 'active',
  eventTitle: 'Neon Nights',
  eventSlug: 'neon-nights',
  startsAt: '2027-02-03T14:00:00.000Z',
  endsAt: '2027-02-03T20:00:00.000Z',
  posterUrl: null,
  bookingReference: 'C1-ABC',
  venueName: 'The Glass House',
  venueCity: 'Mumbai',
};
const past = { startsAt: '2026-06-01T14:00:00.000Z', endsAt: '2026-06-01T20:00:00.000Z' };

describe('toTicketWallet', () => {
  it('groups passes from one booking and formats them in Indian time', () => {
    const wallet = toTicketWallet([ticket, { ...ticket, id: 't2' }], NOW);
    expect(wallet.pastTickets).toEqual([]);
    expect(wallet.upcomingTickets).toHaveLength(1);
    expect(wallet.upcomingTickets[0]).toMatchObject({
      ticketCount: 2,
      date: 'Wednesday, Feb 3, 2027',
      time: '07:30 PM IST',
      isVip: true,
      qrPayload: 'C1-ABC',
    });
  });

  it('files used, cancelled and finished passes under history', () => {
    const wallet = toTicketWallet(
      [
        { ...ticket, id: 'a', orderId: 'a', status: 'used' },
        { ...ticket, id: 'b', orderId: 'b', status: 'cancelled' },
        { ...ticket, id: 'c', orderId: 'c', ...past },
      ],
      NOW,
    );
    expect(wallet.upcomingTickets).toEqual([]);
    expect(wallet.pastTickets.map(({ status }) => status).toSorted()).toEqual([
      'active',
      'cancelled',
      'used',
    ]);
  });

  it('keeps postponed events current and leaves out passes given away', () => {
    const wallet = toTicketWallet(
      [
        { ...ticket, startsAt: null, endsAt: null },
        { ...ticket, id: 'x', orderId: 'x', ownership: 'transferred' },
      ],
      NOW,
    );
    expect(wallet.upcomingTickets).toHaveLength(1);
    expect(wallet.upcomingTickets[0]?.date).toBe('Date to be announced');
    expect(wallet.pastTickets).toEqual([]);
  });
});

describe('profile', () => {
  it('counts an event as attended only when the pass was scanned', () => {
    const lists = toProfileEventLists(
      [
        ticket,
        { ...ticket, id: 't2' },
        { ...ticket, id: 'used', eventId: 'e2', status: 'used', ...past },
        { ...ticket, id: 'missed', eventId: 'e3', ...past },
      ],
      NOW,
    );
    expect(lists.upcomingEvents.map(({ id }) => id)).toEqual(['e1']);
    expect(lists.attendedEvents.map(({ id }) => id)).toEqual(['e2']);
  });

  it('shows account details and hides the placeholder address of phone accounts', () => {
    const user: User = {
      id: 'u1',
      email: 'riya@example.com',
      displayName: 'Riya Kapoor',
      role: 'guest',
      avatarUrl: null,
    };
    const details: ProfileDetails = {
      displayName: '',
      city: 'Pune',
      instagram: '',
      gender: null,
      phoneNumber: '+919876543210',
      memberSince: null,
    };
    expect(toProfileIdentity(user, details)).toMatchObject({
      displayName: 'Riya Kapoor',
      initials: 'RK',
      phoneNumber: '98765 43210',
      signInMethod: 'Email',
    });
    expect(
      toProfileIdentity({ ...user, email: '919876543210@phone.thec1rcle.invalid' }, details),
    ).toMatchObject({ email: '', signInMethod: 'Phone number' });
  });
});
