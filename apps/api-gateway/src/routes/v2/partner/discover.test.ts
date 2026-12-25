import { describe, expect, it } from 'vitest';

import { seedApprovedPartnerOrganization } from '../../../test-utils/approved-partner-organization.js';
import { buildPartnerTestServer } from '../../../test-utils/partner-test-server.js';

import partnerDiscoveryRoutes from './discover.js';
import partnerOrganizationRoutes from './organizations.js';
import partnerPartnershipRoutes from './partnerships.js';
import promoterConnectionRoutes from './promoter-connections.js';
import partnerVenueRoutes from './venues.js';

/**
 * ─── Partner discovery over HTTP ────────────────────────────────────────────
 *
 * The dashboard's Discover tab called this path before the route existed and
 * read every 404 as "no partners" — the tab was empty by construction. These
 * tests pin the browse contract: real orgs/venues, self excluded, live
 * counterparts excluded, kind + search filters.
 */

let keySeq = 0;
const buildServer = () =>
  buildPartnerTestServer({
    routes: [
      partnerOrganizationRoutes,
      partnerVenueRoutes,
      partnerPartnershipRoutes,
      promoterConnectionRoutes,
      partnerDiscoveryRoutes,
    ],
  });

type Server = Awaited<ReturnType<typeof buildServer>>;

const read = (org: string) => ({ 'x-organization-id': org });
const write = (org: string) => ({
  ...read(org),
  'idempotency-key': `dsc-key-${++keySeq}`,
});

async function createOrganization(server: Server, name: string): Promise<string> {
  ++keySeq;
  const created = await seedApprovedPartnerOrganization({
    name,
    slug: `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${keySeq}`,
  });
  const id: string = created.id;
  return id;
}

async function createVenue(server: Server, org: string, name: string): Promise<string> {
  const created = await server.inject({
    method: 'POST',
    url: `/organizations/${org}/venues`,
    headers: write(org),
    payload: { name, slug: `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${++keySeq}` },
  });
  const id: string = created.json().id;
  return id;
}

