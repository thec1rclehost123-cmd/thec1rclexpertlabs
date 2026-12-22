import { paginatedSchema } from '@c1rcle/api-client';
import {
  PRODUCT_TIME_ZONE,
  PRODUCT_TIME_ZONE_OFFSET_MINUTES,
  organizationDtoSchema,
  venueDtoSchema,
  venueOperationalEventListResponseSchema,
  venueSlotDtoSchema,
  type VenueDto,
  type VenueOperationalEventDto,
  type VenueOperationalEventListResponse,
  type VenueSlotDto,
} from '@c1rcle/contracts';

import { apiClient } from '@/lib/api/client';

import type {
  AvailabilitySlot,
  CalendarBlock,
  CalendarDay,
  CalendarDayState,
  CalendarEvent,
  CalendarMonth,
  VenueCalendarData,
} from '@/data/partner-data-source';

const MAX_OPERATIONAL_EVENT_PAGES = 100;

export interface VenueCalendarWorkspace {
  readonly venues: readonly VenueDto[];
  readonly venue: VenueDto | null;
  readonly calendar: VenueCalendarData | null;
}

export interface LoadVenueCalendarInput {
  readonly organizationId: string;
  readonly monthKeys: readonly string[];
  readonly venueId?: string;
  readonly signal?: AbortSignal;
  /** B2: per-intent key re-used when the auto-provision retry re-creates a
   * missing venue (guards against a double venue from a partial first pass). */
  readonly idempotencyKey?: string;
}

export interface CreateVenueBlockInput {
  readonly date: string;
  readonly from: string;
  readonly to: string;
  readonly reason: string;
}

export interface PublishVenueAvailabilityInput {
  readonly startsAtLocal: string;
  readonly endsAtLocal: string;
  readonly timezone: string;
  readonly notes: string;
}

export function venueAvailabilityInstant(localDateTime: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(localDateTime);
  if (!match) throw new Error('Choose a valid local date and time.');
  const target = match.slice(1).map(Number);
  const [year, month, day, hour, minute] = target;
  if (
    year === undefined ||
    month === undefined ||
    day === undefined ||
    hour === undefined ||
    minute === undefined ||
    ![year, month, day, hour, minute].every(Number.isFinite)
  ) {
    throw new Error('Choose a valid local date and time.');
  }
  const localTimestamp = Date.UTC(year, month - 1, day, hour, minute);
  const normalized = new Date(localTimestamp);
  if (
    normalized.getUTCFullYear() !== year ||
    normalized.getUTCMonth() + 1 !== month ||
    normalized.getUTCDate() !== day ||
    normalized.getUTCHours() !== hour ||
    normalized.getUTCMinutes() !== minute
  ) {
    throw new Error('Choose a valid local date and time.');
  }
  return new Date(localTimestamp - PRODUCT_TIME_ZONE_OFFSET_MINUTES * 60_000).toISOString();
}

export async function publishVenueAvailability({
  organizationId,
  venueId,
  input,
  idempotencyKey,
}: {
  readonly organizationId: string;
  readonly venueId: string;
  readonly input: PublishVenueAvailabilityInput;
  readonly idempotencyKey: string;
}): Promise<VenueSlotDto> {
  const startTime = venueAvailabilityInstant(input.startsAtLocal);
  const endTime = venueAvailabilityInstant(input.endsAtLocal);
  if (Date.parse(endTime) <= Date.parse(startTime)) {
    throw new Error('End time must be after start time.');
  }
  return apiClient.post({
    path: `/api/v2/venues/${encodeURIComponent(venueId)}/calendar/availability`,
    body: {
      label: 'Open for Host requests',
      startTime,
      endTime,
      timezone: PRODUCT_TIME_ZONE,
      notes: input.notes.trim() || null,
      visibleToHostIds: null,
    },
    headers: {
      'x-organization-id': organizationId,
      'Idempotency-Key': idempotencyKey,
    },
    schema: venueSlotDtoSchema,
  });
}

export async function blockVenueDate({
  organizationId,
  venueId,
  input,
  idempotencyKey,
}: {
  readonly organizationId: string;
  readonly venueId: string;
  readonly input: CreateVenueBlockInput;
  /** B2: minted once per block intent by the caller and re-used on retries so
   * a retry after a partial failure cannot create the block twice. When
   * omitted, a fresh key is generated per call (callers that retry MUST pass
   * the same key). */
  readonly idempotencyKey?: string;
}): Promise<VenueSlotDto> {
  const range = venueBlockTimeRange(input);
  if (!range) throw new Error('Choose a valid date and time range.');

  const label = input.reason.trim();
  if (!label) throw new Error('Enter a reason for blocking this date.');

  return apiClient.post({
    path: `/api/v2/venues/${encodeURIComponent(venueId)}/calendar/blocks`,
    body: { label, ...range },
    headers: {
      'x-organization-id': organizationId,
      'Idempotency-Key': idempotencyKey ?? crypto.randomUUID(),
    },
    schema: venueSlotDtoSchema,
  });
}

