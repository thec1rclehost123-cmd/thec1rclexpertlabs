import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { EventStatus } from '@c1rcle/core/domain';

import { createV2Services } from '../../../lib/v2-services.js';
import { seedApprovedPartnerOrganization } from '../../../test-utils/approved-partner-organization.js';
import {
  buildPartnerTestServer,
  futureTestEventStartAt,
} from '../../../test-utils/partner-test-server.js';
import { publishEventForTest } from '../../../test-utils/publish-event.js';
import publicDiscoveryRoutes from '../public/discovery.js';

import partnerEventCatalogRoutes from './event-catalog.js';
import partnerEventRoutes from './events.js';
import partnerVenueRoutes from './venues.js';

/**
 * ─── A final event cannot be changed through the API ─────────────────────────
 * Hiding the Edit button is not enough: anyone can call the API directly. Every
 * write on a cancelled or archived event must be refused with the same answer
 * and must save nothing, while the event itself stays readable.
 */

const services = createV2Services();
let sequence = 0;
const read = (org: string) => ({ 'x-organization-id': org });
const write = (org: string) => ({
  ...read(org),
  'idempotency-key': `editability-key-${String(++sequence)}`,
});

type Server = Awaited<ReturnType<typeof buildPartnerTestServer>>;
/** The Venue owner of the event. */
let server: Server;
/** Only a Host may send an outside location for review again. */
let hostServer: Server;

beforeAll(async () => {
  server = await buildPartnerTestServer({
    routes: [partnerVenueRoutes, partnerEventRoutes, partnerEventCatalogRoutes],
    actorRole: 'owner',
    actorCapabilities: ['venue'],
  });
  hostServer = await buildPartnerTestServer({
    routes: [partnerEventRoutes],
    actorRole: 'owner',
    actorCapabilities: ['host'],
  });
});
afterAll(async () => {
  await server.close();
  await hostServer.close();
});

async function seedEvent() {
  const { id: org } = await seedApprovedPartnerOrganization({
    name: 'Skyline',
    slug: `skyline-edit-${String(++sequence)}`,
  });
  const venue = await server.inject({
    method: 'POST',
    url: `/organizations/${org}/venues`,
    headers: write(org),
    payload: { name: 'Sky Bar', slug: `sky-bar-edit-${String(sequence)}` },
  });
  const created = await server.inject({
    method: 'POST',
    url: `/organizations/${org}/events`,
    headers: write(org),
    payload: {
      title: 'Sky Night',
      venueId: venue.json().id,
      startAt: futureTestEventStartAt(),
      summary: 'A night out.',
      description: 'A night out above the city.',
    },
  });
  expect(created.statusCode).toBe(201);
  const eventId: string = created.json().id;
  const tier = await server.inject({
    method: 'POST',
    url: `/events/${eventId}/ticket-tiers`,
    headers: write(org),
    payload: { name: 'General Entry', priceInPaise: 50_000, quantity: 20 },
  });
  expect(tier.statusCode).toBe(201);
  return { org, eventId, tierId: tier.json().id as string, created: created.json() };
}

const stored = async (eventId: string) => {
  const event = await services.repos().events.getById(eventId);
  if (!event) throw new Error(`event ${eventId} does not exist`);
  return event;
};

/** Statuses no partner route can set directly. */
async function forceStatus(eventId: string, status: EventStatus) {
  const event = await stored(eventId);
  await services
    .repos()
    .events.save({ ...event, status, isPublic: false, version: event.version + 1 });
}

const cancel = (org: string, eventId: string) =>
  server.inject({
    method: 'POST',
    url: `/events/${eventId}/cancel`,
    headers: write(org),
    payload: { reason: 'Venue flooded' },
  });

