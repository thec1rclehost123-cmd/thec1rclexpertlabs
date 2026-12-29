import { cityOf, posterOf } from './place-format';

import type { ExploreEvent } from '@/features/explore/types/explore.types';

export interface VenueListing {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly city: string;
  /** The list has no venue pictures yet, so the first poster found stands in. */
  readonly image: string | null;
  readonly events: readonly ExploreEvent[];
}

export interface VenueMatch extends VenueListing {
  /** The night that matched the search, so the tile can say why it is there. */
  readonly matchedEvent?: string;
}

export function collectVenues(events: readonly ExploreEvent[]): VenueListing[] {
  const venues = new Map<string, VenueListing>();
  for (const event of events) {
    if (!event.venueId || !event.venueSlug || event.venue === 'Venue TBA') continue;
    const current = venues.get(event.venueId);
    venues.set(event.venueId, {
      id: event.venueId,
      slug: event.venueSlug,
      name: current?.name ?? event.venue,
      city: current?.city ?? cityOf(event),
      image: current?.image ?? posterOf(event),
      events: [...(current?.events ?? []), event],
    });
  }
  return [...venues.values()].sort((left, right) => left.name.localeCompare(right.name));
}

export function findVenues(venues: readonly VenueListing[], search: string): VenueMatch[] {
  const term = search.trim().toLowerCase();
  if (!term) return [...venues];
  return venues.flatMap((venue): VenueMatch[] => {
    if (`${venue.name} ${venue.city}`.toLowerCase().includes(term)) return [venue];
    const matched = venue.events.find((event) => event.title.toLowerCase().includes(term));
    return matched ? [{ ...venue, matchedEvent: matched.title }] : [];
  });
}
