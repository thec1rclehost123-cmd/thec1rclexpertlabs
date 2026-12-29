import { describe, expect, it } from 'vitest';

import { admits, ticketNote, ticketPrice } from './ticket-step';

import type { BookingTicketTier } from './types/booking.types';

const tier: BookingTicketTier = {
  id: 't',
  name: 'General',
  description: '',
  price: { amountPaise: 150_000, currency: 'INR' },
  maximumQuantity: 10,
  maxPerOrder: 10,
};

describe('ticketNote', () => {
  it('counts only the last few, and never mistakes the order limit for what is left', () => {
    expect(ticketNote(tier, 1)).toBeNull();
    expect(ticketNote({ ...tier, maximumQuantity: 3 }, 0)).toEqual({ text: '3 left', few: true });
    expect(ticketNote({ ...tier, maximumQuantity: 4, maxPerOrder: 4 }, 0)).toBeNull();
    expect(ticketNote({ ...tier, maximumQuantity: 4, maxPerOrder: 4 }, 4)?.text).toBe('4 at most');
  });

  it('says why a ticket cannot be bought', () => {
    const closed = { ...tier, maximumQuantity: 0 };
    expect(ticketNote(closed, 0)?.text).toBe('sold out');
    expect(ticketNote({ ...closed, availabilityStatus: 'temporarily_held' }, 0)?.text).toBe(
      'all on hold',
    );
  });
});

it('shows free tickets and the cover charge', () => {
  expect(ticketPrice({ ...tier, price: { amountPaise: 0, currency: 'INR' } }).amount).toBe('Free');
  expect(ticketPrice({ ...tier, coverAmountPaise: 50_000 }).extra).toBe('+ ₹500 cover each');
});

it('says how many people one ticket lets in', () => {
  expect(admits(tier)).toBe('Admit one');
  expect(admits({ ...tier, audienceType: 'COUPLE' })).toBe('Admit two');
  expect(admits({ ...tier, guestCount: 5, admissionMode: 'bundle' })).toBe('Admit five');
  expect(admits({ ...tier, guestCount: 5, admissionMode: 'per_person' })).toBe('Admit one');
});
