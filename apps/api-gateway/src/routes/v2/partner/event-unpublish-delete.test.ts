import { describe, expect, it } from 'vitest';

import type { OrganizationRole } from '@c1rcle/core/domain';

import { createV2Services } from '../../../lib/v2-services.js';
import { seedApprovedPartnerOrganization } from '../../../test-utils/approved-partner-organization.js';
import {
  buildPartnerTestServer,
  futureTestEventStartAt,
} from '../../../test-utils/partner-test-server.js';

import partnerEventCatalogRoutes from './event-catalog.js';
import partnerEventRoutes from './events.js';
import partnerVenueRoutes from './venues.js';

/**
 * ─── Unpublish and delete ────────────────────────────────────────────────────
 * Both are quiet: no guest is told and nothing is refunded. So they work only
 * while nobody has booked; after that the owner has to cancel the event.
 */

const repos = () => createV2Services().repos();
let seq = 0;

async function setup(actorRole: OrganizationRole = 'owner') {
  const server = await buildPartnerTestServer({
    routes: [partnerVenueRoutes, partnerEventRoutes, partnerEventCatalogRoutes],
    actorRole,
    actorCapabilities: ['venue'],
  });
  seq += 1;
  const slug = `unpublish-hall-${seq}`;
  const { id: org } = await seedApprovedPartnerOrganization({ name: 'Unpublish Hall', slug });
  const send = (method: 'GET' | 'POST' | 'DELETE', url: string, payload?: object) => {
    seq += 1;
    return server.inject({
      method,
      url,
      headers: { 'x-organization-id': org, 'idempotency-key': `unpublish-${seq}` },
      ...(payload ? { payload } : {}),
    });
  };
  return { server, org, send, slug };
}

/** A venue's own event, published the way Create event does it. */
async function publishedEvent(startAt = futureTestEventStartAt()) {
  const context = await setup();
  const { org, send, slug } = context;
  const venue = await send('POST', `/organizations/${org}/venues`, { name: 'Hall', slug });
  const venueId = venue.json().id as string;
  const event = await send('POST', `/organizations/${org}/events`, {
    title: `Own Night ${slug}`,
    venueId,
    startAt,
    summary: 'A test night.',
    description: 'A test night for guests.',
  });
  const id = event.json().id as string;
  const tier = await send('POST', `/events/${id}/ticket-tiers`, {
    name: 'Guest list',
    accessType: 'RSVP',
    quantity: 10,
  });
  await send('POST', `/events/${id}/review`);
  const published = await send('POST', `/events/${id}/publish`);
  expect(published.json()).toMatchObject({ status: 'published', isPublic: true });
  return { ...context, id, venueId, tierId: tier.json().id as string };
}

async function saveBooking(eventId: string, organizationId: string, status: 'paid' | 'expired') {
  await repos().orders.save({
    id: `ORD-${eventId}`,
    eventId,
    organizationId,
    userId: 'user_1',
    status,
    lines: [],
    refundedPaise: 0,
    version: 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  } as never);
}

describe('POST /events/:eventId/unpublish', () => {
  it('hides the event, keeps it editable and lets it be published again', async () => {
    const { server, send, id } = await publishedEvent();

    const unpublished = await send('POST', `/events/${id}/unpublish`);
    expect(unpublished.statusCode, unpublished.body).toBe(200);
    expect(unpublished.json()).toMatchObject({ id, status: 'draft', isPublic: false });
    // A second click changes nothing.
    const again = await send('POST', `/events/${id}/unpublish`);
    expect(again.json().version).toBe(unpublished.json().version);

    expect((await send('POST', `/events/${id}/review`)).statusCode).toBe(200);
    const republished = await send('POST', `/events/${id}/publish`);
    expect(republished.json()).toMatchObject({ id, status: 'published', isPublic: true });
    await server.close();
  });

  it('works while sales are paused', async () => {
    const { server, send, id } = await publishedEvent();
    await send('POST', `/events/${id}/pause-sales`);
    expect((await send('POST', `/events/${id}/unpublish`)).json().status).toBe('draft');
    await server.close();
  });

  it('is refused once a guest has booked, and cancel still works', async () => {
    const { server, org, send, id } = await publishedEvent();
    await saveBooking(id, org, 'paid');

    const refused = await send('POST', `/events/${id}/unpublish`);
    expect(refused.statusCode).toBe(400);
    expect(refused.json().message).toMatch(/already booked.*cancel it instead/);
    expect((await repos().events.getById(id))?.status).toBe('published');

    const cancelled = await send('POST', `/events/${id}/cancel`, { reason: 'Artist is unwell' });
    expect(cancelled.json()).toMatchObject({ status: 'cancelled', isPublic: false });
    await server.close();
  });

  it('ignores a checkout that expired without a booking', async () => {
    const { server, org, send, id } = await publishedEvent();
    await saveBooking(id, org, 'expired');
    expect((await send('POST', `/events/${id}/unpublish`)).statusCode).toBe(200);
    await server.close();
  });

  it('is refused while a guest is at checkout', async () => {
    const { server, org, send, id, tierId } = await publishedEvent();
    await repos().cartReservations.create({
      id: `hold-${id}`,
      eventId: id,
      organizationId: org,
      userId: 'user_1',
      status: 'active',
      lines: [{ tierId, quantity: 1 }],
      expiresAt: new Date(Date.now() + 5 * 60_000).toISOString(),
      createdAt: new Date().toISOString(),
    } as never);
    const refused = await send('POST', `/events/${id}/unpublish`);
    expect(refused.statusCode).toBe(400);
    expect(refused.json().message).toMatch(/booking tickets right now/);
    await server.close();
  });

  it('is refused for a Host event that holds a Venue time slot', async () => {
    const { server, org, send, id, venueId } = await publishedEvent();
    await repos().slotRequests.save({
      id: `slot-${id}`,
      hostId: org,
      venueId,
      eventId: id,
      status: 'accepted',
      version: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    } as never);
    const refused = await send('POST', `/events/${id}/unpublish`);
    expect(refused.statusCode).toBe(400);
    expect(refused.json().message).toMatch(/time slot with a Venue/);
    await server.close();
  });

  it('is refused once the event has started', async () => {
    const { server, send, id } = await publishedEvent();
    const stored = await repos().events.getById(id);
    if (!stored) throw new Error('seed event missing');
    await repos().events.save({
      ...stored,
      startAt: new Date(Date.now() - 60_000).toISOString(),
      version: stored.version + 1,
    });
    const refused = await send('POST', `/events/${id}/unpublish`);
    expect(refused.statusCode).toBe(400);
    expect(refused.json().message).toMatch(/already started/);
    await server.close();
  });
});

