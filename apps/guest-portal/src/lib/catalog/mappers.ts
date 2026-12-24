import { accentToneFor, directoryRank, guestPresentation, hostPresentation } from './presentation';

import type { ApiEvent, ApiEventDetail, ApiHost, ApiTier, ApiVenue } from './schemas';
import type { BookingEventFixture } from '@/features/booking/types/booking.types';
import type {
  DirectoryEventSummary,
  HostDirectoryProfile,
  VenueDirectoryProfile,
} from '@/features/directory/types/directory.types';
import type {
  EventDetailFixture,
  EventLifecycle,
} from '@/features/event-detail/types/event-detail.types';
import type { ExploreEvent } from '@/features/explore/types/explore.types';

const SITE_ORIGIN = 'https://thec1rcle.com/';
/** Shown when a partner has not uploaded artwork. */
export const FALLBACK_IMAGE = '/home/hero-poster-desktop.jpg';
/** Matches the API: an event without an end time is over six hours after it starts. */
const DEFAULT_DURATION_MS = 6 * 60 * 60 * 1000;
const DEFAULT_MAX_PER_ORDER = 10;

/** Artwork hosted by this site is stored with its public origin; load it locally. */
export function toImageSrc(url: string | null | undefined): string {
  if (!url) return FALLBACK_IMAGE;
  return url.startsWith(SITE_ORIGIN) ? `/${url.slice(SITE_ORIGIN.length)}` : url;
}

const isBadgeTag = (tag: string) => tag.toLowerCase() === 'trending';

function categoryOf(event: ApiEvent): string {
  return event.tags.find((tag) => !isBadgeTag(tag)) ?? 'Event';
}

function endOf(event: ApiEvent): string {
  return event.endAt ?? new Date(Date.parse(event.startAt) + DEFAULT_DURATION_MS).toISOString();
}

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter((word) => !/^(the|a|an)$/i.test(word))
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');
}

export function toExploreEvent(event: ApiEvent): ExploreEvent {
  const pricePaise = event.activeStartingPricePaise ?? event.startingPricePaise ?? 0;
  const city = event.publicLocation?.city ?? '';
  return {
    id: event.id,
    slug: event.slug,
    title: event.title,
    category: categoryOf(event),
    image: toImageSrc(event.imageUrl),
    startsAt: event.startAt,
    endsAt: endOf(event),
    venue: event.publicLocation?.name ?? 'Venue to be announced',
    city,
    cityKey: city.toLowerCase(),
    price: pricePaise > 0 ? { amountPaise: pricePaise, currency: 'INR' } : null,
    ...(event.tags.some(isBadgeTag) ? { badge: 'Trending' as const } : {}),
  };
}

/** Events with their own artwork lead, in date order; the featured slots need a poster. */
export function byFeaturedOrder(events: readonly ExploreEvent[]): ExploreEvent[] {
  return events.toSorted(
    (a, b) => Number(a.image === FALLBACK_IMAGE) - Number(b.image === FALLBACK_IMAGE),
  );
}

/** "All Cities" plus every city that has an event, in the order they appear. */
export function toExploreCities(events: readonly ExploreEvent[]) {
  const cities = new Map(
    events.filter((event) => event.city).map((event) => [event.cityKey, event.city]),
  );
  return [
    { label: 'All Cities', value: '' },
    ...[...cities].map(([value, label]) => ({ label, value })),
  ];
}

function lifecycleOf(event: ApiEvent, tiers: readonly ApiTier[]): EventLifecycle {
  const state = event.salesStatus ?? event.status;
  if (event.status === 'cancelled') return 'cancelled';
  if (event.status === 'ended' || state === 'ended') return 'completed';
  if (state === 'sales_paused' || state === 'postponed') return 'paused';
  return tiers.length > 0 ? 'scheduled' : 'unavailable';
}

function doorNoteOf(event: ApiEvent): string {
  const notes = [
    event.entryRules?.minimumAge ? `${String(event.entryRules.minimumAge)}+ only.` : null,
    event.entryRules?.idRequired ? 'Carry a valid government ID.' : null,
  ].filter((note) => note !== null);
  return notes.length > 0 ? notes.join(' ') : 'Check with the host for entry rules.';
}

