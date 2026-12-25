import {
  ConflictError,
  InternalCheckError,
  InternalConflictError,
  InvalidOperationError,
  VersionConflictError,
} from '@c1rcle/core/domain';
import { describe, expect, it } from 'vitest';

import { isRefusal } from '../../../lib/v2-idempotency.js';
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
 * ─── Correcting a refused request ────────────────────────────────────────────
 * A form keeps one Idempotency-Key until it succeeds. After a refusal the user
 * corrects the form and sends it again, so the key has to be free again — but a
 * request that did save must still never run twice.
 */

const repos = () => createV2Services().repos();
let seq = 0;

async function setup() {
  const server = await buildPartnerTestServer({
    routes: [partnerVenueRoutes, partnerEventRoutes, partnerEventCatalogRoutes],
  });
  seq += 1;
  const { id: org } = await seedApprovedPartnerOrganization({
    name: 'Retry Hall',
    slug: `retry-hall-${seq}`,
  });
  const post = (url: string, key: string, payload?: object) =>
    server.inject({
      method: 'POST',
      url,
      headers: { 'x-organization-id': org, 'idempotency-key': `${key}-${seq}` },
      ...(payload ? { payload } : {}),
    });
  const venue = await post(`/organizations/${org}/venues`, 'venue', {
    name: 'Retry Hall',
    slug: `retry-hall-${seq}`,
  });
  expect(venue.statusCode, venue.body).toBe(201);
  return { server, org, post, venueId: venue.json().id as string };
}

describe('correcting a refused request with the same key', () => {
  it('blocks the corrected date, once', async () => {
    const { server, post, venueId } = await setup();
    const block = (day: string) =>
      post(`/venues/${venueId}/calendar/blocks`, 'block', {
        label: 'Private event',
        startTime: `${day}T13:30:00.000Z`,
        endTime: `${day}T17:30:00.000Z`,
      });

    expect((await block('2020-01-01')).statusCode).toBe(400);
    const saved = await block('2090-01-01');
    expect(saved.statusCode, saved.body).toBe(201);

    // A repeat of the saved request replays it, and other details are a conflict.
    expect((await block('2090-01-01')).json()).toEqual(saved.json());
    expect((await block('2090-01-02')).statusCode).toBe(409);
    const slots = await repos().venueSlots.listSlots(venueId, '2089-12-01', '2090-02-01');
    expect(slots).toHaveLength(1);
    await server.close();
  });

  it('creates the event after its date is corrected, once', async () => {
    const { server, org, post, venueId } = await setup();
    const create = (startAt: string) =>
      post(`/organizations/${org}/events`, 'event', { title: 'Retry Night', venueId, startAt });

    expect((await create('2020-01-01T18:00:00.000Z')).statusCode).toBe(400);
    const startAt = futureTestEventStartAt();
    const saved = await create(startAt);
    expect(saved.statusCode, saved.body).toBe(201);

    expect((await create(startAt)).json().id).toBe(saved.json().id);
    const events = await repos().events.listByOrganization(org, { cursor: null, limit: 10 });
    expect(events.items).toHaveLength(1);
    await server.close();
  });

  it('adds the corrected ticket tier and publishes once the event is complete', async () => {
    const { server, org, post, venueId } = await setup();
    const event = await post(`/organizations/${org}/events`, 'event', {
      title: 'Retry Night',
      venueId,
      startAt: futureTestEventStartAt(),
    });
    const { id, version } = event.json();
    const addTier = (key: string, name: string) =>
      post(`/events/${id}/ticket-tiers`, key, { name, priceInPaise: 50_000, quantity: 50 });

    expect((await addTier('tier-0', 'General Entry')).statusCode).toBe(201);
    expect((await addTier('tier-1', 'General Entry')).statusCode).toBe(409);
    const corrected = await addTier('tier-1', 'VIP');
    expect(corrected.statusCode, corrected.body).toBe(201);
    expect(await repos().catalog.listTiers(id)).toHaveLength(2);

    expect((await post(`/events/${id}/review`, 'review')).statusCode).toBe(200);
    // Every click gives the real reason, not "failed partway".
    for (const click of [1, 2]) {
      const refused = await post(`/events/${id}/publish`, 'publish');
      expect(refused.statusCode, `click ${click}`).toBe(400);
      expect(refused.json().message).toMatch(/summary and a description/);
    }
    const stored = await repos().events.getById(id);
    if (!stored) throw new Error('seed event missing');
    expect(stored.version).toBeGreaterThan(version);
    await repos().events.save({
      ...stored,
      summary: 'A test night.',
      description: 'A test night for guests.',
      version: stored.version + 1,
    });
    const published = await post(`/events/${id}/publish`, 'publish');
    expect(published.statusCode, published.body).toBe(200);
    expect(published.json().status).toBe('published');
    await server.close();
  });
});

describe('isRefusal', () => {
  it('accepts everyday refusals only, never an error a save can raise', () => {
    expect(isRefusal(new InvalidOperationError('No.'))).toBe(true);
    expect(isRefusal(new ConflictError('Taken.'))).toBe(true);
    // Both extend the two above, so they need their own check.
    expect(isRefusal(new InternalCheckError('ledger mismatch'))).toBe(false);
    expect(isRefusal(new InternalConflictError('ledger mismatch'))).toBe(false);
    expect(isRefusal(new VersionConflictError(1, 2))).toBe(false);
    expect(isRefusal(new Error('v2 response validation failed'))).toBe(false);
  });
});
