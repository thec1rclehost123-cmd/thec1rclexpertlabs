import {
  createEvent,
  createOrganization,
  createPlatformAdmin,
  proposeAction,
  createVenue,
} from '@c1rcle/core/domain';
import { beforeEach, describe, expect, it } from 'vitest';

import type { AdminRole, PlatformUser, Venue } from '@c1rcle/core/domain';

import { createV2Services } from '../../../lib/v2-services.js';
import { buildPartnerTestServer } from '../../../test-utils/partner-test-server.js';

import adminDirectoryRoutes from './directory.js';
import adminRoutes from './onboarding-review.js';
import adminVenueActionRoutes from './venue-actions.js';

import type { FastifyInstance } from 'fastify';

/**
 * ─── Admin directory + venue suspension over HTTP (Phase 7 admin) ───────────
 * Seeds orgs / venues / events / users directly through the domain builders
 * (these routes are platform reads, not catalog writes), then asserts the
 * frozen `{ items, pageInfo }` envelope, the CSV export audit hook, and the
 * TIER2 direct `POST /admin/venues/:venueId/suspend` command (VENUE_SUSPEND
 * is a single-admin action — only TIER3 actions require dual control).
 */

const services = createV2Services();
let keySeq = 0;

async function seedAdmin(userId: string, role: AdminRole) {
  await services
    .repos()
    .platformAdmins.save(createPlatformAdmin({ id: userId, email: `${userId}@c1rcle.test`, role }));
}

function seedUser(userId: string, role: string | null): PlatformUser {
  const user: PlatformUser = {
    id: userId,
    email: `${userId}@c1rcle.test`,
    name: userId,
    image: null,
    emailVerified: true,
    role,
    createdAt: 1_700_000_000_000,
    updatedAt: 1_700_000_000_000,
  };
  (services.repos().users as unknown as { users: Map<string, PlatformUser> }).users.set(
    userId,
    user,
  );
  return user;
}

function asUser(userId: string) {
  return { 'x-user-id': userId, 'idempotency-key': `key-${++keySeq}` };
}

async function seedVenue(): Promise<Venue> {
  const org = createOrganization({
    id: `org_${++keySeq}`,
    name: `Org ${keySeq}`,
    slug: `org-${keySeq}`,
    ownerId: 'host_1',
  });
  await services.repos().organizations.save(org);
  const venue = createVenue({
    id: `venue_${keySeq}`,
    organizationId: org.id,
    ownerId: org.ownerId,
    name: 'Sky Bar',
    slug: `sky-bar-${keySeq}`,
    capacity: 120,
    city: 'Mumbai',
  });
  await services.repos().venues.save(venue);
  return venue;
}

let server: FastifyInstance;

beforeEach(async () => {
  const repos = services.repos();
  (repos.platformAdmins as unknown as { admins: Map<string, unknown> }).admins.clear();
  (repos.users as unknown as { users: Map<string, unknown> }).users.clear();
  (repos.organizations as unknown as { organizations: Map<string, unknown> }).organizations.clear();
  (repos.venues as unknown as { venues: Map<string, unknown> }).venues.clear();
  (repos.events as unknown as { events: Map<string, unknown> }).events.clear();
  (repos.proposals as unknown as { proposals: Map<string, unknown> }).proposals.clear();
  (services.adminAudits() as unknown as { records: unknown[] }).records = [];

  server = await buildPartnerTestServer({
    routes: [adminRoutes, adminDirectoryRoutes, adminVenueActionRoutes],
  });
});

describe('directory reads require platform authority', () => {
  it('refuses a non-admin on every directory read', async () => {
    for (const url of ['/admin/venues', '/admin/events', '/admin/hosts', '/admin/users']) {
      const response = await server.inject({
        method: 'GET',
        url,
        headers: { 'x-user-id': 'normal_user' },
      });
      expect(response.statusCode).toBe(401);
    }
  });
});

