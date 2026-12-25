import { createEvent, createVenue } from '@c1rcle/core/domain';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Event } from '@c1rcle/core/domain';

import { createV2Services } from '../../../lib/v2-services.js';
import { buildPartnerTestServer } from '../../../test-utils/partner-test-server.js';

import partnerEventRoutes from './events.js';

/**
 * ─── Overnight and long events ───────────────────────────────────────────────
 * The rules in docs/api-contracts/event-times.md: an event is the whole
 * `startAt` → `endAt` range, may cross midnight, and has no maximum length.
 * Offsets below are IST, which is how partners enter the times.
 */

const ist = (value: string) => new Date(`${value}:00+05:30`).toISOString();
const NINE_PM = ist('2026-12-23T21:00');
const ONE_AM = ist('2026-12-24T01:00');
const END_MESSAGE = 'End time must be after the start time.';
const PAST_MESSAGE = 'Please choose a start date and time in the future.';

const services = createV2Services();
const HEADERS = { 'x-organization-id': 'org_1' };
const venueActor = {
  userId: 'user_1',
  organizationId: 'org_1',
  role: 'owner' as const,
  capabilities: ['venue' as const],
};
let seq = 0;

const buildServer = () => buildPartnerTestServer({ routes: [partnerEventRoutes] });
type Server = Awaited<ReturnType<typeof buildServer>>;

function create(server: Server, times: { startAt: string; endAt?: string | null }) {
  return server.inject({
    method: 'POST',
    url: '/organizations/org_1/events',
    headers: { ...HEADERS, 'idempotency-key': `times-${++seq}` },
    payload: { title: 'Overnight', venueId: `ven_times_${seq}`, ...times },
  });
}

function patch(server: Server, event: { id: string; version: number }, payload: object) {
  return server.inject({
    method: 'PATCH',
    url: `/events/${event.id}`,
    headers: {
      ...HEADERS,
      'idempotency-key': `times-${++seq}`,
      'if-match': String(event.version),
    },
    payload,
  });
}

/** A published event at its own new venue owned by org_1. */
async function seedPublished(times: { startAt: string; endAt: string | null }): Promise<Event> {
  const key = `times_seed_${++seq}`;
  await services.repos().venues.save(
    createVenue({
      id: `ven_${key}`,
      organizationId: 'org_1',
      ownerId: 'user_1',
      name: 'Night venue',
      slug: `ven-${key}`,
    }),
  );
  const event: Event = {
    ...createEvent({
      id: key,
      organizationId: 'org_1',
      venueId: `ven_${key}`,
      title: key,
      ...times,
    }),
    status: 'published',
    isPublic: true,
  };
  await services.repos().events.save(event);
  return event;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(ist('2026-12-01T12:00'));
});
afterEach(() => vi.useRealTimers());

describe('creating an event', () => {
  it.each([
    ['same day', ist('2026-12-23T18:00'), ist('2026-12-23T22:30')],
    ['overnight', NINE_PM, ONE_AM],
    ['20 hours', ist('2026-12-23T20:00'), ist('2026-12-24T16:00')],
    ['three days', NINE_PM, ist('2026-12-26T21:00')],
    ['no end time', NINE_PM, null],
  ])('accepts %s and returns the times unchanged', async (_label, startAt, endAt) => {
    const server = await buildServer();
    const response = await create(server, { startAt, endAt });
    expect(response.statusCode, response.body).toBe(201);
    expect(response.json()).toMatchObject({ startAt, endAt });
    await server.close();
  });

  it.each([
    ['equal to', NINE_PM],
    ['before', ist('2026-12-23T20:00')],
  ])('rejects an end time %s the start, on the endAt field', async (_label, endAt) => {
    const server = await buildServer();
    const response = await create(server, { startAt: NINE_PM, endAt });
    expect(response.statusCode).toBe(422);
    expect(response.json().fieldErrors).toEqual({ endAt: [END_MESSAGE] });
    await server.close();
  });
});

describe('updating an event', () => {
  it('checks a new start against the stored end', async () => {
    const server = await buildServer();
    const event = (await create(server, { startAt: NINE_PM, endAt: ONE_AM })).json();
    const response = await patch(server, event, { startAt: ist('2026-12-24T02:00') });
    expect(response.statusCode).toBe(400);
    expect(response.json().fieldErrors).toEqual({ endAt: [END_MESSAGE] });
    await server.close();
  });

  it('accepts moving both times, clearing the end, and edits that leave times alone', async () => {
    const server = await buildServer();
    let event = (await create(server, { startAt: NINE_PM, endAt: ONE_AM })).json();
    for (const changes of [
      { startAt: ist('2026-12-24T02:00'), endAt: ist('2026-12-24T06:00') },
      { endAt: null },
      { title: 'Renamed' },
    ]) {
      const response = await patch(server, event, changes);
      expect(response.statusCode, response.body).toBe(200);
      event = response.json();
      expect(event).toMatchObject(changes);
    }
    await server.close();
  });
});

