import { suspendOrganization } from '@c1rcle/core/domain';
import { describe, expect, it, vi } from 'vitest';

import { createV2Services } from '../../../lib/v2-services.js';
import { seedApprovedPartnerOrganization } from '../../../test-utils/approved-partner-organization.js';
import { buildPartnerTestServer } from '../../../test-utils/partner-test-server.js';

import partnerOrganizationRoutes from './organizations.js';
import promoterConnectionRoutes from './promoter-connections.js';

/**
 * ─── Promoter connections over HTTP (Phase 1) ────────────────────────────────
 * The asymmetry is what matters: the recipient approves, only the promoter
 * revokes.
 */

let keySeq = 0;
const buildServer = () =>
  buildPartnerTestServer({ routes: [partnerOrganizationRoutes, promoterConnectionRoutes] });

type Server = Awaited<ReturnType<typeof buildServer>>;
const read = (org: string) => ({ 'x-organization-id': org });
const write = (org: string) => ({ ...read(org), 'idempotency-key': `pc-key-${++keySeq}` });

async function createOrganization(_server: Server): Promise<string> {
  ++keySeq;
  const created = await seedApprovedPartnerOrganization({ name: 'Org', slug: `org-${keySeq}` });
  const id: string = created.id;
  return id;
}

/** A promoter org opening a connection to a venue org. */
async function pending(server: Server) {
  const promoter = await createOrganization(server);
  const target = await createOrganization(server);
  const created = await server.inject({
    method: 'POST',
    url: '/promoter-connections',
    headers: write(promoter),
    payload: { counterpartyId: target, targetType: 'venue', initiatedBy: 'promoter' },
  });
  const connectionId: string = created.json().id;
  return { promoter, target, connectionId, created };
}

describe('opening a connection', () => {
  it('starts pending with the caller as the promoter side', async () => {
    const server = await buildServer();
    const { promoter, target, created } = await pending(server);

    expect(created.statusCode).toBe(201);
    expect(created.json()).toMatchObject({
      status: 'pending',
      promoterId: promoter,
      targetId: target,
      targetType: 'venue',
    });
    await server.close();
  });

  it('refuses a second live connection for the same pair', async () => {
    const server = await buildServer();
    const { promoter, target } = await pending(server);

    const second = await server.inject({
      method: 'POST',
      url: '/promoter-connections',
      headers: write(promoter),
      payload: { counterpartyId: target, targetType: 'venue', initiatedBy: 'promoter' },
    });

    // v1's "BUG-2" fix: pending OR active blocks, not pending alone.
    expect(second.statusCode).toBe(400);
    await server.close();
  });
});

describe('answering', () => {
  it('lets the recipient approve', async () => {
    const server = await buildServer();
    const { target, connectionId } = await pending(server);
    const notifications = createV2Services().repos().notifications;
    const before = await notifications.listUnreadByRecipient(target, {
      limit: 100,
      cursor: null,
    });
    const requestNotification = before.items.find(
      (notification) => notification.action?.resourceId === connectionId,
    );
    expect(requestNotification).toBeDefined();

    const response = await server.inject({
      method: 'POST',
      url: `/promoter-connections/${connectionId}/approve`,
      headers: write(target),
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ status: 'active' });
    if (!requestNotification) throw new Error('connection request notification was not created');
    await expect(notifications.getById(requestNotification.id)).resolves.toMatchObject({
      read: true,
      action: null,
    });
    await server.close();
  });

  it('resolves the recipient notification when it rejects a connection', async () => {
    const server = await buildServer();
    const { target, connectionId } = await pending(server);
    const notifications = createV2Services().repos().notifications;
    const before = await notifications.listUnreadByRecipient(target, {
      limit: 100,
      cursor: null,
    });
    const requestNotification = before.items.find(
      (notification) => notification.action?.resourceId === connectionId,
    );

    const response = await server.inject({
      method: 'POST',
      url: `/promoter-connections/${connectionId}/reject`,
      headers: write(target),
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ status: 'rejected' });
    if (!requestNotification) throw new Error('connection request notification was not created');
    await expect(notifications.getById(requestNotification.id)).resolves.toMatchObject({
      read: true,
      action: null,
    });
    await server.close();
  });

  it('refuses approval by the promoter who opened it', async () => {
    const server = await buildServer();
    const { promoter, connectionId } = await pending(server);

    const response = await server.inject({
      method: 'POST',
      url: `/promoter-connections/${connectionId}/approve`,
      headers: write(promoter),
    });

    expect(response.statusCode).toBe(400);
    await server.close();
  });

  it('lets only the promoter revoke — not the target', async () => {
    const server = await buildServer();
    const { promoter, target, connectionId } = await pending(server);

    const byTarget = await server.inject({
      method: 'POST',
      url: `/promoter-connections/${connectionId}/revoke`,
      headers: write(target),
    });
    expect(byTarget.statusCode).toBe(400);

    // Withdrawing is not the counterparty refusing you — that is `reject`.
    const byPromoter = await server.inject({
      method: 'POST',
      url: `/promoter-connections/${connectionId}/revoke`,
      headers: write(promoter),
    });
    expect(byPromoter.json()).toMatchObject({ status: 'revoked' });
    await server.close();
  });

  it('hides a connection between two other organizations', async () => {
    const server = await buildServer();
    const { connectionId } = await pending(server);
    const stranger = await createOrganization(server);

    const response = await server.inject({
      method: 'POST',
      url: `/promoter-connections/${connectionId}/approve`,
      headers: write(stranger),
    });

    expect(response.statusCode).toBe(404);
    await server.close();
  });

  it('lists from either side', async () => {
    const server = await buildServer();
    const { promoter, target } = await pending(server);

    for (const org of [promoter, target]) {
      const listed = await server.inject({
        method: 'GET',
        url: `/organizations/${org}/promoter-connections`,
        headers: read(org),
      });
      expect(listed.json().items).toHaveLength(1);
    }
    await server.close();
  });
});