describe('partner discovery', () => {
  it('lists other organizations as host candidates, excluding self', async () => {
    const server = await buildServer();
    const mine = await createOrganization(server, 'My Venue Org');
    const hostOrg = await createOrganization(server, 'Night Owls');

    const response = await server.inject({
      method: 'GET',
      url: `/organizations/${mine}/discover-partners?type=host&limit=20`,
      headers: read(mine),
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    const ids = body.items.map((item: { organizationId: string }) => item.organizationId);
    expect(ids).toContain(hostOrg);
    expect(ids).not.toContain(mine);
    expect(body.items[0]).toMatchObject({ kind: 'host', name: 'Night Owls' });
    await server.close();
  });

  it('returns the city a host saved on its profile, and null when it has none', async () => {
    const server = await buildServer();
    const mine = await createOrganization(server, 'City Base');
    await seedApprovedPartnerOrganization({
      name: 'Citycheck Mumbai Host',
      slug: `citycheck-mumbai-${++keySeq}`,
      settings: { partnerProfile: { city: 'Mumbai' } },
    });
    await seedApprovedPartnerOrganization({
      name: 'Citycheck Blank Host',
      slug: `citycheck-blank-${++keySeq}`,
      settings: { partnerProfile: { city: '' } },
    });

    const response = await server.inject({
      method: 'GET',
      url: `/organizations/${mine}/discover-partners?type=host&q=citycheck&limit=20`,
      headers: read(mine),
    });

    expect(response.statusCode).toBe(200);
    const cityByName = Object.fromEntries(
      response
        .json()
        .items.map((item: { name: string; city: string | null }) => [item.name, item.city]),
    );
    expect(cityByName).toEqual({
      'Citycheck Mumbai Host': 'Mumbai',
      'Citycheck Blank Host': null,
    });
    await server.close();
  });

  it('lists other orgs venues as venue candidates with the partnership key', async () => {
    const server = await buildServer();
    const mine = await createOrganization(server, 'My Host Org');
    const venueOrg = await createOrganization(server, 'Venue Owner');
    const venueId = await createVenue(server, venueOrg, 'Sky Bar');

    const response = await server.inject({
      method: 'GET',
      url: `/organizations/${mine}/discover-partners?type=venue&limit=20`,
      headers: read(mine),
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.items).toMatchObject([
      {
        id: venueId,
        kind: 'venue',
        name: 'Sky Bar',
        organizationId: venueOrg,
        venueId,
      },
    ]);
    await server.close();
  });

  it('hides counterparts with a live partnership', async () => {
    const server = await buildServer();
    const venueOrg = await createOrganization(server, 'Venue Org');
    const venueId = await createVenue(server, venueOrg, 'Sky Bar');
    const hostOrg = await createOrganization(server, 'Host Org');

    await server.inject({
      method: 'POST',
      url: '/partnerships',
      headers: write(hostOrg),
      payload: { venueId, initiatedBy: 'host' },
    });

    const response = await server.inject({
      method: 'GET',
      url: `/organizations/${venueOrg}/discover-partners?type=host&limit=20`,
      headers: read(venueOrg),
    });

    expect(response.statusCode).toBe(200);
    const ids = response
      .json()
      .items.map((item: { organizationId: string }) => item.organizationId);
    expect(ids).not.toContain(hostOrg);
    await server.close();
  });

  it('hides a venue while the promoter has a pending or active connection to its owner', async () => {
    const server = await buildServer();
    const promoter = await createOrganization(server, 'Connecting Promoter');
    const venueOrg = await createOrganization(server, 'Connected Venue Owner');
    const connectedVenue = await createVenue(server, venueOrg, 'Connected Club');
    const otherOrg = await createOrganization(server, 'Other Venue Owner');
    const otherVenue = await createVenue(server, otherOrg, 'Other Club');
    const venueIds = async (): Promise<string[]> => {
      const response = await server.inject({
        method: 'GET',
        url: `/organizations/${promoter}/discover-partners?type=venue&limit=100`,
        headers: read(promoter),
      });
      expect(response.statusCode).toBe(200);
      return response.json().items.map((item: { id: string }) => item.id);
    };
    expect(await venueIds()).toEqual(expect.arrayContaining([connectedVenue, otherVenue]));

    const requested = await server.inject({
      method: 'POST',
      url: '/promoter-connections',
      headers: write(promoter),
      payload: { counterpartyId: venueOrg, targetType: 'venue', initiatedBy: 'promoter' },
    });
    expect(requested.statusCode).toBe(201);
    const whilePending = await venueIds();
    expect(whilePending).not.toContain(connectedVenue);
    expect(whilePending).toContain(otherVenue);

    const connectionUrl = `/promoter-connections/${requested.json().id as string}`;
    const approved = await server.inject({
      method: 'POST',
      url: `${connectionUrl}/approve`,
      headers: write(venueOrg),
    });
    expect(approved.json()).toMatchObject({ status: 'active' });
    expect(await venueIds()).not.toContain(connectedVenue);

    // Once the connection ends a new request is allowed, so the venue returns.
    const revoked = await server.inject({
      method: 'POST',
      url: `${connectionUrl}/revoke`,
      headers: write(promoter),
    });
    expect(revoked.json()).toMatchObject({ status: 'revoked' });
    expect(await venueIds()).toContain(connectedVenue);
    await server.close();
  });

  it('keeps a venue visible to a host whose only link to its owner is as a promoter target', async () => {
    // A promoter connection does not stop a host↔venue partnership, so hiding
    // the venue here would remove a request the host can still send.
    const server = await buildServer();
    const host = await createOrganization(server, 'Targeted Host');
    const promoterWithVenue = await createOrganization(server, 'Promoter With Venue');
    const venueId = await createVenue(server, promoterWithVenue, 'Promoter Owned Club');
    const requested = await server.inject({
      method: 'POST',
      url: '/promoter-connections',
      headers: write(promoterWithVenue),
      payload: { counterpartyId: host, targetType: 'host', initiatedBy: 'promoter' },
    });
    expect(requested.statusCode).toBe(201);

    const response = await server.inject({
      method: 'GET',
      url: `/organizations/${host}/discover-partners?type=venue&limit=100`,
      headers: read(host),
    });

    expect(response.json().items.map((item: { id: string }) => item.id)).toContain(venueId);
    await server.close();
  });

  it('filters by search text', async () => {
    // NOTE: names are unique per test — the memory driver is memoized per
    // process, so orgs created by earlier tests in this file are still
    // browseable here.
    const server = await buildServer();
    const mine = await createOrganization(server, 'Search Base');
    await createOrganization(server, 'Velvet Owls Search');
    await createOrganization(server, 'Daydreamers Search');

    const response = await server.inject({
      method: 'GET',
      url: `/organizations/${mine}/discover-partners?q=velvet%20owls&limit=20`,
      headers: read(mine),
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().items.map((item: { name: string }) => item.name)).toEqual([
      'Velvet Owls Search',
    ]);
    await server.close();
  });

  it('finds a partner by the display name on its card', async () => {
    const server = await buildServer();
    const mine = await createOrganization(server, 'Display Base');
    await seedApprovedPartnerOrganization({
      name: 'Registered Pvt Ltd',
      slug: `registered-${++keySeq}`,
      settings: { partnerProfile: { displayName: 'Moonlight Zebra' } },
    });
    const response = await server.inject({
      method: 'GET',
      url: `/organizations/${mine}/discover-partners?q=moonlight%20zebra`,
      headers: read(mine),
    });
    expect(response.json().items.map((item: { name: string }) => item.name)).toEqual([
      'Moonlight Zebra',
    ]);
    await server.close();
  });

  it('sorts, filters by city and returns numbered pages', async () => {
    const server = await buildServer();
    const mine = await createOrganization(server, 'Paging Base');
    for (const [name, city] of [
      ['Pagetest Bravo', 'Pune'],
      ['pagetest alpha', 'Pune'],
      ['Pagetest Delta', 'Mumbai'],
      ['Pagetest Charlie', 'Pune'],
    ] as const) {
      await seedApprovedPartnerOrganization({
        name,
        slug: `pagetest-${++keySeq}`,
        settings: { partnerProfile: { city } },
      });
    }
    const list = async (params: string) => {
      const response = await server.inject({
        method: 'GET',
        url: `/organizations/${mine}/discover-partners?type=host&q=pagetest&${params}`,
        headers: read(mine),
      });
      expect(response.statusCode, response.body).toBe(200);
      const body = response.json();
      return {
        names: body.items.map((item: { name: string }) => item.name),
        pageInfo: body.pageInfo,
      };
    };
    expect(await list('sort=name_asc&city=pune&limit=2&page=1')).toEqual({
      names: ['pagetest alpha', 'Pagetest Bravo'],
      pageInfo: { page: 1, pageSize: 2, total: 3, hasNextPage: true },
    });
    expect(await list('sort=name_asc&city=pune&limit=2&page=2')).toEqual({
      names: ['Pagetest Charlie'],
      pageInfo: { page: 2, pageSize: 2, total: 3, hasNextPage: false },
    });
    expect((await list('sort=name_desc&limit=1')).names).toEqual(['Pagetest Delta']);
    expect((await list('page=9')).names).toEqual([]);
    await server.close();
  });

  it.each(['sort=popular', 'page=0'])('422s on %s', async (params) => {
    const server = await buildServer();
    const mine = await createOrganization(server, 'Invalid Query Org');
    const response = await server.inject({
      method: 'GET',
      url: `/organizations/${mine}/discover-partners?${params}`,
      headers: read(mine),
    });
    expect(response.statusCode).toBe(422);
    await server.close();
  });

  it('refuses to browse for an organization the caller is not in', async () => {
    const server = await buildServer();
    const mine = await createOrganization(server, 'My Org');
    const stranger = await createOrganization(server, 'Stranger Org');

    const response = await server.inject({
      method: 'GET',
      url: `/organizations/${stranger}/discover-partners?limit=20`,
      headers: read(mine),
    });

    expect(response.statusCode).toBe(403);
    await server.close();
  });

  it('422s without the organization header', async () => {
    const server = await buildServer();
    const mine = await createOrganization(server, 'My Org');

    const response = await server.inject({
      method: 'GET',
      url: `/organizations/${mine}/discover-partners?limit=20`,
    });

    expect(response.statusCode).toBe(422);
    await server.close();
  });
});
