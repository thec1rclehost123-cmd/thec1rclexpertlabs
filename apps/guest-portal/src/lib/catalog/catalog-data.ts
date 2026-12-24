import 'server-only';

import { connection } from 'next/server';
import { cache } from 'react';

import { ApiClientError, createApiClient } from '@c1rcle/api-client';

import {
  SAMPLE_COLLABORATORS,
  buildHostPublicProfile,
  buildVenuePublicProfile,
} from '@/features/directory/public-profile-builders';

import {
  byDirectoryOrder,
  toBookingEvent,
  toDirectoryHost,
  toDirectoryVenue,
  toEventDetail,
  toExploreEvent,
} from './mappers';
import { createReadCache } from './read-cache';
import {
  eventDetailSchema,
  eventListSchema,
  hostListSchema,
  hostSchema,
  tierListSchema,
  venueListSchema,
  venueSchema,
} from './schemas';

import type { ApiEvent, ApiVenue } from './schemas';
import type { BookingEventFixture } from '@/features/booking/types/booking.types';
import type {
  HostPublicProfile,
  HostDirectoryProfile,
  VenueDirectoryProfile,
  VenuePublicProfile,
} from '@/features/directory/types/directory.types';
import type { EventDetailFixture } from '@/features/event-detail/types/event-detail.types';
import type { ExploreEvent } from '@/features/explore/types/explore.types';
import type { z } from 'zod';

/**
 * Catalog reads for the guest pages. An API failure throws, so the route's error
 * screen shows (or the last good answer, see `read-cache`); sample data is never substituted. `null` means "not found".
 */
const PAGE_SIZE = 100;
const MAX_PAGES = 5;
const CATALOG_TTL_MS = 5 * 60_000;
/** Ticket stock and prices move faster than the rest of the catalog. */
const TIERS_TTL_MS = 30_000;

/** Kept on `globalThis` because the dev server re-runs this module on every recompile. */
const shared = globalThis as typeof globalThis & {
  guestCatalogCache?: ReturnType<typeof createReadCache>;
};
const cached = (shared.guestCatalogCache ??= createReadCache());

async function read<T>(path: string, schema: z.ZodType<T>, query = {}): Promise<T> {
  // Always per request: a build must not need, or freeze, the live catalog.
  await connection();
  return cached(
    `${path}?${JSON.stringify(query)}`,
    path.endsWith('/tiers') ? TIERS_TTL_MS : CATALOG_TTL_MS,
    () =>
      createApiClient({ maxRetries: 1, timeoutMs: 8_000 }).get({
        path: `/api/v2/public${path}`,
        query,
        schema,
      }),
  );
}

async function readOrNull<T>(path: string, schema: z.ZodType<T>): Promise<T | null> {
  try {
    return await read(path, schema);
  } catch (error) {
    if (error instanceof ApiClientError && (error.status === 404 || error.status === 422)) {
      return null;
    }
    throw error;
  }
}

async function readAll<T>(
  path: string,
  schema: z.ZodType<{ items: T[]; pageInfo: { hasNextPage: boolean } }>,
  query = {},
): Promise<T[]> {
  const items: T[] = [];
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const result = await read(path, schema, {
      ...query,
      limit: PAGE_SIZE,
      ...(page > 0 ? { cursor: String(page * PAGE_SIZE) } : {}),
    });
    items.push(...result.items);
    if (!result.pageInfo.hasNextPage) break;
  }
  return items;
}

const readEvents = cache((): Promise<ApiEvent[]> =>
  readAll('/events', eventListSchema, { sort: 'soonest' }),
);
const readVenues = cache((): Promise<ApiVenue[]> => readAll('/venues', venueListSchema));

/** Upcoming public events, soonest first. */
export async function getCatalogEvents(): Promise<ExploreEvent[]> {
  return (await readEvents()).map(toExploreEvent);
}

export const getCatalogEvent = cache(async (slug: string): Promise<EventDetailFixture | null> => {
  const path = `/events/${encodeURIComponent(slug)}`;
  const event = await readOrNull(path, eventDetailSchema);
  if (event === null) return null;
  // The tiers endpoint refuses events that are not on sale; those show their status.
  const onSale = event.salesStatus === 'on_sale';
  const tiers = onSale ? (await read(`${path}/tiers`, tierListSchema)).items : [];
  return toEventDetail(event, tiers);
});

export async function getCatalogBookingEvent(slug: string): Promise<BookingEventFixture | null> {
  const event = await getCatalogEvent(slug);
  return event?.lifecycle === 'scheduled' ? toBookingEvent(event) : null;
}

export async function getCatalogDirectory(): Promise<{
  hosts: HostDirectoryProfile[];
  venues: VenueDirectoryProfile[];
}> {
  const [events, venues, hosts] = await Promise.all([
    readEvents(),
    readVenues(),
    readAll('/hosts', hostListSchema),
  ]);
  return {
    hosts: byDirectoryOrder(hosts.map((host) => toDirectoryHost(host, events, venues))),
    venues: byDirectoryOrder(venues.map((venue) => toDirectoryVenue(venue, events, venues))),
  };
}

const readHost = cache((slug: string) =>
  readOrNull(`/hosts/${encodeURIComponent(slug)}`, hostSchema),
);

export const getCatalogVenue = cache(async (slug: string): Promise<VenuePublicProfile | null> => {
  const venue = await readOrNull(`/venues/${encodeURIComponent(slug)}`, venueSchema);
  if (venue === null) return null;
  const [events, hosts] = await Promise.all([
    readEvents(),
    Promise.all((SAMPLE_COLLABORATORS[venue.slug] ?? []).map(readHost)),
  ]);
  return buildVenuePublicProfile(toDirectoryVenue(venue, events, [venue]), {
    ...venue,
    collaborators: hosts
      .filter((host) => host !== null)
      .map((host) => toDirectoryHost(host, [], [])),
  });
});

export const getCatalogHost = cache(async (slug: string): Promise<HostPublicProfile | null> => {
  const host = await readHost(slug);
  if (host === null) return null;
  const [events, venues] = await Promise.all([readEvents(), readVenues()]);
  return buildHostPublicProfile(toDirectoryHost(host, events, venues));
});
