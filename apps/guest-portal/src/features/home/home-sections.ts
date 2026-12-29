import type { ExploreEvent } from '@/features/explore/types/explore.types';

/** The ring holds this many nights, soonest first. */
export const FEATURED_COUNT = 7;
const FOR_YOU_COUNT = 5;
const VENUE_COUNT = 4;
/** Fewer nights than this leave a row looking broken, and the ring already shows them. */
const ROW_MINIMUM = 3;

/** Nights the ring has no room for come first, so a guest sees something new. Always in feed order. */
export function pickForYou(events: readonly ExploreEvent[]): ExploreEvent[] {
  if (events.length < ROW_MINIMUM) return [];
  const later = events.slice(FEATURED_COUNT, FEATURED_COUNT + FOR_YOU_COUNT);
  return [...events.slice(0, FOR_YOU_COUNT - later.length), ...later];
}

/** Left out when every night is free, because the row would only repeat the one above it. */
export function pickFree(events: readonly ExploreEvent[]): ExploreEvent[] {
  const free = events.filter((event) => event.isFree === true);
  return free.length === events.length || free.length < ROW_MINIMUM
    ? []
    : free.slice(0, FOR_YOU_COUNT);
}

export interface HomeVenue {
  readonly slug: string;
  readonly name: string;
  readonly city: string;
}

/** The venues with the most nights coming up. */
export function pickVenues(events: readonly ExploreEvent[]): HomeVenue[] {
  const venues = new Map<string, { venue: HomeVenue; nights: number }>();
  for (const event of events) {
    const name = event.venue.trim();
    const slug = event.venueSlug;
    if (!name || name.toLowerCase() === 'venue tba' || !slug) continue;
    const known = venues.get(slug);
    if (known) known.nights += 1;
    else venues.set(slug, { venue: { slug, name, city: event.city.trim() }, nights: 1 });
  }
  return [...venues.values()]
    .toSorted((left, right) => right.nights - left.nights)
    .slice(0, VENUE_COUNT)
    .map(({ venue }) => venue);
}

export const SCENES = [
  { key: 'bollywood', name: 'Bollywood', word: 'Bollywood', image: 'disco', tags: ['bollywood'] },
  { key: 'techno', name: 'Techno', word: 'TECHNO', image: 'laser', tags: ['techno'] },
  { key: 'hiphop', name: 'Hip-hop', word: 'Hip-hop', image: 'host', tags: ['hiphop', 'rap'] },
  {
    key: 'afro',
    name: 'Afrobeats',
    word: 'Afro\nbeats',
    image: 'gold',
    tags: ['afrobeats', 'afrobeat', 'afro', 'afrohouse'],
  },
  { key: 'live', name: 'Live music', word: 'LIVE', image: 'crowd', tags: ['livemusic', 'live'] },
] as const;

export type Scene = (typeof SCENES)[number];

/** Search matches a category letter for letter, so use the spelling the hosts used when there is one. */
export function sceneHref(scene: Scene, events: readonly ExploreEvent[]): string {
  const tags: readonly string[] = scene.tags;
  const used = events.find((event) =>
    tags.includes(event.category.toLowerCase().replace(/[^a-z0-9]/g, '')),
  );
  return `/search?category=${encodeURIComponent(used?.category ?? scene.name)}`;
}
