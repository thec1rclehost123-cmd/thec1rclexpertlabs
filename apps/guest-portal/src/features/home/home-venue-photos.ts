import 'server-only';

import { createApiClient } from '@c1rcle/api-client';
import { venuePublicDetailDtoSchema } from '@c1rcle/contracts';

import type { HomeVenue } from './home-sections';

/** Photos are a bonus: a slow or failing answer leaves the tile with its lettering. */
export async function loadVenuePhotos(
  venues: readonly HomeVenue[],
): Promise<ReadonlyMap<string, string>> {
  const client = createApiClient({ maxRetries: 0, timeoutMs: 2_500 });
  const photos = await Promise.all(
    venues.map(({ slug }) =>
      client
        .get({
          path: `/api/v2/public/venues/${encodeURIComponent(slug)}`,
          schema: venuePublicDetailDtoSchema,
        })
        .then(
          (venue) => [slug, venue.photoUrl] as const,
          () => [slug, null] as const,
        ),
    ),
  );
  return new Map(photos.flatMap(([slug, photo]) => (photo ? [[slug, photo] as const] : [])));
}