describe('DELETE /events/:eventId', () => {
  it('asks for unpublish first, then removes the event from every read', async () => {
    const { server, org, send, id, venueId, slug } = await publishedEvent();

    const live = await send('DELETE', `/events/${id}`);
    expect(live.statusCode).toBe(400);
    expect(live.json().message).toBe('Please unpublish this event before you delete it.');

    await send('POST', `/events/${id}/unpublish`);
    const deleted = await send('DELETE', `/events/${id}`);
    expect(deleted.statusCode, deleted.body).toBe(200);
    expect(deleted.json()).toMatchObject({ id, status: 'archived', isPublic: false });

    expect((await send('GET', `/events/${id}`)).statusCode).toBe(404);
    expect((await send('DELETE', `/events/${id}`)).statusCode).toBe(404);
    const query = { cursor: null, limit: 10 };
    expect((await repos().events.listByOrganization(org, query)).items).toHaveLength(0);
    expect((await repos().events.listByVenue(venueId, query)).items).toHaveLength(0);
    expect(await repos().events.getBySlug(`own-night-${slug}`)).toBeNull();
    await server.close();
  });

  it('clears a half-made event, so Create event can start again after a mistake', async () => {
    const { server, org, send, venueId } = await publishedEvent();
    const create = (key: string, title: string) =>
      server.inject({
        method: 'POST',
        url: `/organizations/${org}/events`,
        headers: { 'x-organization-id': org, 'idempotency-key': `${key}-${org}` },
        payload: { title, venueId, startAt: '2090-01-01T18:00:00.000Z' },
      });
    const halfMade = await create('first', 'Wrong title');
    // The event was saved, so its key can't carry the corrected details.
    expect((await create('first', 'Right title')).statusCode).toBe(409);

    expect((await send('DELETE', `/events/${halfMade.json().id}`)).statusCode).toBe(200);
    expect((await create('second', 'Right title')).statusCode).toBe(201);
    await server.close();
  });

  it('replays a repeated request instead of failing', async () => {
    const { server, org, send, id } = await publishedEvent();
    await send('POST', `/events/${id}/unpublish`);
    const remove = () =>
      server.inject({
        method: 'DELETE',
        url: `/events/${id}`,
        headers: { 'x-organization-id': org, 'idempotency-key': `delete-${id}` },
      });
    const first = await remove();
    expect(first.statusCode).toBe(200);
    expect((await remove()).json()).toEqual(first.json());
    await server.close();
  });

  it("hides another organization's draft", async () => {
    const { server, send, id } = await publishedEvent();
    await send('POST', `/events/${id}/unpublish`);
    const other = await server.inject({
      method: 'DELETE',
      url: `/events/${id}`,
      headers: { 'x-organization-id': 'org_other', 'idempotency-key': `other-${id}` },
    });
    expect(other.statusCode).toBe(404);
    expect(await repos().events.getById(id)).not.toBeNull();
    await server.close();
  });

  it('is for owners and admins, while a manager can still unpublish', async () => {
    const { server, send } = await setup('manager');
    expect((await send('DELETE', '/events/evt_any')).statusCode).toBe(403);
    expect((await send('POST', '/events/evt_any/unpublish')).statusCode).toBe(404);
    await server.close();
  });
});