describe('GET /admin/venues', () => {
  it('returns seeded venues in the paginated envelope', async () => {
    await seedAdmin('admin_a', 'ops');
    const venue = await seedVenue();
    await seedVenue();

    const response = await server.inject({
      method: 'GET',
      url: '/admin/venues',
      headers: { 'x-user-id': 'admin_a' },
    });

    expect(response.statusCode).toBe(200);
    expect(response.headers['cache-control']).toContain('no-store');
    const body = response.json();
    expect(body.items).toHaveLength(2);
    expect(body.items[0]).toMatchObject({
      id: venue.id,
      name: 'Sky Bar',
      city: 'Mumbai',
      status: 'active',
      capacity: 120,
    });
    expect(body.pageInfo.hasNextPage).toBe(false);
    expect(body.pageInfo.total).toBe(2);
  });

  it('paginates with a limit', async () => {
    await seedAdmin('admin_a', 'ops');
    await seedVenue();
    await seedVenue();
    await seedVenue();

    const response = await server.inject({
      method: 'GET',
      url: '/admin/venues?limit=2',
      headers: { 'x-user-id': 'admin_a' },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().items).toHaveLength(2);
    expect(response.json().pageInfo.hasNextPage).toBe(true);
  });
});

describe('GET /admin/events', () => {
  it('returns seeded events', async () => {
    await seedAdmin('admin_a', 'ops');
    await seedVenue();
    const venues = await services.repos().venues.listAll({ limit: 1, cursor: null });
    const org = await services.repos().organizations.listAll({ limit: 1, cursor: null });
    const orgItem = org.items[0];
    const venueItem = venues.items[0];
    if (orgItem === undefined || venueItem === undefined)
      throw new Error('seed events: expected org and venue');
    const event = createEvent({
      id: 'event_1',
      organizationId: orgItem.id,
      venueId: venueItem.id,
      title: 'Sky Night',
      startAt: '2026-09-01T18:00:00Z',
    });
    await services.repos().events.save(event);

    const response = await server.inject({
      method: 'GET',
      url: '/admin/events',
      headers: { 'x-user-id': 'admin_a' },
    });

    expect(response.statusCode).toBe(200);
    expect(response.headers['cache-control']).toContain('no-store');
    const body = response.json();
    expect(body.items).toHaveLength(1);
    expect(body.items[0]).toMatchObject({
      id: 'event_1',
      title: 'Sky Night',
      status: 'draft',
      isPublic: false,
      isFree: true,
    });
  });

  it('marks the private event CSV export as non-cacheable', async () => {
    await seedAdmin('admin_a', 'ops');

    const response = await server.inject({
      method: 'GET',
      url: '/admin/events/export.csv',
      headers: { 'x-user-id': 'admin_a' },
    });

    expect(response.statusCode).toBe(200);
    expect(response.headers['cache-control']).toContain('no-store');
  });
});

describe('GET /admin/hosts', () => {
  it('returns organizations with memberCount', async () => {
    await seedAdmin('admin_a', 'ops');
    await seedVenue();

    const response = await server.inject({
      method: 'GET',
      url: '/admin/hosts',
      headers: { 'x-user-id': 'admin_a' },
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.items).toHaveLength(1);
    expect(body.items[0]).toMatchObject({
      status: 'active',
      memberCount: 1,
    });
  });
});

describe('GET /admin/users', () => {
  it('returns accounts with role metadata', async () => {
    await seedAdmin('admin_a', 'ops');
    seedUser('usr_1', 'host');

    const response = await server.inject({
      method: 'GET',
      url: '/admin/users',
      headers: { 'x-user-id': 'admin_a' },
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.items).toHaveLength(1);
    expect(body.items[0]).toMatchObject({
      id: 'usr_1',
      email: 'usr_1@c1rcle.test',
      role: 'host',
      emailVerified: true,
    });
  });
});

describe('VENUE_SUSPEND (TIER2, direct command)', () => {
  it('suspends the venue and writes an audit row', async () => {
    await seedAdmin('admin_a', 'ops');
    const venue = await seedVenue();

    const executed = await server.inject({
      method: 'POST',
      url: `/admin/venues/${venue.id}/suspend`,
      headers: {
        ...asUser('admin_a'),
        'user-agent': 'opencode-console-test/1.0',
      },
    });

    expect(executed.statusCode).toBe(200);
    expect(executed.json()).toMatchObject({ id: venue.id, status: 'suspended' });

    // The raw audit record carries the caller context the route captured
    // (the DTO intentionally omits it). This proves the requestMeta sweep.
    const raw = await services.adminAudits().listForTarget(venue.id, 10);
    const rawRow = raw.find((record) => record.action === 'VENUE_SUSPEND');
    expect(rawRow?.ipAddress).toBe('127.0.0.1');
    expect(rawRow?.userAgent).toBe('opencode-console-test/1.0');

    const audit = await server.inject({
      method: 'GET',
      url: '/admin/audit?limit=10',
      headers: { 'x-user-id': 'admin_a' },
    });
    const records = audit.json().items as {
      action: string;
      targetType: string;
      targetName: string | null;
    }[];
    const auditRow = records.find((record) => record.action === 'VENUE_SUSPEND');
    expect(auditRow).toBeDefined();
    expect(auditRow?.targetType).toBe('venue');
    expect(auditRow?.targetName).toBe('Sky Bar');
  });

  it('refuses a role below TIER2 (support cannot suspend a venue)', async () => {
    await seedAdmin('admin_support', 'support');
    const venue = await seedVenue();

    const executed = await server.inject({
      method: 'POST',
      url: `/admin/venues/${venue.id}/suspend`,
      headers: asUser('admin_support'),
    });

    expect(executed.statusCode).toBe(403);
    const reviews = await services.repos().venues.listAll({ limit: 10, cursor: null });
    expect(reviews.items[0]?.status).toBe('active');
  });

  it('repeat suspend is idempotent (200, still suspended)', async () => {
    await seedAdmin('admin_a', 'ops');
    const venue = await seedVenue();
    const first = await server.inject({
      method: 'POST',
      url: `/admin/venues/${venue.id}/suspend`,
      headers: asUser('admin_a'),
    });
    expect(first.statusCode).toBe(200);

    const second = await server.inject({
      method: 'POST',
      url: `/admin/venues/${venue.id}/suspend`,
      headers: asUser('admin_a'),
    });
    expect(second.statusCode).toBe(200);
    expect(second.json().status).toBe('suspended');
  });

  it('unknown venue id -> 404 not_found', async () => {
    await seedAdmin('admin_a', 'ops');
    const executed = await server.inject({
      method: 'POST',
      url: '/admin/venues/venue_missing/suspend',
      headers: asUser('admin_a'),
    });
    expect(executed.statusCode).toBe(404);
  });
});

describe('VENUE_REINSTATE (TIER2, direct command)', () => {
  it('reinstates a suspended venue to the literal "active" status', async () => {
    await seedAdmin('admin_a', 'ops');
    const venue = await seedVenue();
    await services
      .repos()
      .venues.save({ ...venue, status: 'suspended', version: venue.version + 1 });

    const executed = await server.inject({
      method: 'POST',
      url: `/admin/venues/${venue.id}/reinstate`,
      headers: asUser('admin_a'),
    });

    expect(executed.statusCode).toBe(200);
    expect(executed.json()).toMatchObject({ id: venue.id, status: 'active' });

    const audit = await server.inject({
      method: 'GET',
      url: '/admin/audit?limit=10',
      headers: { 'x-user-id': 'admin_a' },
    });
    const records = audit.json().items as { action: string; targetType: string }[];
    expect(records.some((record) => record.action === 'VENUE_REINSTATE')).toBe(true);
  });

  it('refuses a role below TIER2', async () => {
    await seedAdmin('admin_support', 'support');
    const venue = await seedVenue();
    await services
      .repos()
      .venues.save({ ...venue, status: 'suspended', version: venue.version + 1 });

    const executed = await server.inject({
      method: 'POST',
      url: `/admin/venues/${venue.id}/reinstate`,
      headers: asUser('admin_support'),
    });
    expect(executed.statusCode).toBe(403);
  });

  it('repeat reinstate is idempotent (200, still active)', async () => {
    await seedAdmin('admin_a', 'ops');
    const venue = await seedVenue();

    const first = await server.inject({
      method: 'POST',
      url: `/admin/venues/${venue.id}/reinstate`,
      headers: asUser('admin_a'),
    });
    expect(first.statusCode).toBe(200);
    expect(first.json().status).toBe('active');
  });
});

describe('GET /admin/users/export.csv', () => {
  it('redacts email for a non-super/finance role', async () => {
    await seedAdmin('admin_ops', 'ops');
    seedUser('usr_1', 'host');

    const response = await server.inject({
      method: 'GET',
      url: '/admin/users/export.csv',
      headers: { 'x-user-id': 'admin_ops' },
    });
    expect(response.statusCode).toBe(200);
    expect(response.headers['content-type']).toContain('text/csv');
    expect(response.headers['cache-control']).toContain('no-store');
    expect(response.body).toContain('[redacted]');
    expect(response.body).not.toContain('usr_1@c1rcle.test');
  });

  it('shows the real email for super/finance', async () => {
    await seedAdmin('admin_super', 'super');
    seedUser('usr_1', 'host');

    const response = await server.inject({
      method: 'GET',
      url: '/admin/users/export.csv',
      headers: { 'x-user-id': 'admin_super' },
    });
    expect(response.statusCode).toBe(200);
    expect(response.headers['cache-control']).toContain('no-store');
    expect(response.body).toContain('usr_1@c1rcle.test');

    const audit = await server.inject({
      method: 'GET',
      url: '/admin/audit?limit=10',
      headers: { 'x-user-id': 'admin_super' },
    });
    const records = audit.json().items as { action: string; targetType: string }[];
    expect(
      records.some(
        (record) => record.action === 'ADMIN_EXPORT' && record.targetType === 'user_directory',
      ),
    ).toBe(true);
  });
});

describe('GET /admin/lookup', () => {
  it('finds a venue by id', async () => {
    await seedAdmin('admin_a', 'ops');
    const venue = await seedVenue();

    const response = await server.inject({
      method: 'GET',
      url: `/admin/lookup?q=${venue.id}`,
      headers: { 'x-user-id': 'admin_a' },
    });
    expect(response.statusCode).toBe(200);
    expect(response.json().items).toEqual([{ type: 'venue', id: venue.id, label: 'Sky Bar' }]);
  });

  it('finds a user by id', async () => {
    await seedAdmin('admin_a', 'ops');
    const user = seedUser('usr_1', 'host');

    const response = await server.inject({
      method: 'GET',
      url: `/admin/lookup?q=${user.id}`,
      headers: { 'x-user-id': 'admin_a' },
    });
    expect(response.statusCode).toBe(200);
    expect(response.json().items).toEqual([{ type: 'user', id: user.id, label: user.email }]);
  });

  it.each(['Sky Bar', 'sky', 'BAR sky', 'skybar', 'sky-bar', 'sky bar mumbai', '  Ský Bar '])(
    'finds a venue by typing %j',
    async (q) => {
      await seedAdmin('admin_a', 'ops');
      const venue = await seedVenue();

      const response = await server.inject({
        method: 'GET',
        url: `/admin/lookup?q=${encodeURIComponent(q)}`,
        headers: { 'x-user-id': 'admin_a' },
      });
      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({
        items: [{ type: 'venue', id: venue.id, label: 'Sky Bar' }],
      });
    },
  );

  it('finds hosts and users by name, and a user by email in any case', async () => {
    await seedAdmin('admin_a', 'ops');
    const venue = await seedVenue();
    const user = seedUser('usr_priya', 'guest');
    user.name = 'Priya Shah';
    const lookup = async (q: string) =>
      (
        await server.inject({
          method: 'GET',
          url: `/admin/lookup?q=${encodeURIComponent(q)}`,
          headers: { 'x-user-id': 'admin_a' },
        })
      ).json().items;

    const org = await services.repos().organizations.getById(venue.organizationId);
    expect(await lookup(org?.name ?? '')).toEqual([
      { type: 'organization', id: org?.id, label: org?.name },
    ]);
    const userItem = { type: 'user', id: user.id, label: user.email };
    expect(await lookup('priya')).toEqual([userItem]);
    expect(await lookup(user.email.toUpperCase())).toEqual([userItem]);
  });

  it('says what to type when nothing matches', async () => {
    await seedAdmin('admin_a', 'ops');
    await seedVenue();

    for (const q of ['no such place', 'AC/DC', '---', 'ab']) {
      const response = await server.inject({
        method: 'GET',
        url: `/admin/lookup?q=${encodeURIComponent(q)}`,
        headers: { 'x-user-id': 'admin_a' },
      });
      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({
        items: [],
        hint: expect.stringContaining('e.g. "sky bar"'),
      });
    }
  });

  it('finds a proposal by id, and names the admin behind an audit record', async () => {
    await seedAdmin('admin_a', 'super');
    const headers = { 'x-user-id': 'admin_a' };
    await services.repos().proposals.save(
      proposeAction({
        id: 'prop_1',
        action: 'ADMIN_PROVISION',
        proposedBy: 'admin_a',
        proposerRole: 'super',
        reason: 'Second finance admin',
        payload: {},
      }),
    );
    const found = await server.inject({ method: 'GET', url: '/admin/lookup?q=prop_1', headers });
    expect(found.json().items).toEqual([
      { type: 'proposal', id: 'prop_1', label: 'Second finance admin' },
    ]);

    const venue = await seedVenue();
    const suspend = async () =>
      server.inject({
        method: 'POST',
        url: `/admin/venues/${venue.id}/suspend`,
        headers: asUser('admin_a'),
      });
    expect((await suspend()).statusCode).toBe(200);
    const adminName = async () =>
      (await server.inject({ method: 'GET', url: '/admin/audit?limit=10', headers })).json()
        .items[0].adminName;
    expect(await adminName()).toBe('admin_a@c1rcle.test');
    seedUser('admin_a', 'admin').name = 'Asha Rao';
    expect(await adminName()).toBe('Asha Rao');
  });

  it('returns no results for an id that matches nothing', async () => {
    await seedAdmin('admin_a', 'ops');

    const response = await server.inject({
      method: 'GET',
      url: '/admin/lookup?q=nothing_matches_this',
      headers: { 'x-user-id': 'admin_a' },
    });
    expect(response.statusCode).toBe(200);
    expect(response.json().items).toEqual([]);
  });

  it('rejects a missing/empty q as a validation error', async () => {
    await seedAdmin('admin_a', 'ops');

    const response = await server.inject({
      method: 'GET',
      url: '/admin/lookup?q=',
      headers: { 'x-user-id': 'admin_a' },
    });
    expect(response.statusCode).toBe(422);
  });

  it('a query under 3 characters is well-formed but yields no results', async () => {
    await seedAdmin('admin_a', 'ops');

    const response = await server.inject({
      method: 'GET',
      url: '/admin/lookup?q=ab',
      headers: { 'x-user-id': 'admin_a' },
    });
    expect(response.statusCode).toBe(200);
    expect(response.json().items).toEqual([]);
  });

  it('refuses a non-admin', async () => {
    const response = await server.inject({
      method: 'GET',
      url: '/admin/lookup?q=abc',
      headers: { 'x-user-id': 'not_an_admin' },
    });
    expect(response.statusCode).toBe(401);
  });
});

describe('GET /admin/audit/export.csv', () => {
  it('returns CSV with a recorded ADMIN_EXPORT row', async () => {
    await seedAdmin('admin_a', 'ops');

    const response = await server.inject({
      method: 'GET',
      url: '/admin/audit/export.csv',
      headers: { 'x-user-id': 'admin_a' },
    });

    expect(response.statusCode).toBe(200);
    expect(response.headers['content-type']).toContain('text/csv');
    expect(response.headers['cache-control']).toContain('no-store');
    expect(response.body).toContain(
      '"adminId","adminRole","action","targetType","targetId","targetName","reason","occurredAt"',
    );

    const audit = await server.inject({
      method: 'GET',
      url: '/admin/audit?limit=10',
      headers: { 'x-user-id': 'admin_a' },
    });
    const records = audit.json().items as { action: string }[];
    expect(records.some((record) => record.action === 'ADMIN_EXPORT')).toBe(true);
  });
});

describe('list search, filters and paging', () => {
  async function get(
    url: string,
  ): Promise<{ items: { id: string }[]; pageInfo: Record<string, unknown> }> {
    const response = await server.inject({
      method: 'GET',
      url,
      headers: { 'x-user-id': 'admin_a' },
    });
    expect(response.statusCode, url).toBe(200);
    return response.json();
  }

  beforeEach(async () => {
    await seedAdmin('admin_a', 'super');
  });

  it('serves a different set of records on each page', async () => {
    for (let index = 0; index < 5; index += 1) seedUser(`usr_${String(index)}`, 'guest');

    const pages = await Promise.all(
      [1, 2, 3].map((page) => get(`/admin/users?limit=2&page=${page}`)),
    );

    expect(pages.flatMap((page) => page.items.map((user) => user.id))).toEqual([
      'usr_0',
      'usr_1',
      'usr_2',
      'usr_3',
      'usr_4',
    ]);
    expect(pages.map((page) => page.pageInfo)).toEqual([
      { page: 1, pageSize: 2, total: 5, hasNextPage: true },
      { page: 2, pageSize: 2, total: 5, hasNextPage: true },
      { page: 3, pageSize: 2, total: 5, hasNextPage: false },
    ]);
  });

  it('finds a user past the first page by part of the email, and totals only the matches', async () => {
    for (let index = 0; index < 120; index += 1) seedUser(`usr_${String(index)}`, 'guest');
    seedUser('zoya_khan', 'guest');

    const body = await get('/admin/users?limit=20&q=ZOYA');

    expect(body.items.map((user) => user.id)).toEqual(['zoya_khan']);
    expect(body.pageInfo).toMatchObject({ page: 1, total: 1, hasNextPage: false });
  });

  it('combines user filters', async () => {
    seedUser('usr_guest', 'guest');
    seedUser('usr_banned', 'guest');
    seedUser('usr_partner', 'partner').emailVerified = false;
    await services.adminOps.banUser('admin_a', 'usr_banned', 'Spam');

    const ids = async (query: string) =>
      (await get(`/admin/users?${query}`)).items.map((user) => user.id);

    expect(await ids('isBanned=true')).toEqual(['usr_banned']);
    expect(await ids('role=guest&isBanned=false')).toEqual(['usr_guest']);
    expect(await ids('emailVerified=false')).toEqual(['usr_partner']);
  });

  it('filters venues by status and searches them by city', async () => {
    const venue = await seedVenue();
    await seedVenue();
    await services
      .repos()
      .venues.save({ ...venue, status: 'suspended', version: venue.version + 1 });

    expect((await get('/admin/venues?status=suspended')).items.map((item) => item.id)).toEqual([
      venue.id,
    ]);
    expect((await get('/admin/venues?q=mumbai')).pageInfo.total).toBe(2);
    expect((await get('/admin/venues?q=delhi')).items).toEqual([]);
  });

  it('pages, totals and searches the audit log', async () => {
    await services.adminOps.banUser('admin_a', 'usr_audited', 'Repeated spam');
    await services.adminOps.unbanUser('admin_a', 'usr_audited');

    const all = await get('/admin/audit?limit=1');
    expect(all.items).toHaveLength(1);
    expect(all.pageInfo.total).toBe(2);
    const found = await get('/admin/audit?q=repeated');
    expect(found.pageInfo.total).toBe(1);
    expect((await get('/admin/audit?action=USER_UNBAN')).pageInfo.total).toBe(1);
  });

  it('rejects a filter value the list does not have', async () => {
    const response = await server.inject({
      method: 'GET',
      url: '/admin/venues?status=closed',
      headers: { 'x-user-id': 'admin_a' },
    });
    expect(response.statusCode).toBe(422);
  });
});