export async function unblockVenueDate({
  organizationId,
  venueId,
  blockId,
  idempotencyKey,
}: {
  readonly organizationId: string;
  readonly venueId: string;
  readonly blockId: string;
  readonly idempotencyKey: string;
}): Promise<VenueSlotDto> {
  return apiClient.delete({
    path: `/api/v2/venues/${encodeURIComponent(venueId)}/calendar/blocks/${encodeURIComponent(blockId)}`,
    headers: {
      'x-organization-id': organizationId,
      'Idempotency-Key': idempotencyKey,
    },
    schema: venueSlotDtoSchema,
  });
}

export async function unpublishVenueAvailability({
  organizationId,
  venueId,
  availabilityId,
  idempotencyKey,
}: {
  readonly organizationId: string;
  readonly venueId: string;
  readonly availabilityId: string;
  readonly idempotencyKey: string;
}): Promise<VenueSlotDto> {
  return apiClient.delete({
    path: `/api/v2/venues/${encodeURIComponent(venueId)}/calendar/availability/${encodeURIComponent(availabilityId)}`,
    headers: {
      'x-organization-id': organizationId,
      'Idempotency-Key': idempotencyKey,
    },
    schema: venueSlotDtoSchema,
  });
}

export function venueBlockTimeRange(
  input: Pick<CreateVenueBlockInput, 'date' | 'from' | 'to'>,
): { readonly startTime: string; readonly endTime: string } | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) return null;
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(input.from)) return null;
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(input.to)) return null;

  const start = venueAvailabilityInstant(`${input.date}T${input.from}`);
  let endDate = input.date;
  if (input.to < input.from) {
    const next = new Date(Date.parse(`${input.date}T00:00:00.000Z`) + 86_400_000);
    endDate = next.toISOString().slice(0, 10);
  }
  const end = venueAvailabilityInstant(`${endDate}T${input.to}`);
  if (start === end) return null;
  return { startTime: start, endTime: end };
}

export function currentMonthKey(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    timeZone: PRODUCT_TIME_ZONE,
  }).formatToParts(now);
  const year = parts.find((part) => part.type === 'year')?.value ?? '';
  const month = parts.find((part) => part.type === 'month')?.value ?? '';
  return `${year}-${month}`;
}

