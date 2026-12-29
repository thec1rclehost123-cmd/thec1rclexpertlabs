import { describe, expect, it } from 'vitest';

import { pickForYou, pickFree, pickVenues, SCENES, sceneHref } from './home-sections';

import type { ExploreEvent } from '@/features/explore/types/explore.types';

const night = (index: number, over: Partial<ExploreEvent> = {}): ExploreEvent => ({
  id: String(index),
  slug: `night-${String(index)}`,
  title: `Night ${String(index)}`,
  category: 'House',
  image: '/poster.webp',
  startsAt: '2027-01-02T16:30:00.000Z',
  venueId: 'v',
  venueSlug: 'the-basement',
  venue: 'The Basement',
  city: 'Pune',
  cityKey: 'pune',
  price: null,
  availability: 'available',
  availableQuantity: null,
  ...over,
});
const nights = (count: number, over?: Partial<ExploreEvent>) =>
  Array.from({ length: count }, (_, index) => night(index, over));
const ids = (events: readonly ExploreEvent[]) => events.map((event) => event.id).join();

describe('home sections', () => {
  it('fills For you with nights the ring has no room for, then the soonest ones', () => {
    expect(ids(pickForYou(nights(20)))).toBe('7,8,9,10,11');
    expect(ids(pickForYou(nights(9)))).toBe('0,1,2,7,8');
    expect(ids(pickForYou(nights(4)))).toBe('0,1,2,3');
    expect(pickForYou(nights(2))).toEqual([]);
  });

  it('shows free nights only when there are enough and some nights are paid', () => {
    const free = nights(3, { isFree: true });
    expect(ids(pickFree([...free, night(9)]))).toBe('0,1,2');
    expect(pickFree(free)).toEqual([]);
    expect(pickFree([...free.slice(0, 2), night(9)])).toEqual([]);
  });

  it('puts the busiest venues first and skips nights without a venue page', () => {
    const venues = pickVenues([
      night(0, { venue: 'Kila Hall', venueSlug: 'kila-hall' }),
      ...nights(2),
      night(3, { venue: 'Venue TBA' }),
      night(4, { venue: 'A house', venueSlug: null }),
    ]);
    expect(venues.map((venue) => venue.slug)).toEqual(['the-basement', 'kila-hall']);
  });

  it('links a scene to the spelling the hosts used', () => {
    const hiphop = SCENES[2];
    expect(sceneHref(hiphop, [night(0, { category: 'Hip Hop' })])).toBe(
      '/search?category=Hip%20Hop',
    );
    expect(sceneHref(hiphop, nights(1))).toBe('/search?category=Hip-hop');
  });
});
