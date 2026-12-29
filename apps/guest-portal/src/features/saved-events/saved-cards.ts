import { FALLBACK_IMAGE } from '@/features/event-detail/event-detail-mapping';
import { toExploreEvent } from '@/features/explore/explore-mapping';

import type { ExploreEvent } from '@/features/explore/types/explore.types';
import type { EventPublicDetailDto } from '@c1rcle/contracts';
import type { SavedEventPage } from '@c1rcle/contracts/saved-events';

type SavedItem = SavedEventPage['items'][number];
type SavedEvent = NonNullable<SavedItem['event']>;

const closedStates: Partial<
  Record<SavedEvent['status'], NonNullable<ExploreEvent['salesStatus']>>
> = {
  sales_paused: 'sales_paused',
  postponed: 'postponed',
  cancelled: 'cancelled',
  ended: 'ended',
  archived: 'ended',
};

/** A card from the saved list alone, which has no venue or price. */
export function savedCard(event: SavedEvent): ExploreEvent {
  const salesStatus = closedStates[event.status];
  return {
    id: event.id,
    slug: event.slug,
    title: event.title,
    category: '',
    image: event.imageUrl ?? FALLBACK_IMAGE,
    startsAt: event.startAt,
    eventStatus: event.status,
    venueId: null,
    venueSlug: null,
    venue: '',
    city: '',
    cityKey: '',
    price: null,
    availability: 'unavailable',
    ...(salesStatus ? { salesStatus } : {}),
    availableQuantity: null,
  };
}

/** A card with the venue and price of the event's own page. */
export function publicCard(event: EventPublicDetailDto): ExploreEvent {
  return {
    ...toExploreEvent(event, null, null),
    venue: event.venue?.name ?? event.externalLocation?.name ?? '',
    city: event.venue?.address.city ?? event.externalLocation?.city ?? '',
  };
}

const IST_OFFSET_MS = 330 * 60_000;
const DAY_MS = 24 * 60 * 60_000;
/** A night that began this recently is still going, so it isn't past yet. */
const STILL_ON_MS = 8 * 60 * 60_000;

export type SavedGroup = 'weekend' | 'later' | 'past';

/** Friday to Sunday in India counts as the weekend, wherever the server or phone is. */
export function savedGroup(startsAt: string, now: number): SavedGroup {
  const start = Date.parse(startsAt);
  if (start + STILL_ON_MS < now) return 'past';
  const today = Math.floor((now + IST_OFFSET_MS) / DAY_MS);
  // Day 0 was a Thursday, so this gives 0 on a Friday, 1 on a Saturday and 2 on a Sunday.
  const sinceFriday = (today + 6) % 7;
  const friday = sinceFriday <= 2 ? today - sinceFriday : today + 7 - sinceFriday;
  const night = Math.floor((start + IST_OFFSET_MS) / DAY_MS);
  return night >= friday && night <= friday + 2 ? 'weekend' : 'later';
}
