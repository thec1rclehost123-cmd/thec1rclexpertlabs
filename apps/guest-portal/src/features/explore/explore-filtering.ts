import type { ExploreEvent, ExploreFilters } from './types/explore.types';

function dayKey(value: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(value);
}

function isUpcomingWeekend(startsAt: string, now: Date): boolean {
  const event = new Date(startsAt);
  if (Number.isNaN(event.getTime())) return false;
  // Use the product timezone's calendar boundaries, independent of the device.
  const istOffsetMs = 330 * 60_000;
  const istNow = new Date(now.getTime() + istOffsetMs);
  const currentDay = istNow.getUTCDay();
  const daysUntilSaturday = currentDay === 0 ? -1 : (6 - currentDay + 7) % 7;
  const saturday = new Date(istNow);
  saturday.setUTCDate(istNow.getUTCDate() + daysUntilSaturday);
  saturday.setUTCHours(0, 0, 0, 0);
  saturday.setTime(saturday.getTime() - istOffsetMs);
  const monday = new Date(saturday);
  monday.setUTCDate(saturday.getUTCDate() + 2);
  return event >= saturday && event < monday;
}

/** New Year's Eve, by the calendar in India. */
export function isNewYearsEve(startsAt: string): boolean {
  const date = new Date(startsAt);
  return !Number.isNaN(date.getTime()) && dayKey(date).endsWith('-12-31');
}

export function isFreeEvent(event: ExploreEvent): boolean {
  return event.price ? event.price.amountPaise === 0 : event.isFree === true;
}

/** An unknown price goes last: it is not the lowest one. */
function priceRank(event: ExploreEvent): number {
  if (event.price) return event.price.amountPaise;
  return event.isFree ? 0 : Number.MAX_SAFE_INTEGER;
}

export function filterExploreEvents(
  events: readonly ExploreEvent[],
  filters: ExploreFilters,
  now = new Date(),
): ExploreEvent[] {
  const search = filters.search.trim().toLowerCase();
  const today = dayKey(now);
  return events
    .filter((event) => {
      const searchable =
        `${event.title} ${event.category} ${event.venue} ${event.city}`.toLowerCase();
      if (search && !searchable.includes(search)) return false;
      if (filters.city && event.cityKey !== filters.city) return false;
      if (filters.category && event.category !== filters.category) return false;
      if (filters.date === 'today' && dayKey(new Date(event.startsAt)) !== today) return false;
      if (filters.date === 'weekend' && !isUpcomingWeekend(event.startsAt, now)) return false;
      if (filters.date === 'nye' && !isNewYearsEve(event.startsAt)) return false;
      if (filters.free && !isFreeEvent(event)) return false;
      return true;
    })
    .toSorted((left, right) => {
      if (filters.sort === 'newest') return Date.parse(right.startsAt) - Date.parse(left.startsAt);
      if (filters.sort === 'price-low') {
        return (
          priceRank(left) - priceRank(right) ||
          Date.parse(left.startsAt) - Date.parse(right.startsAt)
        );
      }
      return Date.parse(left.startsAt) - Date.parse(right.startsAt);
    });
}

export function deriveCategories(events: readonly ExploreEvent[]): string[] {
  return [...new Set(events.map((event) => event.category))].toSorted();
}

/** The mapping's word for an event without a type reads as "Other". */
export function categoryLabel(category: string): string {
  return category === 'Events' ? 'Other' : category;
}

/** A name for a city in the address bar that has no events, so no proper name either. */
export function cityName(key: string): string {
  const letters = key.replace(/[^a-z]/g, '').slice(0, 24);
  return letters ? `${letters.slice(0, 1).toUpperCase()}${letters.slice(1)}` : 'this city';
}

export function countEvents(count: number): string {
  return `${String(count)} ${count === 1 ? 'event' : 'events'}`;
}

export interface VenueMatch {
  readonly slug: string;
  readonly name: string;
  readonly city: string;
}

/** Venues of the given events whose own name matches. The server has no venue search yet. */
export function matchVenues(events: readonly ExploreEvent[], search: string): VenueMatch[] {
  const words = search.trim().toLowerCase();
  if (!words) return [];
  const venues = new Map<string, VenueMatch>();
  for (const event of events) {
    if (event.venueSlug && event.venue.toLowerCase().includes(words)) {
      venues.set(event.venueSlug, {
        slug: event.venueSlug,
        name: event.venue,
        city: event.cityKey ? event.city : '',
      });
    }
  }
  return [...venues.values()];
}

export function filtersToQuery(filters: ExploreFilters): string {
  const query = new URLSearchParams();
  if (filters.search) query.set('q', filters.search);
  if (filters.city) query.set('city', filters.city);
  if (filters.category) query.set('category', filters.category);
  if (filters.date !== 'any') query.set('date', filters.date);
  if (filters.sort !== 'soonest') query.set('sort', filters.sort);
  return query.toString();
}