describe('host city on the list', () => {
  /** A promoter connected to a host org, read back the way the Partners tab does. */
  async function listedHostCity(
    server: Server,
    settings: Parameters<typeof seedApprovedPartnerOrganization>[0]['settings'],
  ) {
    const promoter = await createOrganization(server);
    const host = await seedApprovedPartnerOrganization({
      name: 'Host Org',
      slug: `host-org-${++keySeq}`,
      capabilities: ['host'],
      settings,
    });
    const created = await server.inject({
      method: 'POST',
      url: '/promoter-connections',
      headers: write(promoter),
      payload: { counterpartyId: host.id, targetType: 'host', initiatedBy: 'promoter' },
    });
    expect(created.statusCode).toBe(201);

    const listed = await server.inject({
      method: 'GET',
      url: `/organizations/${promoter}/promoter-connections`,
      headers: read(promoter),
    });
    expect(listed.statusCode).toBe(200);
    expect(listed.json().items).toHaveLength(1);
    return listed.json().items[0].targetCity;
  }

  it('returns the city the host saved on its profile', async () => {
    const server = await buildServer();
    expect(await listedHostCity(server, { partnerProfile: { city: 'Mumbai' } })).toBe('Mumbai');
    await server.close();
  });

  it('returns null when the host has no city or cleared it', async () => {
    const server = await buildServer();
    expect(await listedHostCity(server, {})).toBeNull();
    expect(await listedHostCity(server, { partnerProfile: { city: '' } })).toBeNull();
    await server.close();
  });

  it('withholds the city when the host hides its profile', async () => {
    const server = await buildServer();
    expect(
      await listedHostCity(server, {
        partnerProfile: { city: 'Mumbai' },
        partnerPrivacy: { profileVisible: false },
      }),
    ).toBeNull();
    await server.close();
  });
});

describe('counterparty validation', () => {
  it('404s a request addressed to an organization that does not exist', async () => {
    const server = await buildServer();
    const promoter = await createOrganization(server);

    const response = await server.inject({
      method: 'POST',
      url: '/promoter-connections',
      headers: write(promoter),
      payload: { counterpartyId: 'org_missing', targetType: 'venue', initiatedBy: 'promoter' },
    });

    expect(response.statusCode).toBe(404);
    await server.close();
  });

  it('404s a request addressed to a suspended organization', async () => {
    const server = await buildServer();
    const promoter = await createOrganization(server);
    const target = await createOrganization(server);

    const organizations = createV2Services().repos().organizations;
    const org = await organizations.getById(target);
    expect(org).not.toBeNull();
    if (!org) throw new Error('seed organization missing');
    await organizations.save(suspendOrganization(org));

    const response = await server.inject({
      method: 'POST',
      url: '/promoter-connections',
      headers: write(promoter),
      payload: { counterpartyId: target, targetType: 'venue', initiatedBy: 'promoter' },
    });

    // Non-active reads as not-found — same bar the discovery browse applies,
    // and a 404 cannot be used to probe for suspended tenants.
    expect(response.statusCode).toBe(404);
    await server.close();
  });
});

