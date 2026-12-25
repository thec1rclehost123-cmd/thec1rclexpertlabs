import type { EventOperationsDto } from '@c1rcle/contracts';

const cancellableStatuses = new Set<EventOperationsDto['status']>([
  'draft',
  'review',
  'scheduled',
  'published',
  'sales_paused',
  'postponed',
  'started',
]);

/**
 * Whether the owner can still call this event off. In its own file because the
 * Venue event page runs on the server, which cannot call into a client file.
 */
export function isCancellable(status: EventOperationsDto['status']): boolean {
  return cancellableStatuses.has(status);
}