export function calendarMonthKeys(
  anchorMonth: string,
  monthsBefore = 0,
  monthsAfter = 12,
): readonly string[] {
  const anchor = parseMonthKey(anchorMonth) ?? parseMonthKey(currentMonthKey());
  if (!anchor) return [];

  return Array.from({ length: monthsBefore + monthsAfter + 1 }, (_, index) => {
    const date = new Date(Date.UTC(anchor.year, anchor.month - 1 - monthsBefore + index, 1));
    return `${String(date.getUTCFullYear())}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
  });
}

export async function loadVenueCalendarWorkspace({
  organizationId,
  monthKeys,
  venueId,
  signal,
  idempotencyKey,
}: LoadVenueCalendarInput): Promise<VenueCalendarWorkspace> {
  const venueResponse = await apiClient.get({
    path: `/api/v2/organizations/${encodeURIComponent(organizationId)}/venues`,
    query: { limit: 100 },
    headers: { 'x-organization-id': organizationId },
    schema: paginatedSchema(venueDtoSchema),
    ...(signal ? { signal } : {}),
  });
  let venues = venueResponse.items.filter((venue) => venue.status === 'active');
  if (venues.length === 0) {
    try {
      const orgResponse = await apiClient.get({
        path: `/api/v2/organizations/${encodeURIComponent(organizationId)}`,
        headers: { 'x-organization-id': organizationId },
        schema: organizationDtoSchema,
        ...(signal ? { signal } : {}),
      });
      const name = orgResponse.name.trim() || 'Main Venue';
      const rawBase =
        (orgResponse.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-'))
          .replace(/^-|-$/g, '')
          .slice(0, 32) || 'venue';
      const suffix = organizationId
        .replace(/[^a-z0-9]/gi, '')
        .slice(-6)
        .toLowerCase();
      const slug = `${rawBase}-${suffix}`;
      const createdVenue = await apiClient.post({
        path: `/api/v2/organizations/${encodeURIComponent(organizationId)}/venues`,
        body: { name, slug, description: '' },
        headers: {
          'x-organization-id': organizationId,
          'Idempotency-Key': idempotencyKey ?? crypto.randomUUID(),
        },
        schema: venueDtoSchema,
        ...(signal ? { signal } : {}),
      });
      venues = [createdVenue];
    } catch {
      // Continue if auto-provision cannot complete
    }
  }
  const venue = venues.find((item) => item.id === venueId) ?? venues[0] ?? null;

  if (!venue || monthKeys.length === 0) {
    return { venues, venue, calendar: null };
  }

  const range = rangeForMonthKeys(monthKeys);
  if (!range) return { venues, venue, calendar: null };

  const [slots, operationalEvents] = await Promise.all([
    apiClient.get({
      path: `/api/v2/venues/${encodeURIComponent(venue.id)}/calendar`,
      query: range,
      headers: { 'x-organization-id': organizationId },
      schema: venueSlotDtoSchema.array(),
      ...(signal ? { signal } : {}),
    }),
    loadVenueOperationalEvents(organizationId, signal),
  ]);

  return {
    venues,
    venue,
    calendar: mapVenueCalendar({
      monthKeys,
      venue,
      slots,
      events: operationalEvents.events.filter((event) => event.venueId === venue.id),
      complete: operationalEvents.complete,
    }),
  };
}

export function mapVenueCalendar({
  monthKeys,
  venue,
  slots,
  events,
  complete = true,
}: {
  readonly monthKeys: readonly string[];
  readonly venue: VenueDto;
  readonly slots: readonly VenueSlotDto[];
  readonly events: readonly VenueOperationalEventDto[];
  readonly complete?: boolean;
}): VenueCalendarData {
  const eventsByDate = new Map<string, CalendarEvent[]>();
  const slotsByDate = new Map<string, VenueSlotDto[]>();

  for (const event of events) {
    if (
      event.status === 'cancelled' ||
      event.status === 'draft' ||
      event.status === 'review' ||
      event.status === 'scheduled'
    ) {
      continue;
    }
    const date = eventDatePartInIndia(event.startAt);
    if (!date) continue;
    const calendarEvent: CalendarEvent = {
      id: event.id,
      date,
      name: event.title,
      hostName: event.ownerType === 'host' ? event.hostName : null,
      time: formatEventTimeRange(event.startAt, event.endAt),
      status: event.status === 'postponed' ? 'pending' : 'confirmed',
      statusLabel:
        event.status === 'postponed'
          ? 'Postponed · original slot released'
          : event.status === 'started'
            ? 'Live'
            : event.status === 'ended'
              ? 'Completed'
              : event.status === 'sales_paused'
                ? 'Sales paused'
                : 'Published',
      venue: venue.name,
      href: `/partner/venue/events/${event.id}`,
    };
    eventsByDate.set(date, [...(eventsByDate.get(date) ?? []), calendarEvent]);
  }

  for (const slot of slots) {
    if (slot.status === 'cancelled') continue;
    // Slots are UTC instants; group them by the venue's IST calendar day.
    const date = eventDatePartInIndia(slot.startTime);
    if (!date) continue;
    slotsByDate.set(date, [...(slotsByDate.get(date) ?? []), slot]);
  }

  const blocks: CalendarBlock[] = slots
    .filter((slot) => slot.status === 'blocked')
    .flatMap((slot) => {
      const date = eventDatePartInIndia(slot.startTime);
      return date
        ? [
            {
              id: slot.id,
              date,
              reason: slot.label,
              from: indiaTimePart(slot.startTime),
              to: indiaTimePart(slot.endTime),
            },
          ]
        : [];
    });

  const months = monthKeys.flatMap((key): CalendarMonth[] => {
    const parsed = parseMonthKey(key);
    if (!parsed) return [];
    const daysInMonth = new Date(Date.UTC(parsed.year, parsed.month, 0)).getUTCDate();
    const firstDayOffset = new Date(Date.UTC(parsed.year, parsed.month - 1, 1)).getUTCDay();
    const days = Array.from({ length: daysInMonth }, (_, index): CalendarDay => {
      const day = index + 1;
      const date = `${key}-${String(day).padStart(2, '0')}`;
      const dayEvents = eventsByDate.get(date) ?? [];
      const daySlots = slotsByDate.get(date) ?? [];
      return {
        date,
        day,
        state: stateForDay(dayEvents, daySlots),
        events: dayEvents,
        slots: availabilityForSlots(daySlots),
      };
    });

    return [
      {
        key,
        label: new Intl.DateTimeFormat('en-US', {
          month: 'long',
          year: 'numeric',
          timeZone: PRODUCT_TIME_ZONE,
        }).format(new Date(Date.UTC(parsed.year, parsed.month - 1, 1))),
        firstDayOffset,
        daysInMonth,
        days,
      },
    ];
  });

  return { dataStatus: 'live', accent: 'orange', months, blocks, complete };
}

async function loadVenueOperationalEvents(
  organizationId: string,
  signal?: AbortSignal,
): Promise<{ readonly events: readonly VenueOperationalEventDto[]; readonly complete: boolean }> {
  const events: VenueOperationalEventDto[] = [];
  let cursor: string | null = null;
  let complete = true;
  for (let page = 0; page < MAX_OPERATIONAL_EVENT_PAGES; page += 1) {
    const response: VenueOperationalEventListResponse = await apiClient.get({
      path: `/api/v2/organizations/${encodeURIComponent(organizationId)}/venue-events`,
      query: { limit: 100, ...(cursor ? { cursor } : {}) },
      headers: { 'x-organization-id': organizationId },
      schema: venueOperationalEventListResponseSchema,
      ...(signal ? { signal } : {}),
    });
    events.push(...response.items);
    complete &&= response.complete;
    cursor = response.pageInfo.nextCursor;
    if (!cursor) return { events, complete };
  }
  return { events, complete: false };
}

function stateForDay(
  events: readonly CalendarEvent[],
  slots: readonly VenueSlotDto[],
): CalendarDayState {
  if (events.some((event) => event.status === 'pending')) return 'pending';
  if (slots.some((slot) => slot.status === 'pending')) return 'pending';
  if (events.length > 0 || slots.some((slot) => slot.status === 'booked')) return 'confirmed';
  if (slots.some((slot) => slot.status === 'blocked')) return 'blocked';
  if (slots.some((slot) => slot.status === 'open')) return 'available';
  return 'unavailable';
}

function availabilityForSlots(slots: readonly VenueSlotDto[]): readonly AvailabilitySlot[] {
  return slots
    .filter((slot) => slot.status === 'open')
    .map((slot) => {
      return {
        id: slot.id,
        label: `${slot.label} · ${formatTimeRange(slot.startTime, slot.endTime)}`,
        status: 'available' as const,
        startTime: slot.startTime,
        endTime: slot.endTime,
        timezone: PRODUCT_TIME_ZONE,
        notes: slot.notes ?? null,
      };
    });
}

export function rangeForMonthKeys(
  monthKeys: readonly string[],
): { readonly from: string; readonly to: string } | null {
  const first = parseMonthKey(monthKeys[0] ?? '');
  const last = parseMonthKey(monthKeys.at(-1) ?? '');
  if (!first || !last) return null;
  const from = Date.UTC(first.year, first.month - 1, 1) - PRODUCT_TIME_ZONE_OFFSET_MINUTES * 60_000;
  const to = Date.UTC(last.year, last.month, 1) - PRODUCT_TIME_ZONE_OFFSET_MINUTES * 60_000 - 1;
  return {
    from: new Date(from).toISOString(),
    to: new Date(to).toISOString(),
  };
}

export function parseMonthKey(
  value: string,
): { readonly year: number; readonly month: number } | null {
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  return Number.isInteger(year) && month >= 1 && month <= 12 ? { year, month } : null;
}

/** Wall-clock HH:MM (24-hour) of a UTC instant in the product's IST venue timezone. */
function indiaTimePart(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '00:00';
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: PRODUCT_TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((entry) => entry.type === type)?.value ?? '00';
  return `${part('hour')}:${part('minute')}`;
}

export function formatTimeRange(start: string, end: string | null): string {
  const startLabel = formatZonedClock(start);
  return end ? `${startLabel} – ${formatZonedClock(end)}` : startLabel;
}

/** Event timestamps are stored as UTC instants and shown in the product's IST venue timezone. */
export function formatEventTimeRange(start: string, end: string | null): string {
  const startLabel = formatIndiaClock(start);
  return end ? `${startLabel} – ${formatIndiaClock(end)} IST` : `${startLabel} IST`;
}

/** Event timestamps are UTC instants; calendar day grouping follows India local dates. */
export function eventDatePartInIndia(value: string): string | null {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: PRODUCT_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((entry) => entry.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

function formatIndiaClock(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: PRODUCT_TIME_ZONE,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((entry) => entry.type === type)?.value ?? '';
  return `${part('hour')}:${part('minute')} ${part('dayPeriod')}`;
}

function formatZonedClock(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  try {
    const parts = new Intl.DateTimeFormat('en-IN', {
      timeZone: PRODUCT_TIME_ZONE,
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      timeZoneName: 'short',
    }).formatToParts(date);
    const part = (type: Intl.DateTimeFormatPartTypes) =>
      parts.find((entry) => entry.type === type)?.value ?? '';
    return `${part('hour')}:${part('minute')} ${part('dayPeriod').toUpperCase()} ${part('timeZoneName')}`.trim();
  } catch {
    return 'Time unavailable';
  }
}
