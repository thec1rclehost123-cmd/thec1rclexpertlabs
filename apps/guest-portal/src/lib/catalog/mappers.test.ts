import { describe, expect, it } from 'vitest';

import {
  FALLBACK_IMAGE,
  byDirectoryOrder,
  byFeaturedOrder,
  toDirectoryHost,
  toEventDetail,
  toExploreCities,
  toExploreEvent,
  toImageSrc,
} from './mappers';

import type { ApiEventDetail, ApiTier } from './schemas';

const event: ApiEventDetail = {
  id: 'evt_real',
  organizationId: 'org_1',
  venueId: 'ven_1',
  slug: 'real-night',
  title: 'Real Night',
  summary: 'A night.',
  description: 'First paragraph.\n\nSecond paragraph.',
  imageUrl: 'https://thec1rcle.com/events/neon-nights.webp',
  startAt: '2027-09-11T15:30:00.000Z',
  endAt: null,
  status: 'published',
  salesStatus: 'on_sale',
  tags: ['Trending', 'Nightlife'],
  startingPricePaise: 200000,
  activeStartingPricePaise: 149900,
  publicLocation: { name: 'The Room', city: 'Mumbai' },
  entryRules: { minimumAge: 21, idRequired: true },
  venue: { slug: 'the-room', name: 'The Room', address: { street: 'Colaba', city: 'Mumbai' } },
  organizer: { slug: 'the-host', name: 'The Host' },
};

const tier: ApiTier = {
  id: 'tier_1',
  name: 'General',
  description: 'Entry for one',
  priceInPaise: 149900,
  availabilityStatus: 'available',
  availableQuantity: 100,
  maxPerOrder: 6,
};

describe('catalog mappers', () => {
  it('loads the site’s own artwork locally, keeps other hosts and falls back when missing', () => {
    expect(toImageSrc('https://thec1rcle.com/events/a.webp')).toBe('/events/a.webp');
    expect(toImageSrc('https://cdn.example.com/a.webp')).toBe('https://cdn.example.com/a.webp');
    expect(toImageSrc(null)).toBe(FALLBACK_IMAGE);
  });

  it('maps an event card with its live price, category and badge', () => {
    expect(toExploreEvent(event)).toMatchObject({
      category: 'Nightlife',
      badge: 'Trending',
      venue: 'The Room',
      cityKey: 'mumbai',
      endsAt: '2027-09-11T21:30:00.000Z',
      price: { amountPaise: 149900, currency: 'INR' },
    });
    expect(toExploreEvent({ ...event, activeStartingPricePaise: 0 }).price).toBeNull();
  });

  it('puts events with artwork first and lists each city once', () => {
    const plain = toExploreEvent({ ...event, id: 'plain', imageUrl: null });
    const poster = toExploreEvent(event);
    expect(byFeaturedOrder([plain, poster]).map(({ id }) => id)).toEqual(['evt_real', 'plain']);
    expect(toExploreCities([plain, poster])).toEqual([
      { label: 'All Cities', value: '' },
      { label: 'Mumbai', value: 'mumbai' },
    ]);
  });

  it('maps the event page, limits quantity to stock and hides tiers that cannot be bought', () => {
    const detail = toEventDetail(event, [
      { ...tier, availableQuantity: 2 },
      { ...tier, id: 'gone', availabilityStatus: 'sold_out', availableQuantity: 0 },
    ]);
    expect(detail).toMatchObject({
      address: 'Colaba, Mumbai',
      venueId: 'the-room',
      hostId: 'the-host',
      accentTone: 'pink',
      doorNote: '21+ only. Carry a valid government ID.',
      description: ['First paragraph.', 'Second paragraph.'],
      lifecycle: 'scheduled',
    });
    expect(detail.ticketTiers).toHaveLength(1);
    expect(detail.ticketTiers[0]?.maximumQuantity).toBe(2);
  });

  it.each([
    [{ salesStatus: 'ended' }, 'completed'],
    [{ status: 'cancelled', salesStatus: 'cancelled' }, 'cancelled'],
    [{ salesStatus: 'sales_paused' }, 'paused'],
    [{ salesStatus: 'sold_out' }, 'unavailable'],
  ])('shows %o as %s without anything to buy', (change, lifecycle) => {
    expect(toEventDetail({ ...event, ...change }, []).lifecycle).toBe(lifecycle);
  });

  it('never invents guests, roles or a verified badge for a real partner', () => {
    const detail = toEventDetail(event, [tier]);
    expect(detail.guests).toEqual([]);
    expect(detail.interestedCount).toBe(0);
    const host = toDirectoryHost(
      { id: 'org_1', slug: 'the-host', name: 'The Host', cities: ['Mumbai'], profile: null },
      [event],
      [],
    );
    expect(host).toMatchObject({ role: 'Host', verified: false, city: 'Mumbai', tagline: '' });
    expect(host.events).toHaveLength(1);
  });
});

describe('byDirectoryOrder', () => {
  it('keeps the designed order and puts other entries after it', () => {
    const entries = ['another-club', 'sector-9', 'skyline-social', 'the-glass-house-mumbai'].map(
      (id) => ({ id, coverImage: '/events/a.webp' }),
    );
    expect(byDirectoryOrder(entries).map((entry) => entry.id)).toEqual([
      'the-glass-house-mumbai',
      'skyline-social',
      'sector-9',
      'another-club',
    ]);
  });
});