describe('clicking Connect again with the same key', () => {
  const connect = (server: Server, promoter: string, target: string, key: string) =>
    server.inject({
      method: 'POST',
      url: '/promoter-connections',
      headers: { ...read(promoter), 'idempotency-key': key },
      payload: { counterpartyId: target, targetType: 'venue', initiatedBy: 'promoter' },
    });

  it('repeats the real refusal, then succeeds once the cause is gone', async () => {
    const server = await buildServer();
    const promoter = await createOrganization(server);
    const target = `late-org-${++keySeq}`;
    const key = `retry-key-${keySeq}`;

    // Nothing was saved, so the second click must not read "failed partway".
    for (const click of [1, 2]) {
      const refused = await connect(server, promoter, target, key);
      expect(refused.statusCode, `click ${click}`).toBe(404);
      expect(refused.json().message).not.toContain('Idempotency-Key');
    }

    await seedApprovedPartnerOrganization({ id: target, name: 'Late Org', slug: target });
    const accepted = await connect(server, promoter, target, key);
    expect(accepted.statusCode).toBe(201);

    // A success is still stored: one more click replays it, never duplicates it.
    const replayed = await connect(server, promoter, target, key);
    expect(replayed.statusCode).toBe(201);
    expect(replayed.json().id).toBe(accepted.json().id);
    await server.close();
  });

  it('repeats the duplicate-request reason instead of locking the key', async () => {
    const server = await buildServer();
    const { promoter, target } = await pending(server);
    const key = `retry-key-${++keySeq}`;

    for (const click of [1, 2]) {
      const refused = await connect(server, promoter, target, key);
      expect(refused.statusCode, `click ${click}`).toBe(400);
      expect(refused.json().message).toBe(
        'You already have a request or connection with this partner',
      );
    }
    await server.close();
  });

  it('still locks the key when the connection may already have been saved', async () => {
    const server = await buildServer();
    const promoter = await createOrganization(server);
    const target = await createOrganization(server);
    const key = `retry-key-${++keySeq}`;
    const repo = createV2Services().repos().promoterConnections;
    const realSave = repo.save.bind(repo);
    const save = vi.spyOn(repo, 'save').mockImplementationOnce(async (connection) => {
      await realSave(connection);
      throw new Error('connection lost after the write');
    });

    try {
      const first = await connect(server, promoter, target, key);
      expect(first.statusCode).toBe(500);
      const second = await connect(server, promoter, target, key);
      expect(second.statusCode).toBe(409);
      expect(save).toHaveBeenCalledTimes(1);
    } finally {
      save.mockRestore();
    }
    await server.close();
  });
});

describe('role gates', () => {
  const buildMemberServer = () =>
    buildPartnerTestServer({
      routes: [partnerOrganizationRoutes, promoterConnectionRoutes],
      actorRole: 'member',
    });

  it('refuses a read-only member from sending a request', async () => {
    const ownerServer = await buildServer();
    const promoter = await createOrganization(ownerServer);
    const target = await createOrganization(ownerServer);
    await ownerServer.close();

    const memberServer = await buildMemberServer();
    const response = await memberServer.inject({
      method: 'POST',
      url: '/promoter-connections',
      headers: write(promoter),
      payload: { counterpartyId: target, targetType: 'venue', initiatedBy: 'promoter' },
    });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toMatchObject({ code: 'forbidden' });
    await memberServer.close();
  });

  it('refuses a read-only member from blocking or revoking', async () => {
    const ownerServer = await buildServer();
    const { promoter, target, connectionId } = await pending(ownerServer);
    await ownerServer.close();

    const memberServer = await buildMemberServer();
    for (const [action, org] of [
      ['block', target],
      ['revoke', promoter],
    ] as const) {
      const response = await memberServer.inject({
        method: 'POST',
        url: `/promoter-connections/${connectionId}/${action}`,
        headers: write(org),
      });
      expect(response.statusCode).toBe(403);
    }
    await memberServer.close();
  });

  it('still lets a read-only member of the recipient org answer', async () => {
    // The partnership routes documented this exact risk: gating answers on a
    // manage permission locks out every member-role counterparty with a 403
    // that reads as "accept is broken".
    const ownerServer = await buildServer();
    const { target, connectionId } = await pending(ownerServer);
    await ownerServer.close();

    const memberServer = await buildMemberServer();
    const response = await memberServer.inject({
      method: 'POST',
      url: `/promoter-connections/${connectionId}/approve`,
      headers: write(target),
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ status: 'active' });
    await memberServer.close();
  });
});
