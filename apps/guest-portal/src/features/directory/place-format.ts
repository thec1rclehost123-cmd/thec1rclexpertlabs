import { eventPriceLabel } from '@/components/ui/EventCards';
import { formatEventTime, formatShortDay } from '@/features/event-detail/event-detail-format';

import type { ExploreEvent } from '@/features/explore/types/explore.types';
import type { VenuePublicDetailDto } from '@c1rcle/contracts';

const FALLBACK_IMAGE = '/c1rcle-logo.webp';
const FALLBACK_CITY = 'Location unavailable';
const FALLBACK_VENUE = 'Venue TBA';
/** A longer text gets its own About section instead of sitting under the name. */
const SHORT_TEXT = 160;

export function posterOf(event: ExploreEvent | undefined): string | null {
  return event?.image && event.image !== FALLBACK_IMAGE ? event.image : null;
}

export function cityOf(event: ExploreEvent): string {
  return event.city === FALLBACK_CITY ? '' : event.city.trim();
}

/** The one city all of these are in, or nothing when they differ or it isn't known. */
export function sharedCity(cities: readonly string[]): string {
  const [first = ''] = cities;
  return cities.every((city) => city.toLowerCase() === first.toLowerCase()) ? first : '';
}

export function countLabel(count: number): string {
  return count === 1 ? '1 event' : `${String(count)} events`;
}

export function nightWhen(event: ExploreEvent): string {
  return event.salesStatus === 'postponed' || event.eventStatus === 'postponed'
    ? 'New date to come'
    : `${formatShortDay(event.startsAt)} at ${formatEventTime(event.startsAt)}`;
}

export function nightWhere(event: ExploreEvent): string {
  return [event.venue === FALLBACK_VENUE ? 'Venue to be announced' : event.venue, cityOf(event)]
    .filter(Boolean)
    .join(', ');
}

export function nightAction(event: ExploreEvent): string {
  const label = eventPriceLabel(event);
  if (event.salesStatus && event.salesStatus !== 'on_sale') return label;
  if (label === 'Free') return 'Free entry';
  return event.price ? `Get tickets, ${label}` : label;
}

export interface VenueWhere {
  readonly main: string;
  readonly rest: string;
  readonly directions: string;
  readonly map: string;
}

/** Nothing when the server has no address, so nobody is sent to the wrong place. */
export function venueWhere(venue: VenuePublicDetailDto): VenueWhere | null {
  const { street, state, zip, country, lat, lng } = venue.address;
  const clean = (value: string | null | undefined) => value?.trim() ?? '';
  const city = clean(venue.address.city) || clean(venue.city);
  const parts = [street, city, state, zip, country].map(clean).filter(Boolean);
  const point = lat !== undefined && lng !== undefined ? `${String(lat)},${String(lng)}` : null;
  if (!parts.length && !point) return null;
  const query = encodeURIComponent(point ?? [venue.name, ...parts].join(', '));
  return {
    main: parts[0] ?? venue.name,
    rest: parts.slice(1).join(', '),
    directions: `https://www.google.com/maps/dir/?api=1&destination=${query}`,
    map: `https://www.google.com/maps/search/?api=1&query=${query}`,
  };
}

export function venueWords(venue: VenuePublicDetailDto): { line: string; about: string } {
  const city = venue.address.city?.trim() ?? venue.city?.trim() ?? '';
  const text = venue.description.trim();
  const short = text.length <= SHORT_TEXT && !text.includes('\n');
  return {
    line: [city ? `${city}.` : '', short ? text : ''].filter(Boolean).join(' '),
    about: short ? '' : text,
  };
}
