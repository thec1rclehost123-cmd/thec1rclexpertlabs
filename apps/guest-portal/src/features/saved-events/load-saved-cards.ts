import 'server-only';

import { createApiClient } from '@c1rcle/api-client';
import { eventPublicDetailDtoSchema } from '@c1rcle/contracts';

import { publicCard, savedCard } from './saved-cards';

import type { ExploreEvent } from '@/features/explore/types/explore.types';
import type { SavedEventPage } from '@c1rcle/contracts/saved-events';

/** Adds venue and price from each public event page. A card falls back to the saved details. */
export async function loadSavedCards(items: SavedEventPage['items']): Promise<ExploreEvent[]> {
  const client = createApiClient();
  return Promise.all(
    items.flatMap(({ event }) =>
      event === null
        ? []
        : [
            client
              .get({
                path: `/api/v2/public/events/${encodeURIComponent(event.id)}`,
                schema: eventPublicDetailDtoSchema,
              })
              .then(publicCard)
              .catch(() => savedCard(event)),
          ],
    ),
  );
}
