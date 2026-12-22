// FIXTURE_ONLY: Temporary frontend development data.
// Must never be used as an API failure fallback.
//
// Single source for every fixture event. Explore cards, event detail pages and
// checkout all derive from this list, so title, date, venue and price always
// agree between them (the "card says ₹1,499, page says ₹800" class of bug).

import type { EventAccentTone } from '@/features/event-detail/types/event-detail.types';

export interface CatalogTicketTier {
  id: string;
  name: string;
  description: string;
  /** 0 means free admission. */
  pricePaise: number;
  maximumQuantity: number;
}

export interface CatalogEvent {
  id: string;
  slug: string;
  title: string;
  category: string;
  image: string;
  accentTone: EventAccentTone;
  startsAt: string;
  endsAt: string;
  venue: string;
  venueId: string;
  address: string;
  city: string;
  cityKey: string;
  badge?: 'Trending' | 'Live';
  tiers: readonly CatalogTicketTier[];
}

export const eventCatalog: readonly CatalogEvent[] = [
  {
    id: 'neon-nights',
    slug: 'neon-nights',
    title: 'Neon Nights',
    category: 'Nightlife',
    image: '/events/neon-nights.webp',
    accentTone: 'pink',
    startsAt: '2027-09-11T21:00:00+05:30',
    endsAt: '2027-09-12T01:00:00+05:30',
    venue: 'The Glass House',
    venueId: 'the-glass-house-mumbai',
    address: 'Lower Parel, Mumbai',
    city: 'Mumbai',
    cityKey: 'mumbai',
    badge: 'Trending',
    tiers: [
      {
        id: 'general',
        name: 'General Admission',
        description: 'Entry for one',
        pricePaise: 149900,
        maximumQuantity: 6,
      },
      {
        id: 'vip',
        name: 'VIP',
        description: 'Priority entry and lounge access',
        pricePaise: 249900,
        maximumQuantity: 4,
      },
    ],
  },
  {
    id: 'rooftop-jazz',
    slug: 'rooftop-jazz',
    title: 'Rooftop Jazz',
    category: 'Music',
    image: '/events/rooftop-jazz.webp',
    accentTone: 'purple',
    startsAt: '2027-09-17T19:30:00+05:30',
    endsAt: '2027-09-17T23:30:00+05:30',
    venue: 'Skyline Social',
    venueId: 'skyline-social',
    address: 'Koregaon Park, Pune',
    city: 'Pune',
    cityKey: 'pune',
    tiers: [
      {
        id: 'standing',
        name: 'Standing',
        description: 'Entry for one',
        pricePaise: 99900,
        maximumQuantity: 6,
      },
      {
        id: 'table-seat',
        name: 'Table Seat',
        description: 'Reserved seat near the stage',
        pricePaise: 179900,
        maximumQuantity: 4,
      },
    ],
  },
  {
    id: 'techno-bunker',
    slug: 'techno-bunker',
    title: 'Techno Bunker',
    category: 'Afters',
    image: '/events/techno-bunker.webp',
    accentTone: 'red',
    startsAt: '2027-09-24T23:00:00+05:30',
    endsAt: '2027-09-25T04:00:00+05:30',
    venue: 'Sector 9',
    venueId: 'sector-9',
    address: 'Indiranagar, Bengaluru',
    city: 'Bengaluru',
    cityKey: 'bengaluru',
    badge: 'Trending',
    tiers: [
      {
        id: 'early-entry',
        name: 'Early Entry',
        description: 'Entry before midnight',
        pricePaise: 179900,
        maximumQuantity: 6,
      },
      {
        id: 'late-entry',
        name: 'Late Entry',
        description: 'Entry after midnight',
        pricePaise: 219900,
        maximumQuantity: 6,
      },
    ],
  },
  {
    id: 'art-collective',
    slug: 'art-collective',
    title: 'Art Collective',
    category: 'Art',
    image: '/events/art-collective.webp',
    accentTone: 'red',
    startsAt: '2027-10-02T16:00:00+05:30',
    endsAt: '2027-10-02T22:00:00+05:30',
    venue: 'The Mill',
    venueId: 'the-mill-mumbai',
    address: 'Colaba, Mumbai',
    city: 'Mumbai',
    cityKey: 'mumbai',
    tiers: [
      {
        id: 'free-entry',
        name: 'Free Entry',
        description: 'RSVP required',
        pricePaise: 0,
        maximumQuantity: 4,
      },
    ],
  },
  {
    id: 'indie-jam',
    slug: 'indie-jam',
    title: 'Indie Jam',
    category: 'Live Music',
    image: '/events/indie-jam.webp',
    accentTone: 'red',
    startsAt: '2027-10-09T20:00:00+05:30',
    endsAt: '2027-10-09T23:59:00+05:30',
    venue: 'The Courtyard',
    venueId: 'the-courtyard-pune',
    address: 'Kalyani Nagar, Pune',
    city: 'Pune',
    cityKey: 'pune',
    tiers: [
      {
        id: 'general',
        name: 'General Admission',
        description: 'Entry for one',
        pricePaise: 79900,
        maximumQuantity: 6,
      },
      {
        id: 'front-row',
        name: 'Front Row',
        description: 'Standing area in front of the stage',
        pricePaise: 129900,
        maximumQuantity: 4,
      },
    ],
  },
  {
    id: 'sunday-soul',
    slug: 'sunday-soul',
    title: 'Sunday Soul',
    category: 'Community',
    image: '/events/sunday-soul.webp',
    accentTone: 'orange',
    startsAt: '2027-10-17T11:00:00+05:30',
    endsAt: '2027-10-17T18:00:00+05:30',
    venue: 'Garden City Club',
    venueId: 'garden-city-club',
    address: 'Lavelle Road, Bengaluru',
    city: 'Bengaluru',
    cityKey: 'bengaluru',
    tiers: [
      {
        id: 'community-pass',
        name: 'Community Pass',
        description: 'RSVP required',
        pricePaise: 0,
        maximumQuantity: 4,
      },
    ],
  },
];

export function findCatalogEvent(eventId: string): CatalogEvent | undefined {
  return eventCatalog.find((event) => event.id === eventId || event.slug === eventId);
}

/** Lowest tier price in paise; 0 when the event has free admission. */
export function startingPricePaise(event: Pick<CatalogEvent, 'tiers'>): number {
  return Math.min(...event.tiers.map((tier) => tier.pricePaise));
}

/** True once the event's end time has passed — it must no longer be bookable. */
export function hasEventEnded(event: { endsAt: string }, now: number = Date.now()): boolean {
  return Date.parse(event.endsAt) <= now;
}
