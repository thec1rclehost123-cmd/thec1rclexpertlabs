// FIXTURE_ONLY: Temporary frontend development data.
// Must never be used as an API failure fallback.

import { eventCatalog, startingPricePaise } from '@/features/events/event-catalog.fixture';

import type { ExploreCity, ExploreEvent } from '../types/explore.types';

// Derived from the shared catalog so cards match the event detail page.
const events: ExploreEvent[] = eventCatalog.map((event) => {
  const fromPaise = startingPricePaise(event);
  return {
    id: event.id,
    slug: event.slug,
    title: event.title,
    category: event.category,
    image: event.image,
    startsAt: event.startsAt,
    endsAt: event.endsAt,
    venue: event.venue,
    city: event.city,
    cityKey: event.cityKey,
    price: fromPaise > 0 ? { amountPaise: fromPaise, currency: 'INR' } : null,
    ...(event.badge ? { badge: event.badge } : {}),
  };
});

const cities: ExploreCity[] = [
  { label: 'All Cities', value: '' },
  { label: 'Mumbai', value: 'mumbai' },
  { label: 'Pune', value: 'pune' },
  { label: 'Bengaluru', value: 'bengaluru' },
];

export const exploreFixture = {
  cities,
  events,
  featuredEvents: events.slice(0, 3),
} as const;
