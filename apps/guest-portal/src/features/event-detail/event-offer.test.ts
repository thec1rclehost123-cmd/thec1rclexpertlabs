import { describe, expect, it } from 'vitest';

import { contrastWithWhite, isPalePoster, pickEventColour } from './event-colour';
import { eventFacts, formatClock, formatEventDay } from './event-detail-format';
import { acceptsPrivateCode, eventOffer } from './event-offer';
import { eventDetailFixtures } from './fixtures/event-detail.fixture';

import type { EventDetailFixture, EventDetailTicketTier } from './types/event-detail.types';

function night(changes: Partial<EventDetailFixture> = {}): EventDetailFixture {
  const [base] = eventDetailFixtures;
  if (!base) throw new Error('fixture missing');
  return { ...base, ...changes };
}
const tier: EventDetailTicketTier = {
  id: 't',
  name: 'General',
  description: '',
  price: { amountPaise: 90_000, currency: 'INR' },
  availabilityLabel: '',
};
const filled = (red: number, green: number, blue: number) =>
  Array.from({ length: 64 }, () => [red, green, blue, 255]).flat();

describe('eventOffer', () => {
  it.each([
    ['completed', {}, 'See other nights', 'This night is over', true],
    ['cancelled', {}, 'See other nights', 'This night is cancelled', true],
    ['postponed', {}, 'See other nights', 'This night is postponed', false],
    ['paused', {}, 'See other nights', 'Ticket sales are paused', false],
    ['scheduled', { salesStatus: 'sold_out' }, 'See other nights', 'This night is sold out', false],
    ['scheduled', { salesStatus: 'ended' }, 'See other nights', 'Online sales have ended', false],
    [
      'scheduled',
      { salesStatus: 'not_yet_available' },
      'Save this night',
      'Tickets aren’t on sale yet',
      false,
    ],
    [
      'scheduled',
      { salesStatus: 'temporarily_held' },
      'Check again',
      'Every ticket is in someone’s cart',
      false,
    ],
    ['scheduled', { ticketTiers: [] }, 'See other nights', 'No tickets to show right now', false],
  ] as const)('never sells when %s %o', (lifecycle, changes, label, title, over) => {
    const offer = eventOffer(night({ lifecycle, ...changes }));
    expect(offer).toMatchObject({ label, over, notice: { title } });
    expect(offer.action).not.toBe('tickets');
  });

  it('shows the lowest price that can really be bought', () => {
    const offer = eventOffer(
      night({
        ticketTiers: [
          {
            ...tier,
            price: { amountPaise: 50_000, currency: 'INR' },
            availabilityStatus: 'sold_out',
          },
          tier,
        ],
      }),
    );
    expect(offer).toMatchObject({ action: 'tickets', label: 'Get tickets', detail: 'from ₹900' });
  });

  it('separates free nights from nights with some free entry', () => {
    const free = { ...tier, price: null };
    expect(eventOffer(night({ ticketTiers: [free] })).label).toBe('Count me in');
    expect(eventOffer(night({ ticketTiers: [free, tier] }))).toMatchObject({
      label: 'Get tickets',
      detail: 'from Free',
    });
  });

  it('offers the code box only while a code could help', () => {
    expect(acceptsPrivateCode(night())).toBe(true);
    expect(acceptsPrivateCode(night({ lifecycle: 'cancelled' }))).toBe(false);
  });
});

describe('event page wording', () => {
  it('writes days and times in India time', () => {
    const now = Date.parse('2026-12-28T00:00:00Z');
    expect(formatEventDay('2027-01-02T19:30:00.000Z', now)).toBe('Sunday, 3 January');
    expect(formatEventDay('2027-10-02T10:30:00.000Z', now)).toContain('2027');
    expect(formatClock('00:30')).toBe('12:30 AM');
    expect(formatClock('12:00')).toBe('12 PM');
  });

  it('leaves out every fact the host did not give', () => {
    expect(eventFacts(night({ endsAt: night().startsAt }))).toEqual([]);
    expect(eventFacts(night({ refundPolicy: { kind: 'no_refunds' } }))).toContainEqual({
      label: 'Refunds',
      value: 'No refunds for this night.',
    });
    const free = night({
      endsAt: night().startsAt,
      ticketTiers: [{ ...tier, price: null }],
      refundPolicy: { kind: 'organizer_reviewed' },
    });
    expect(eventFacts(free)).toEqual([]);
  });
});

describe('poster colour', () => {
  it.each([
    [255, 0, 0],
    [255, 240, 60],
    [40, 220, 90],
    [20, 60, 200],
    [240, 240, 240],
  ])('keeps white text readable for %i %i %i', (red, green, blue) => {
    const colour = pickEventColour(filled(red, green, blue));
    const value = Number.parseInt(colour.slice(1), 16);
    expect(
      contrastWithWhite([value >> 16, (value >> 8) & 255, value & 255]),
    ).toBeGreaterThanOrEqual(7);
  });

  it('spots pale posters', () => {
    expect(isPalePoster(filled(250, 245, 235))).toBe(true);
    expect(isPalePoster(filled(120, 10, 20))).toBe(false);
  });
});
