import { OrganizationNotFoundError } from '../../domain/errors.js';
import { isLive } from '../../domain/models/partnership.js';
import { isConnectionLive } from '../../domain/models/promoter-connection.js';
import { requireOrgAccess } from '../context.js';

import type { EntityId } from '../../domain/identity.js';
import type { Capability } from '../../domain/models/organization.js';
import type { ActorContext, ServiceDeps } from '../context.js';

/**
 * ─── Partner discovery service ──────────────────────────────────────────────
 *
 * Browse surface behind `GET /organizations/:id/discover-partners`: real
 * organizations/venues the caller could connect with — never dummy profiles.
 * An empty database yields an empty list, which the UI renders as an empty
 * state.
 *
 * Bounds, not deep pagination: every backing read is capped (`BROWSE_CAP`)
 * and kind/search/cursor filtering happens in code, so neither storage
 * driver needs new composite indexes. Exclusions keep "Send Request" honest:
 * the caller's own org, non-active rows (never returned by the browse
 * reads), and counterparts with a *live* partnership/connection are skipped,
 * so answering the card cannot 400 as "already requested".
 */

export type DiscoverPartnerKind = 'host' | 'venue' | 'promoter';

export type DiscoverPartnersSort = 'name_asc' | 'name_desc' | 'newest';

export interface DiscoverPartnersQuery {
  type?: DiscoverPartnerKind;
  q?: string;
  /** Exact city, ignoring case. */
  city?: string;
  /** Omitted keeps the storage order. */
  sort?: DiscoverPartnersSort;
  /** 1-based page number. Takes priority over `cursor`. */
  page?: number;
  cursor?: string | null;
  /** 1–100; enforced again by the route schema. */
  limit: number;
}

export interface DiscoveredPartner {
  id: EntityId;
  kind: DiscoverPartnerKind;
  name: string;
  slug: string;
  city: string | null;
  /** No organization verification concept exists yet — always false. */
  verified: boolean;
  /** Organization behind a host/promoter candidate; venue's owning org for venues. */
  organizationId: EntityId | null;
  /** Venue behind a venue candidate (the partnership request key). */
  venueId: EntityId | null;
  photoUrl?: string | null;
  coverUrl?: string | null;
  bio?: string;
  genres?: string[];
  stats?: { label: string; value: string }[];
}

export interface DiscoverPartnersPage {
  items: DiscoveredPartner[];
  total: number;
  nextCursor: string | null;
}

/** Caps every backing read. Discover itself caps at 100 per contract. */
const BROWSE_CAP = 200;

export class PartnerDiscoveryService {
  constructor(private deps: ServiceDeps) {}

