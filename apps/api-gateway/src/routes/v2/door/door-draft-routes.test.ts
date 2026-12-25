import { beforeEach, describe, expect, it } from 'vitest';

import type { ActorContext } from '@c1rcle/core/application';

import { createV2Services } from '../../../lib/v2-services.js';
import { buildPartnerTestServer } from '../../../test-utils/partner-test-server.js';

import doorDraftRoutes from './door-draft-routes.js';
import doorCodeRoutes from './event-code-routes.js';
import phase5ScannerRoutes from './scanner-routes.js';

import type { FastifyInstance } from 'fastify';

const services = createV2Services();
const EVENT_ID = 'evt_door_draft';
const OTHER_EVENT_ID = 'evt_door_draft_other';
const DEVICE = 'device-aaaaaaaaaaaaaaaa';
const OTHER_DEVICE = 'device-bbbbbbbbbbbbbbbb';
const OWNER: ActorContext = {
  userId: 'staff_1',
  organizationId: 'org_door_draft',
  role: 'owner',
  capabilities: [],
};

let server: FastifyInstance;
let currentActor: ActorContext;

beforeEach(async () => {
  (services.repos().doorDrafts as unknown as { drafts: Map<string, unknown> }).drafts.clear();
  currentActor = OWNER;
  server = await buildPartnerTestServer({
    routes: [doorCodeRoutes, phase5ScannerRoutes, doorDraftRoutes],
  });
  server.addHook('onRequest', async (request) => {
    request.actor = { ...currentActor, platformRole: 'staff' };
  });
  await seedEvent(EVENT_ID);
  await seedEvent(OTHER_EVENT_ID);
});

async function seedEvent(id: string): Promise<void> {
  if (await services.repos().events.findById(id)) return;
  const now = new Date().toISOString();
  await services.repos().events.save({
    id,
    organizationId: OWNER.organizationId,
    venueId: null,
    slug: id.replaceAll('_', '-'),
    title: 'Door Draft Event',
    summary: '',
    description: '',
    imageUrl: null,
    startAt: now,
    endAt: null,
    status: 'published',
    isPublic: true,
    tags: [],
    startingPricePaise: null,
    isFree: false,
    cancellationReason: null,
    capacity: null,
    adminOverride: false,
    version: 1,
    createdAt: now,
    updatedAt: now,
  });
}

const headers = () => ({ 'x-organization-id': currentActor.organizationId });

async function openShift(deviceId = DEVICE) {
  const created = await server.inject({
    method: 'POST',
    url: `/events/${EVENT_ID}/door-codes`,
    headers: headers(),
    payload: {
      type: 'scan_only',
      gate: 'Front',
      maxDevices: 5,
      allowReuse: false,
      expiresAt: null,
    },
  });
  const code = created.json<{ code: string }>().code;
  const opened = await server.inject({
    method: 'POST',
    url: '/door/sessions',
    headers: headers(),
    payload: {
      eventId: EVENT_ID,
      code,
      deviceId,
      deviceName: 'Door device',
      sessionType: 'staff',
    },
  });
  expect(opened.statusCode).toBe(201);
  return { code, ...opened.json<{ sessionId: string; sessionToken: string }>() };
}

const read = async (deviceId = DEVICE, eventId = EVENT_ID) =>
  (
    await server.inject({
      method: 'GET',
      url: `/door/events/${eventId}/draft?deviceId=${deviceId}`,
      headers: headers(),
    })
  ).json<{ draft: Record<string, unknown> | null }>().draft;

const save = (payload: Record<string, unknown>, eventId = EVENT_ID) =>
  server.inject({
    method: 'PUT',
    url: `/door/events/${eventId}/draft`,
    headers: headers(),
    payload,
  });

describe('Door Mode draft', () => {
  it('saves, updates, returns and deletes the draft', async () => {
    const { sessionId } = await openShift();
    expect(await read()).toBeNull();

    expect((await save({ sessionId, qrPayload: 'ticket-1' })).statusCode).toBe(200);
    expect((await save({ sessionId, qrPayload: 'ticket-2' })).statusCode).toBe(200);
    expect(await read()).toMatchObject({
      sessionId,
      shiftActive: true,
      gate: 'Front',
      qrPayload: 'ticket-2',
    });

    const removed = await server.inject({
      method: 'DELETE',
      url: `/door/events/${EVENT_ID}/draft?deviceId=${DEVICE}`,
      headers: headers(),
    });
    expect(removed.statusCode).toBe(204);
    expect(await read()).toBeNull();
  });

  it('never stores the door code or the scanner token', async () => {
    const { sessionId, sessionToken, code } = await openShift();
    await save({ sessionId, qrPayload: 'ticket-1' });
    const stored = JSON.stringify([
      ...(
        services.repos().doorDrafts as unknown as { drafts: Map<string, unknown> }
      ).drafts.values(),
    ]);
    expect(stored).toContain('ticket-1');
    expect(stored).not.toContain(sessionToken);
    expect(stored).not.toContain(code);
    for (const extra of [{ sessionToken }, { code }]) {
      const response = await save({ sessionId, qrPayload: 'ticket-1', ...extra });
      expect(response.statusCode).toBe(422);
    }
  });

  it('keeps two devices on one login apart', async () => {
    const first = await openShift(DEVICE);
    const second = await openShift(OTHER_DEVICE);
    await save({ sessionId: first.sessionId, qrPayload: 'first' });
    await save({ sessionId: second.sessionId, qrPayload: 'second' });
    expect(await read(DEVICE)).toMatchObject({ qrPayload: 'first' });
    expect(await read(OTHER_DEVICE)).toMatchObject({ qrPayload: 'second' });
  });

  it('hides the draft from other people and other organizations', async () => {
    const { sessionId } = await openShift();
    await save({ sessionId, qrPayload: 'ticket-1' });

    for (const other of [
      { ...OWNER, userId: 'staff_2' },
      { ...OWNER, organizationId: 'org_door_draft_other' },
    ]) {
      currentActor = other;
      expect(await read()).toBeNull();
      expect((await save({ sessionId, qrPayload: 'stolen' })).statusCode).toBe(404);
    }
    currentActor = OWNER;
    expect(await read()).toMatchObject({ qrPayload: 'ticket-1' });
  });

  it('refuses a draft for a different event', async () => {
    const { sessionId } = await openShift();
    const response = await save({ sessionId, qrPayload: 'ticket-1' }, OTHER_EVENT_ID);
    expect(response.statusCode).toBe(404);
  });

  it('keeps the ticket but reports the shift as ended after a revoke', async () => {
    const { sessionId } = await openShift();
    await save({ sessionId, qrPayload: 'ticket-1' });
    await services.repos().scannerSessions.revoke(sessionId, 'test');

    expect(await read()).toMatchObject({ shiftActive: false, qrPayload: 'ticket-1' });
    expect((await save({ sessionId, qrPayload: 'ticket-2' })).statusCode).toBe(400);
  });

  it('drops the draft once the shift has expired', async () => {
    const { sessionId } = await openShift();
    await save({ sessionId, qrPayload: 'ticket-1' });
    const { drafts } = services.repos().doorDrafts as unknown as {
      drafts: Map<string, Record<string, unknown>>;
    };
    for (const [key, draft] of drafts) {
      drafts.set(key, { ...draft, expiresAt: '2020-01-01T00:00:00.000Z' });
    }
    expect(await read()).toBeNull();
    expect(drafts.size).toBe(0);
  });
});