export function toEventDetail(
  event: ApiEventDetail,
  allTiers: readonly ApiTier[],
): EventDetailFixture {
  const tiers = allTiers.filter(
    (tier) => tier.availabilityStatus === 'available' && tier.availableQuantity > 0,
  );
  const category = categoryOf(event);
  const city = event.venue?.address.city ?? event.externalLocation?.city ?? '';
  const address = event.venue
    ? [event.venue.address.street, event.venue.address.city].filter(Boolean).join(', ')
    : (event.externalLocation?.address ?? '');
  return {
    id: event.slug,
    slug: event.slug,
    title: event.title,
    category,
    image: toImageSrc(event.imageUrl),
    accentTone: accentToneFor(category),
    startsAt: event.startAt,
    endsAt: endOf(event),
    venue: event.venue?.name ?? event.externalLocation?.name ?? 'Venue to be announced',
    venueId: event.venue?.slug ?? '',
    address: address || 'Address shared by the host',
    city,
    hostId: event.organizer?.slug ?? '',
    host: event.organizer?.name ?? '',
    summary: event.summary,
    description: event.description.split(/\n{2,}/).filter((paragraph) => paragraph.trim()),
    doorNote: doorNoteOf(event),
    lifecycle: lifecycleOf(event, tiers),
    ...guestPresentation(event.id),
    ticketTiers: tiers.map((tier) => ({
      id: tier.id,
      name: tier.name,
      description: tier.description,
      price: tier.priceInPaise > 0 ? { amountPaise: tier.priceInPaise, currency: 'INR' } : null,
      maximumQuantity: Math.min(tier.maxPerOrder ?? DEFAULT_MAX_PER_ORDER, tier.availableQuantity),
    })),
  };
}

export function toBookingEvent(event: EventDetailFixture): BookingEventFixture {
  return {
    id: event.slug,
    title: event.title,
    category: event.category,
    image: event.image,
    accentTone: event.accentTone,
    startsAt: event.startsAt,
    endsAt: event.endsAt,
    venue: event.venue,
    address: event.address,
    city: event.city,
    doorNote: event.doorNote,
    ticketTiers: event.ticketTiers.map((tier) => ({
      ...tier,
      price: tier.price ?? { amountPaise: 0, currency: 'INR' },
    })),
  };
}

/** `venues` resolves an event's venue id to the slug its page uses. */
export function toDirectoryEvent(
  event: ApiEvent,
  venues: readonly ApiVenue[],
): DirectoryEventSummary {
  const card = toExploreEvent(event);
  return {
    id: event.id,
    slug: event.slug,
    title: event.title,
    image: card.image,
    startsAt: event.startAt,
    category: card.category,
    city: card.city,
    venue: card.venue,
    venueId: venues.find((venue) => venue.id === event.venueId)?.slug ?? '',
  };
}

export function toDirectoryVenue(
  venue: ApiVenue,
  events: readonly ApiEvent[],
  venues: readonly ApiVenue[],
): VenueDirectoryProfile {
  const city = venue.address.city ?? venue.city ?? '';
  return {
    id: venue.slug,
    name: venue.name,
    initials: initialsOf(venue.name),
    city,
    address: [venue.address.street, city].filter(Boolean).join(', ') || 'Location to be announced',
    summary: venue.description,
    knownFor: venue.genres,
    coverImage: toImageSrc(venue.photoUrl),
    events: events
      .filter((event) => event.venueId === venue.id)
      .map((event) => toDirectoryEvent(event, venues)),
  };
}

/** The first paragraph of a host's bio is its tagline. */
export function toDirectoryHost(
  host: ApiHost,
  events: readonly ApiEvent[],
  venues: readonly ApiVenue[],
): HostDirectoryProfile {
  const { role, neighborhood, verified } = hostPresentation(host.slug);
  const [tagline = '', ...rest] = (host.profile?.bio ?? '').split(/\n{2,}/);
  return {
    id: host.slug,
    name: host.name,
    initials: initialsOf(host.name),
    verified,
    role,
    city: host.profile?.city ?? host.cities[0] ?? '',
    neighborhood,
    handle: host.profile?.instagram ?? '',
    tagline,
    bio: rest.join('\n\n') || tagline,
    tags: host.profile?.genres ?? [],
    coverImage: toImageSrc(host.profile?.coverUrl ?? host.profile?.photoUrl),
    events: events
      .filter((event) => event.organizationId === host.id)
      .map((event) => toDirectoryEvent(event, venues)),
  };
}

/** The designed order first, then entries with their own artwork, then by name. */
export function byDirectoryOrder<T extends { id: string; coverImage: string }>(
  entries: readonly T[],
): T[] {
  return entries.toSorted(
    (a, b) =>
      directoryRank(a.id) - directoryRank(b.id) ||
      Number(a.coverImage === FALLBACK_IMAGE) - Number(b.coverImage === FALLBACK_IMAGE),
  );
}