// The clock is 1 Dec 2026, 12:00 IST.
describe('past dates', () => {
  it.each([
    ['an earlier day', ist('2026-11-20T21:00')],
    ['earlier today', ist('2026-12-01T11:59')],
    ['exactly now', ist('2026-12-01T12:00')],
  ])('rejects creating an event for %s, on the startAt field', async (_label, startAt) => {
    const server = await buildServer();
    const response = await create(server, { startAt });
    expect(response.statusCode).toBe(400);
    expect(response.json().fieldErrors).toEqual({ startAt: [PAST_MESSAGE] });
    await server.close();
  });

  it('accepts an event later today', async () => {
    const server = await buildServer();
    const response = await create(server, { startAt: ist('2026-12-01T12:01') });
    expect(response.statusCode, response.body).toBe(201);
    await server.close();
  });

  it('rejects moving an event into the past, but not editing one that has started', async () => {
    const server = await buildServer();
    const event = (await create(server, { startAt: NINE_PM, endAt: ONE_AM })).json();
    const moved = await patch(server, event, { startAt: ist('2026-11-20T21:00') });
    expect(moved.statusCode).toBe(400);
    expect(moved.json().fieldErrors).toEqual({ startAt: [PAST_MESSAGE] });

    vi.setSystemTime(ist('2026-12-23T22:00'));
    // The editor sends every field back, and may write the same instant differently.
    const edited = await patch(server, event, {
      title: 'Running late',
      startAt: '2026-12-23T15:30:00Z',
      endAt: ist('2026-12-24T02:00'),
    });
    expect(edited.statusCode, edited.body).toBe(200);
    await server.close();
  });

  it('publishes an event in progress, but not one that is over', async () => {
    const server = await buildServer();
    const publish = async (now: string) => {
      vi.setSystemTime(ist('2026-12-01T12:00'));
      const created = (
        await server.inject({
          method: 'POST',
          url: '/organizations/org_1/events',
          headers: { ...HEADERS, 'idempotency-key': `times-${++seq}` },
          payload: {
            title: 'Late publish',
            summary: 'Summary',
            description: 'Description',
            venueId: `ven_times_${seq}`,
            startAt: NINE_PM,
            endAt: ONE_AM,
          },
        })
      ).json();
      vi.setSystemTime(now);
      for (const action of ['review', 'publish']) {
        const response = await server.inject({
          method: 'POST',
          url: `/events/${created.id}/${action}`,
          headers: { ...HEADERS, 'idempotency-key': `times-${++seq}` },
        });
        if (action === 'publish') return response;
        expect(response.statusCode, response.body).toBe(200);
      }
      throw new Error('unreachable');
    };
    expect((await publish(ist('2026-12-23T22:00'))).statusCode).toBe(200);
    const late = await publish(ONE_AM);
    expect(late.statusCode).toBe(400);
    expect(late.json().fieldErrors).toHaveProperty('startAt');
    await server.close();
  });
});

describe('an event that crosses midnight', () => {
  it('stays in tonight and in public discovery until it ends', async () => {
    const event = await seedPublished({ startAt: NINE_PM, endAt: ONE_AM });
    const tonight = async () =>
      (await services.events.getVenueOperationalOverview(venueActor)).summary.eventsTonight;
    const listed = async () =>
      (await services.public.discovery()).some((item) => item.id === event.id);

    vi.setSystemTime(ist('2026-12-24T00:30'));
    expect(await tonight()).toBe(1);
    expect(await listed()).toBe(true);

    vi.setSystemTime(ONE_AM);
    expect(await tonight()).toBe(0);
    expect(await listed()).toBe(false);
  });

  it.each([
    ['its end time', ONE_AM, ist('2026-12-24T00:30'), ist('2026-12-24T01:00')],
    ['start + 6 hours without one', null, ist('2026-12-24T02:30'), ist('2026-12-24T03:00')],
  ])('blocks the venue calendar up to %s', async (_label, endAt, clashing, free) => {
    const event = await seedPublished({ startAt: NINE_PM, endAt });
    const publish = (startTime: string) =>
      services.venueCalendar.publishAvailability(venueActor, {
        venueId: event.venueId ?? '',
        label: 'Late slot',
        startTime,
        endTime: ist('2026-12-24T05:00'),
        timezone: 'Asia/Kolkata',
      });
    await expect(publish(clashing)).rejects.toThrow(
      'This time overlaps an event that is already planned.',
    );
    await expect(publish(free)).resolves.toMatchObject({ status: 'open' });
  });
});