  async discover(
    actor: ActorContext,
    organizationId: EntityId,
    query: DiscoverPartnersQuery,
  ): Promise<DiscoverPartnersPage> {
    requireOrgAccess(actor, organizationId);
    const caller = await this.deps.repositories.organizations.getById(organizationId);
    if (!caller) throw new OrganizationNotFoundError(organizationId);

    const [orgs, venues, partnerships, connections] = await Promise.all([
      this.deps.repositories.organizations.listActive(BROWSE_CAP),
      this.deps.repositories.venues.listActive(BROWSE_CAP),
      this.deps.repositories.partnerships.listForOrganization(organizationId, {
        limit: BROWSE_CAP,
      }),
      this.deps.repositories.promoterConnections.listForOrganization(organizationId, {
        limit: BROWSE_CAP,
      }),
    ]);
    const venueOwners = await this.deps.repositories.organizations.getByIds([
      ...new Set(venues.map((venue) => venue.organizationId)),
    ]);
    const venueOwnerById = new Map(venueOwners.map((owner) => [owner.id, owner] as const));

    // Counterparts a new request to would collide with ("one live per pair").
    const livePartnerOrgIds = new Set<EntityId>();
    const liveVenueIds = new Set<EntityId>();
    for (const p of partnerships.items) {
      if (!isLive(p)) continue;
      liveVenueIds.add(p.venueId);
      if (p.hostOrganizationId !== organizationId) livePartnerOrgIds.add(p.hostOrganizationId);
      if (p.venueOrganizationId !== organizationId) livePartnerOrgIds.add(p.venueOrganizationId);
    }
    const liveConnectionOrgIds = new Set<EntityId>();
    // Targets the caller reached out to (or was invited by) as the promoter.
    // Only these hide venues: being someone else's target does not stop the
    // caller from requesting a host↔venue partnership with that org.
    const connectedTargetIds = new Set<EntityId>();
    for (const c of connections.items) {
      if (!isConnectionLive(c)) continue;
      if (c.promoterId === organizationId) connectedTargetIds.add(c.targetId);
      if (c.promoterId !== organizationId) liveConnectionOrgIds.add(c.promoterId);
      if (c.targetId !== organizationId) liveConnectionOrgIds.add(c.targetId);
    }

    const needle = query.q?.trim().toLowerCase() ?? null;
    const matchesQ = (...names: string[]): boolean =>
      needle === null || names.some((name) => name.toLowerCase().includes(needle));
    const wantedCity = query.city?.trim().toLowerCase() ?? '';
    const matchesCity = (city: string | null): boolean =>
      wantedCity === '' || city?.trim().toLowerCase() === wantedCity;
    const wants = (kind: DiscoverPartnerKind): boolean =>
      query.type === undefined || query.type === kind;

    const items: DiscoveredPartner[] = [];
    const createdAtById = new Map<EntityId, string>();

    if (wants('host') || wants('promoter')) {
      for (const org of orgs) {
        if (org.id === organizationId) continue;
        if (livePartnerOrgIds.has(org.id) || liveConnectionOrgIds.has(org.id)) continue;
        // Pre-Phase-2 documents can predate `members`; an org without a member
        // list advertises no capability and is skipped rather than crashed on.
        const members = Array.isArray(org.members) ? org.members : [];
        const capabilities = new Set<Capability>(members.flatMap((m) => m.capabilities));
        // An org holding both capabilities appears once, as host first — the
        // dashboard splits kinds itself and de-dupes by id regardless.
        let kind: DiscoverPartnerKind | null = null;
        if (wants('host') && capabilities.has('host')) kind = 'host';
        else if (wants('promoter') && capabilities.has('promoter')) kind = 'promoter';
        if (kind === null) continue;
        if (org.settings.partnerPrivacy?.profileVisible === false) continue;
        const profile = org.settings.partnerProfile ?? {};
        // The card shows the display name, so search must match it too.
        const name = profile.displayName ?? org.name;
        if (!matchesQ(name, org.name)) continue;
        // A cleared city is stored as '' and means "no city".
        const trimmedCity = profile.city?.trim() ?? '';
        const city = trimmedCity === '' ? null : trimmedCity;
        if (!matchesCity(city)) continue;
        createdAtById.set(org.id, org.createdAt);
        items.push({
          id: org.id,
          kind,
          name,
          slug: org.slug,
          city,
          verified: false,
          organizationId: org.id,
          venueId: null,
          photoUrl: profile.photoUrl ?? null,
          coverUrl: profile.coverUrl ?? null,
          bio: profile.bio ?? '',
          genres: profile.genres ?? [],
          stats: [],
        });
      }
    }

    if (wants('venue')) {
      for (const venue of venues) {
        if (venue.organizationId === organizationId) continue;
        if (liveVenueIds.has(venue.id)) continue;
        // A connection is held with the venue's owning org (one live per pair);
        // some older rows name the venue itself.
        if (connectedTargetIds.has(venue.organizationId) || connectedTargetIds.has(venue.id))
          continue;
        const owner = venueOwnerById.get(venue.organizationId);
        if (
          !owner ||
          owner.status !== 'active' ||
          owner.settings.partnerPrivacy?.profileVisible === false
        )
          continue;
        if (!matchesQ(venue.public.name)) continue;
        if (!matchesCity(venue.public.address?.city ?? null)) continue;
        createdAtById.set(venue.id, venue.createdAt);
        items.push({
          id: venue.id,
          kind: 'venue',
          name: venue.public.name,
          slug: venue.public.slug,
          city: venue.public.address?.city ?? null,
          verified: false,
          organizationId: venue.organizationId,
          venueId: venue.id,
          photoUrl: venue.public.photoUrl,
          coverUrl: venue.public.coverUrl ?? null,
          bio: venue.public.description,
          genres: venue.public.genres ?? [],
          stats: [
            {
              label: 'Capacity',
              value:
                venue.public.capacity === null
                  ? 'Not listed'
                  : venue.public.capacity.toLocaleString('en-IN'),
            },
          ],
        });
      }
    }

    if (query.sort) {
      const { sort } = query;
      items.sort((a, b) => {
        const byName = a.name.localeCompare(b.name, 'en', { sensitivity: 'base' });
        const order =
          sort === 'newest'
            ? (createdAtById.get(b.id) ?? '').localeCompare(createdAtById.get(a.id) ?? '')
            : sort === 'name_desc'
              ? -byName
              : byName;
        // The id settles ties, so a partner can't appear on two pages.
        return order || a.id.localeCompare(b.id);
      });
    }

    // Page number, or id-offset cursor, over the filtered list (bounded arrays only).
    const total = items.length;
    const start =
      query.page !== undefined
        ? (query.page - 1) * query.limit
        : query.cursor != null
          ? items.findIndex((item) => item.id === query.cursor) + 1
          : 0;
    const slice = items.slice(start, start + query.limit);
    const last = slice[slice.length - 1];
    const nextCursor = start + query.limit < total && last ? last.id : null;
    return { items: slice, total, nextCursor };
  }
}
