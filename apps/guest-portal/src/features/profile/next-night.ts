import { FALLBACK_IMAGE } from '@/features/event-detail/event-detail-mapping';

import type { ProfileNextNight } from './types/profile.types';
import type { EntitlementDto, EventPublicDetailDto, OrderDto } from '@c1rcle/contracts';

/** Nights that won't happen as booked, so no pass should be put forward for them. */
const NOT_HAPPENING = new Set<EventPublicDetailDto['status']>([
  'cancelled',
  'postponed',
  'archived',
  'ended',
]);

/** The soonest paid night that isn't over and has at least one pass this guest still holds. */
export function nextNight(
  bookings: readonly { order: OrderDto; event: EventPublicDetailDto | null }[],
  tickets: readonly EntitlementDto[],
  userId: string,
  now: number,
): ProfileNextNight | null {
  const passes = new Map<string, number>();
  for (const ticket of tickets) {
    const isMine = !ticket.currentHolderUserId || ticket.currentHolderUserId === userId;
    if (ticket.status !== 'valid' || !isMine) continue;
    passes.set(ticket.orderId, (passes.get(ticket.orderId) ?? 0) + 1);
  }
  const nights = bookings.flatMap(({ order, event }) => {
    const passCount = passes.get(order.id) ?? 0;
    if (
      !event ||
      NOT_HAPPENING.has(event.status) ||
      order.status !== 'paid' ||
      order.eventCancellation !== null ||
      passCount === 0 ||
      Date.parse(event.endAt ?? event.startAt) <= now
    ) {
      return [];
    }
    return [
      {
        id: order.id,
        title: event.title,
        image: event.imageUrl ?? FALLBACK_IMAGE,
        startsAt: event.startAt,
        venue: event.venue?.name ?? event.externalLocation?.name ?? '',
        passCount,
      },
    ];
  });
  return nights.toSorted((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))[0] ?? null;
}
