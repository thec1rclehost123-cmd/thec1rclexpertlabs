import { PRODUCT_TIME_ZONE } from '@c1rcle/contracts';

import type { CalendarDayState } from '@/data/partner-data-source';

/** Today's date (YYYY-MM-DD) on the product's IST calendar. */
export function todayInIndia(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: PRODUCT_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

/** True when a YYYY-MM-DD date is before today in IST; events cannot be created there. */
export function isPastEventDate(date: string, today: string = todayInIndia()): boolean {
  return Boolean(date) && date < today;
}

/**
 * Venue owners may create events on empty dates even when no explicit open
 * slot has been configured. Hosts still require an open venue slot.
 */
export function canSelectEventDate(
  state: CalendarDayState,
  role: 'venue' | 'host',
  hasOpenSlot = false,
): boolean {
  return (
    state === 'available' ||
    (role === 'host' && hasOpenSlot) ||
    (role === 'venue' && state === 'unavailable')
  );
}
