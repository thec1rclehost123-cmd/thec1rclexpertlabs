import { InvalidOperationError } from '../errors.js';

import type { Event } from './event.js';

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const ACTIVE_ADMISSION_STATUSES = new Set(['published', 'sales_paused', 'started']);
const ACTIVE_SALE_STATUSES = new Set(['published', 'started']);

/** How long an event without an end time is taken to run. See docs/api-contracts/event-times.md. */
export const EVENT_DEFAULT_DURATION_MS = 6 * HOUR_MS;

/**
 * The one place that decides when an event ends. Every "is it over", "is it on"
 * and "does it clash" check goes through here, so none of them can disagree.
 *
 * Retained dates on a postponed event are historical, never an announced replacement date.
 */
export function eventEffectiveEndAt(event: Pick<Event, 'startAt' | 'endAt'>): number {
  return event.endAt == null
    ? Date.parse(event.startAt) + EVENT_DEFAULT_DURATION_MS
    : Date.parse(event.endAt);
}

/** `eventEffectiveEndAt` as an ISO instant; an unreadable date stays unreadable. */
export function eventEffectiveEndIso(event: Pick<Event, 'startAt' | 'endAt'>): string {
  const end = eventEffectiveEndAt(event);
  return Number.isFinite(end) ? new Date(end).toISOString() : 'invalid';
}

/** True once the event is over. A start date in the past does not mean that. */
export function hasEventEnded(event: Pick<Event, 'startAt' | 'endAt'>, now: Date): boolean {
  return now.getTime() >= eventEffectiveEndAt(event);
}

/** On right now: a 9 PM to 1 AM event is still in progress at 12:30 AM. */
export function isEventInProgress(
  event: Pick<Event, 'startAt' | 'endAt' | 'status'>,
  now: Date,
): boolean {
  return (
    ACTIVE_ADMISSION_STATUSES.has(event.status) &&
    now.getTime() >= Date.parse(event.startAt) &&
    !hasEventEnded(event, now)
  );
}

/** Order only, never length: overnight and multi-day events are valid. */
export function assertEventEndsAfterStart(startAt: string, endAt: string | null): void {
  if (!Number.isFinite(Date.parse(startAt))) {
    throw new InvalidOperationError('Enter a valid start time.', {
      startAt: ['Enter a valid start time.'],
    });
  }
  if (endAt !== null && !(Date.parse(endAt) > Date.parse(startAt))) {
    const message = 'End time must be after the start time.';
    throw new InvalidOperationError(message, { endAt: [message] });
  }
}

/** A new or moved event must start later than now; `endAt` is checked separately. */
export function assertEventStartsInFuture(startAt: string, now: Date): void {
  if (!(Date.parse(startAt) > now.getTime())) {
    const message = 'Please choose a start date and time in the future.';
    throw new InvalidOperationError(message, { startAt: [message] });
  }
}

export function eventAdmissionClosesAt(event: Pick<Event, 'startAt' | 'endAt'>): number {
  return eventEffectiveEndAt(event) - 5 * MINUTE_MS;
}

/** Returns a reason when a new online sale or entitlement must be rejected. */
export function eventSalesUnavailableReason(event: Event, now: Date): string | null {
  if (!ACTIVE_SALE_STATUSES.has(event.status)) {
    if (event.status === 'postponed')
      return 'This event is postponed. A new date has not been announced.';
    if (event.status === 'ended') return 'This event has ended.';
    return 'This event is not on sale';
  }
  const start = Date.parse(event.startAt);
  const end = eventEffectiveEndAt(event);
  if (
    !Number.isFinite(now.getTime()) ||
    !Number.isFinite(start) ||
    !Number.isFinite(end) ||
    end <= start
  ) {
    return 'The event schedule is unavailable.';
  }
  if (now.getTime() >= end) return 'Online sales have ended.';
  return null;
}

function eventUnavailableReason(event: Event, now: Date): string | null {
  if (!ACTIVE_ADMISSION_STATUSES.has(event.status)) {
    return event.status === 'postponed'
      ? 'This event is postponed. A new date has not been announced.'
      : 'This event is unavailable for admission.';
  }
  const start = Date.parse(event.startAt);
  const end = eventEffectiveEndAt(event);
  if (
    !Number.isFinite(now.getTime()) ||
    !Number.isFinite(start) ||
    !Number.isFinite(end) ||
    end <= start
  ) {
    return 'The event schedule is unavailable.';
  }
  if (now.getTime() >= eventAdmissionClosesAt(event)) return 'Admission has closed.';
  return null;
}

export function eventAdmissionUnavailableReason(event: Event, now: Date): string | null {
  const unavailable = eventUnavailableReason(event, now);
  if (unavailable) return unavailable;
  const opensAt = event.entryRules?.doorsOpenAt
    ? Date.parse(event.entryRules.doorsOpenAt)
    : Date.parse(event.startAt);
  if (!Number.isFinite(opensAt) || now.getTime() < opensAt) return 'Admission has not opened yet.';
  return null;
}

export function eventQrUnavailableReason(event: Event, now: Date): string | null {
  const unavailable = eventUnavailableReason(event, now);
  if (unavailable) return unavailable;
  return now.getTime() < Date.parse(event.startAt) - 24 * HOUR_MS
    ? 'Your QR becomes available 24 hours before the event starts.'
    : null;
}

export function eventTransferUnavailableReason(event: Event, now: Date): string | null {
  const unavailable = eventUnavailableReason(event, now);
  if (unavailable) return unavailable;
  return now.getTime() >= Date.parse(event.startAt) - 5 * MINUTE_MS
    ? 'Transfers close 5 minutes before the event starts.'
    : null;
}

/** Corrections do not create refund-remedy rights; a venue move always does. */
export function isMaterialEventChange(previous: Event, updated: Event): boolean {
  return (
    previous.venueId !== updated.venueId ||
    Math.abs(Date.parse(updated.startAt) - Date.parse(previous.startAt)) > 12 * HOUR_MS
  );
}