/** Everything the owner can write on an event, with a body that is otherwise valid. */
const writes = (tierId: string) =>
  [
    ['PATCH', '', { title: 'Renamed' }],
    ['PATCH', `/ticket-tiers/${tierId}`, { priceInPaise: 99_900, quantity: 500 }],
    ['POST', '/ticket-tiers', { name: 'VIP', priceInPaise: 90_000, quantity: 5 }],
    [
      'POST',
      '/ticket-addons',
      {
        name: 'Parking pass',
        description: 'One vehicle',
        kind: 'parking',
        priceInPaise: 25_000,
        quantity: 10,
        maxPerEntitlement: 1,
      },
    ],
    [
      'POST',
      '/promo-codes',
      {
        code: 'NIGHT10',
        discountType: 'percent',
        discountValue: 10,
        discountFundingOwner: 'venue',
      },
    ],
    ['POST', '/table-packages', { name: 'Booth', capacity: 4, pricePaise: 100_000 }],
    ['POST', '/promoter-assignments', { promoterId: 'promoter_any', ratePercent: 10 }],
    [
      'POST',
      '/access-codes',
      {
        tierIds: [tierId],
        startsAt: new Date().toISOString(),
        expiresAt: futureTestEventStartAt(),
        maxRedemptions: 1,
      },
    ],
    [
      'POST',
      '/access-invitations',
      {
        tierIds: [tierId],
        startsAt: new Date().toISOString(),
        expiresAt: futureTestEventStartAt(),
        recipientEmail: 'guest@example.test',
      },
    ],
    ['POST', '/review', undefined],
    ['POST', '/publish', undefined],
    ['POST', '/pause-sales', undefined],
    ['POST', '/resume-sales', undefined],
    ['POST', '/lifecycle', { action: 'postpone', reason: 'Rain' }],
    [
      'POST',
      '/external-location/resubmit',
      {
        name: 'New Hall',
        address: '99 Example Road',
        contact: { managerName: 'Manager', phone: '+91 98765 43210' },
      },
    ],
  ] as const;

async function snapshot(eventId: string) {
  const { catalog, events } = services.repos();
  return {
    event: await events.getById(eventId),
    tiers: await catalog.listTiers(eventId),
    addons: await catalog.listTicketAddons(eventId),
    tables: await catalog.listTables(eventId),
    assignments: await catalog.listAssignments(eventId),
    promos: await catalog.listPromos(eventId, { limit: 100, cursor: null }),
  };
}

describe.each(['cancelled', 'archived'] as const)('a %s event', (status) => {
  async function seedFinalEvent() {
    const seeded = await seedEvent();
    if (status === 'cancelled') {
      expect((await cancel(seeded.org, seeded.eventId)).statusCode).toBe(200);
    } else {
      await forceStatus(seeded.eventId, status);
    }
    return seeded;
  }

  it('refuses every write with 409 event_not_editable and saves nothing', async () => {
    const { org, eventId, tierId } = await seedFinalEvent();
    const before = await snapshot(eventId);

    for (const [method, path, payload] of writes(tierId)) {
      const response = await server.inject({
        method,
        url: `/events/${eventId}${path}`,
        headers: { ...write(org), 'if-match': '1' },
        ...(payload ? { payload } : {}),
      });
      expect(response.statusCode, `${method} ${path}`).toBe(409);
      expect(response.json(), `${method} ${path}`).toMatchObject({
        code: 'event_not_editable',
        message: `This event was ${status}, so it can't be changed.`,
      });
    }

    expect(await snapshot(eventId)).toEqual(before);
  });

  it('refuses a new location even when C1RCLE rejected the last one', async () => {
    const { org, eventId } = await seedFinalEvent();
    const event = await stored(eventId);
    await services.repos().events.save({
      ...event,
      venueId: null,
      externalLocation: {
        name: 'Old Hall',
        address: '12 Example Road',
        contact: { managerName: 'Manager', phone: '+91 98765 43210' },
        review: {
          status: 'rejected',
          submittedAt: event.createdAt,
          reviewedAt: event.createdAt,
          reviewedBy: 'ops',
          rejectionReason: 'Provide venue authorization.',
        },
      },
      version: event.version + 1,
    });
    const response = await hostServer.inject({
      method: 'POST',
      url: `/events/${eventId}/external-location/resubmit`,
      headers: write(org),
      payload: {
        name: 'New Hall',
        address: '99 Example Road',
        contact: { managerName: 'Manager', phone: '+91 98765 43210' },
      },
    });
    expect(response.statusCode).toBe(409);
    expect(response.json()).toMatchObject({ code: 'event_not_editable' });
    expect((await stored(eventId)).externalLocation).toMatchObject({
      name: 'Old Hall',
      review: { status: 'rejected' },
    });
  });

  it('can still be read, and says it is not editable', async () => {
    const { org, eventId } = await seedFinalEvent();
    const event = await server.inject({ url: `/events/${eventId}`, headers: read(org) });
    expect(event.statusCode).toBe(200);
    expect(event.json()).toMatchObject({ status, editable: false });

    for (const path of [
      '/ticket-tiers',
      '/ticket-addons',
      '/promo-codes',
      '/table-packages',
      '/promoter-assignments',
    ]) {
      const response = await server.inject({
        url: `/events/${eventId}${path}`,
        headers: read(org),
      });
      expect(response.statusCode, path).toBe(200);
    }
  });
});

