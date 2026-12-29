import { describe, expect, it } from 'vitest';

import {
  deriveCategories,
  filterExploreEvents,
  filtersToQuery,
  matchVenues,
} from './explore-filtering';

import type { ExploreEvent, ExploreFilters } from './types/explore.types';

const BASE_FILTERS: ExploreFilters = {
  search: '',
  city: '',
  category: '',
  date: 'any',
  sort: 'soonest',
};

const EVENTS: ExploreEvent[] = [
  {
    id: 'evt_1',
    slug: 'pune-jazz',
    title: 'Pune Jazz Night',
    category: 'Music',
    image: '/jazz.webp',
    startsAt: '2026-10-17T14:30:00.000Z',
    venue: 'Blue Room',
    city: 'Pune',
    cityKey: 'pune',
    venueId: null,
    venueSlug: null,
    price: { amountPaise: 120_000, currency: 'INR' },
    availability: 'sold-out',
    availableQuantity: 0,
  },
  {
    id: 'evt_2',
    slug: 'mumbai-design',
    title: 'Design Assembly',
    category: 'Conference',
    image: '/design.webp',
    startsAt: '2026-10-18T05:30:00.000Z',
    venue: 'Dock Hall',
    city: 'Mumbai',
    cityKey: 'mumbai',
    venueId: null,
    venueSlug: null,
    price: { amountPaise: 80_000, currency: 'INR' },
    availability: 'available',
    availableQuantity: 20,
  },
];

describe('filterExploreEvents', () => {
  it('combines search, city, and category filters', () => {
    expect(
      filterExploreEvents(EVENTS, {
        ...BASE_FILTERS,
        search: 'blue',
        city: 'pune',
        category: 'Music',
      }),
    ).toEqual([EVENTS[0]]);
  });

  it('filters today and the upcoming weekend in the product timezone', () => {
    const fridayInIndia = new Date('2026-10-16T06:30:00.000Z');
    expect(
      filterExploreEvents(
        [{ ...EVENTS[0]!, startsAt: '2026-10-16T14:30:00.000Z' }, EVENTS[1]!],
        { ...BASE_FILTERS, date: 'today' },
        fridayInIndia,
      ),
    ).toHaveLength(1);
    expect(
      filterExploreEvents(EVENTS, { ...BASE_FILTERS, date: 'weekend' }, fridayInIndia),
    ).toEqual(EVENTS);
  });

  it('uses IST midnight boundaries for weekend events', () => {
    const saturdayInIndia = { ...EVENTS[0]!, startsAt: '2026-10-16T18:45:00.000Z' };
    const mondayInIndia = { ...EVENTS[1]!, startsAt: '2026-10-18T19:00:00.000Z' };
    expect(
      filterExploreEvents(
        [saturdayInIndia, mondayInIndia],
        { ...BASE_FILTERS, date: 'weekend' },
        new Date('2026-10-16T06:30:00Z'),
      ),
    ).toEqual([saturdayInIndia]);
  });

  it('keeps the current Sunday in This weekend', () => {
    expect(
      filterExploreEvents(
        [EVENTS[1]!],
        { ...BASE_FILTERS, date: 'weekend' },
        new Date('2026-10-18T00:30:00Z'),
      ),
    ).toEqual([EVENTS[1]]);
  });

  it('sorts by soonest, newest, and lowest price without claiming trending data', () => {
    expect(
      filterExploreEvents(EVENTS, { ...BASE_FILTERS, sort: 'soonest' }).map(({ id }) => id),
    ).toEqual(['evt_1', 'evt_2']);
    expect(
      filterExploreEvents(EVENTS, { ...BASE_FILTERS, sort: 'price-low' }).map(({ id }) => id),
    ).toEqual(['evt_2', 'evt_1']);
    expect(
      filterExploreEvents(EVENTS, { ...BASE_FILTERS, sort: 'newest' }).map(({ id }) => id),
    ).toEqual(['evt_2', 'evt_1']);
    expect(filterExploreEvents(EVENTS, BASE_FILTERS).map(({ id }) => id)).toEqual([
      'evt_1',
      'evt_2',
    ]);
  });
});

describe('extra filters', () => {
  const [first, second] = [EVENTS[0]!, EVENTS[1]!];

  it('finds New Year’s Eve by the date in India', () => {
    const early = { ...first, startsAt: '2026-12-30T18:45:00.000Z' };
    const late = { ...second, startsAt: '2026-12-31T18:45:00.000Z' };
    expect(filterExploreEvents([early, late], { ...BASE_FILTERS, date: 'nye' })).toEqual([early]);
  });

  it('keeps only events the server says are free', () => {
    const free = { ...first, price: null, isFree: true };
    const unknown = { ...second, price: null };
    expect(filterExploreEvents([free, unknown], { ...BASE_FILTERS, free: true })).toEqual([free]);
  });

  it('puts an unknown price last, never first', () => {
    const unknown = { ...first, price: null };
    expect(filterExploreEvents([unknown, second], { ...BASE_FILTERS, sort: 'price-low' })).toEqual([
      second,
      unknown,
    ]);
  });

  it('matches venues by their own name, once each', () => {
    const at = { ...first, venueSlug: 'blue-room' };
    expect(matchVenues([at, { ...at, id: 'evt_3' }, second], 'blue')).toEqual([
      { slug: 'blue-room', name: 'Blue Room', city: 'Pune' },
    ]);
    expect(matchVenues([at], ' ')).toEqual([]);
  });
});

describe('explore filter metadata', () => {
  it('derives unique sorted categories', () => {
    expect(deriveCategories([...EVENTS, EVENTS[0]!])).toEqual(['Conference', 'Music']);
  });

  it('persists only active filters in the URL', () => {
    expect(
      filtersToQuery({
        search: 'jazz',
        city: 'pune',
        category: 'Music',
        date: 'weekend',
        sort: 'soonest',
      }),
    ).toBe('q=jazz&city=pune&category=Music&date=weekend');
    expect(filtersToQuery(BASE_FILTERS)).toBe('');
  });
});
