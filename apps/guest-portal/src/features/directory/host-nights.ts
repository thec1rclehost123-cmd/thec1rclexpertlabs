import 'server-only';

import { createApiClient } from '@c1rcle/api-client';
import { discoveryFeedDtoSchema, venueDtoSchema } from '@c1rcle/contracts';

import { toExploreEvent } from '@/features/explore/explore-mapping';

import type { ExploreEvent } from '@/features/explore/types/explore.types';
import type { VenueDto } from '@c1rcle/contracts';

/**
 * A host is the organization that owns the event, so their nights are the ones in the public feed
 * with their id. There is no "events of this host" address on the server yet.
 */
export async function loadHostNights(hostId: string): Promise<ExploreEvent[]> {
  const client = createApiClient({ maxRetries: 0, timeoutMs: 10_000 });
  const feed = await client.get({
    path: '/api/v2/public/discovery',
    schema: discoveryFeedDtoSchema,
  });
  const nights = feed.items.filter((event) => event.organizationId === hostId);
  const venueIds = [...new Set(nights.flatMap((event) => event.venueId ?? []))];
  const venues = new Map<string, VenueDto | null>(
    await Promise.all(
      venueIds.map(
        async (id) =>
          [
            id,
            await client
              .get({
                path: `/api/v2/public/venues/by-id/${encodeURIComponent(id)}`,
                schema: venueDtoSchema,
              })
              .catch(() => null),
          ] as const,
      ),
    ),
  );
  return nights.map((event) =>
    toExploreEvent(event, event.venueId ? (venues.get(event.venueId) ?? null) : null, null),
  );
}