describe('the editable field', () => {
  it('is true until the event is cancelled, then false in every owner response', async () => {
    const { org, eventId, created } = await seedEvent();
    expect(created).toMatchObject({ status: 'draft', editable: true });

    const cancelled = await cancel(org, eventId);
    expect(cancelled.json()).toMatchObject({ status: 'cancelled', editable: false });

    const list = await server.inject({ url: `/organizations/${org}/events`, headers: read(org) });
    expect(list.json().items).toEqual([
      expect.objectContaining({ id: eventId, status: 'cancelled', editable: false }),
    ]);
  });

  it('is not sent to guests', async () => {
    const { eventId } = await seedEvent();
    await publishEventForTest(eventId);
    const publicServer = await buildPartnerTestServer({ routes: [publicDiscoveryRoutes] });
    const guest = await publicServer.inject({ url: `/events/${eventId}` });
    expect(guest.statusCode).toBe(200);
    expect(guest.json()).toMatchObject({ id: eventId });
    expect(guest.json()).not.toHaveProperty('editable');
    await publicServer.close();
  });
});

describe('events that are not final', () => {
  it('still accept changes to their details and tickets', async () => {
    const { org, eventId, tierId } = await seedEvent();
    await publishEventForTest(eventId);
    const details = await server.inject({
      method: 'PATCH',
      url: `/events/${eventId}`,
      headers: { ...write(org), 'if-match': String((await stored(eventId)).version) },
      payload: { title: 'Renamed' },
    });
    expect(details.statusCode).toBe(200);
    expect(details.json()).toMatchObject({ title: 'Renamed', editable: true });

    const tier = await server.inject({
      method: 'PATCH',
      url: `/events/${eventId}/ticket-tiers/${tierId}`,
      headers: { ...write(org), 'if-match': '1' },
      payload: { quantity: 40 },
    });
    expect(tier.statusCode).toBe(200);
    expect(tier.json()).toMatchObject({ quantity: 40 });
  });

  it('stay editable after they end: locking those is a separate product decision', async () => {
    const { org, eventId } = await seedEvent();
    await forceStatus(eventId, 'ended');
    const event = await server.inject({ url: `/events/${eventId}`, headers: read(org) });
    expect(event.json()).toMatchObject({ status: 'ended', editable: true });
  });
});

it('answers a repeated cancel with the cancelled event, not a refusal', async () => {
  const { org, eventId } = await seedEvent();
  expect((await cancel(org, eventId)).statusCode).toBe(200);
  const again = await cancel(org, eventId);
  expect(again.statusCode).toBe(200);
  expect(again.json()).toMatchObject({ status: 'cancelled' });
});
