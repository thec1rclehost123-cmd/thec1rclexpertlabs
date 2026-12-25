import { paginatedSchema } from '@c1rcle/api-client';
import {
  discoverPartnerDtoSchema,
  partnershipDtoSchema,
  promoterConnectionDtoSchema,
} from '@c1rcle/contracts';

import { getStaffFromApi } from '@/data/api-partner-data-source';
import { apiClient } from '@/lib/api/client';
import { loadAssignablePromoterCandidates } from '@/lib/partner/promoter-connection-repository';
import {
  toHostPartnersData,
  toPromoterPartnersData,
  toVenuePartnersData,
} from '@/lib/partner/studio-partners-view-model';

import type {
  HostPartnersData,
  PartnerDiscoverView,
  PromoterPartnersData,
  VenuePartnersData,
} from '@/data/partner-data-source';
import type {
  DiscoverPartnerDto,
  DiscoverPartnerKind,
  PartnershipDto,
  PromoterConnectionDto,
} from '@c1rcle/contracts';

function orgHeaders(organizationId: string): Record<string, string> {
  return { 'x-organization-id': organizationId };
}

async function getOrgId(): Promise<string> {
  const { getActiveOrgId } = await import('@/lib/org/active-org');
  const id = getActiveOrgId();
  if (!id) throw new Error('No active organization selected');
  return id;
}

/** Venue ↔ host edges the organization is party to, either direction. */
export async function getPartnerships(): Promise<readonly PartnershipDto[]> {
  const organizationId = await getOrgId();
  const response = await apiClient.get({
    path: `/api/v2/organizations/${encodeURIComponent(organizationId)}/partnerships`,
    schema: paginatedSchema(partnershipDtoSchema),
    headers: orgHeaders(organizationId),
  });
  return response.items;
}

/** Promoter ↔ host/venue edges the organization is party to. */
export async function getPromoterConnections(): Promise<readonly PromoterConnectionDto[]> {
  const organizationId = await getOrgId();
  const response = await apiClient.get({
    path: `/api/v2/organizations/${encodeURIComponent(organizationId)}/promoter-connections?limit=100`,
    schema: paginatedSchema(promoterConnectionDtoSchema),
    headers: orgHeaders(organizationId),
  });
  return response.items;
}

/** Real organizations/venues the caller's org could connect with. */
export async function getDiscoverablePartners(
  query: { readonly type?: DiscoverPartnerKind; readonly q?: string } = {},
): Promise<readonly DiscoverPartnerDto[]> {
  const organizationId = await getOrgId();
  const params = new URLSearchParams();
  if (query.type) params.set('type', query.type);
  if (query.q) params.set('q', query.q);
  params.set('limit', '100');
  const response = await apiClient.get({
    path: `/api/v2/organizations/${encodeURIComponent(organizationId)}/discover-partners?${params.toString()}`,
    schema: paginatedSchema(discoverPartnerDtoSchema),
    headers: orgHeaders(organizationId),
  });
  return response.items;
}

/** Venue ↔ host edges the organization is party to, either direction. */
export async function getPartnershipsForOrg(
  organizationId: string,
): Promise<readonly PartnershipDto[]> {
  const response = await apiClient.get({
    path: `/api/v2/organizations/${encodeURIComponent(organizationId)}/partnerships`,
    schema: paginatedSchema(partnershipDtoSchema),
    headers: { 'x-organization-id': organizationId },
  });
  return response.items;
}

/** Promoter ↔ host/venue edges the organization is party to. */
export async function getPromoterConnectionsForOrg(
  organizationId: string,
): Promise<readonly PromoterConnectionDto[]> {
  const response = await apiClient.get({
    path: `/api/v2/organizations/${encodeURIComponent(organizationId)}/promoter-connections?limit=100`,
    schema: paginatedSchema(promoterConnectionDtoSchema),
    headers: { 'x-organization-id': organizationId },
  });
  return response.items;
}

/** Real organizations/venues the caller's org could connect with. */
export async function getDiscoverablePartnersForOrg(
  organizationId: string,
  query: { readonly type?: DiscoverPartnerKind; readonly q?: string } = {},
): Promise<readonly DiscoverPartnerDto[]> {
  const params = new URLSearchParams();
  if (query.type) params.set('type', query.type);
  if (query.q) params.set('q', query.q);
  params.set('limit', '100');
  const response = await apiClient.get({
    path: `/api/v2/organizations/${encodeURIComponent(organizationId)}/discover-partners?${params.toString()}`,
    schema: paginatedSchema(discoverPartnerDtoSchema),
    headers: { 'x-organization-id': organizationId },
  });
  return response.items;
}

export type { PartnershipDto, PromoterConnectionDto, DiscoverPartnerDto, DiscoverPartnerKind };

function buildDiscoverQuery(
  type: DiscoverPartnerKind | undefined,
  search: string,
): { readonly type?: DiscoverPartnerKind; readonly q?: string } {
  if (type && search) return { type, q: search };
  if (type) return { type };
  if (search) return { q: search };
  return {};
}

export const DISCOVER_PAGE_SIZE = 12;

/** The Discover list on screen: which kind of partner, and how it is narrowed. */
export interface ActiveDiscover extends PartnerDiscoverView {
  readonly kind: DiscoverPartnerKind;
}

/**
 * Discover rows of one kind. The list on screen gets exactly the page asked
 * for; any other kind loads in full, because profile links look partners up there.
 */
async function loadDiscover(
  kind: DiscoverPartnerKind,
  search: string,
  active: ActiveDiscover | undefined,
): Promise<{ readonly items: readonly DiscoverPartnerDto[]; readonly total: number }> {
  if (active?.kind !== kind) {
    const items = await getDiscoverablePartners(buildDiscoverQuery(kind, search));
    return { items, total: items.length };
  }
  const organizationId = await getOrgId();
  const params = new URLSearchParams({
    type: kind,
    sort: active.sort,
    page: String(active.page),
    limit: String(DISCOVER_PAGE_SIZE),
  });
  if (search) params.set('q', search);
  if (active.city) params.set('city', active.city);
  const response = await apiClient.get({
    path: `/api/v2/organizations/${encodeURIComponent(organizationId)}/discover-partners?${params.toString()}`,
    schema: paginatedSchema(discoverPartnerDtoSchema),
    headers: orgHeaders(organizationId),
  });
  return { items: response.items, total: response.pageInfo.total };
}

/** Venue studio: hosts + promoters from partnerships/promoter-connections + discover + staff. */
export async function getVenuePartnersData(
  search = '',
  active?: ActiveDiscover,
): Promise<VenuePartnersData> {
  const organizationId = await getOrgId();
  const [partnerships, promoterConnections, discoveredHosts, discoveredPromoters, staffSlice] =
    await Promise.all([
      getPartnerships(),
      getPromoterConnections(),
      loadDiscover('host', search, active),
      loadDiscover('promoter', search, active),
      getStaffFromApi(organizationId).catch(() => ({
        staff: [],
        staffInvites: [],
        staffAccess: { canManage: true },
      })),
    ]);
  const base = toVenuePartnersData({
    partnerships,
    promoterConnections,
    discoveredHosts: discoveredHosts.items,
    discoveredPromoters: discoveredPromoters.items,
  });
  return {
    ...base,
    ...(active
      ? { discoverTotal: (active.kind === 'host' ? discoveredHosts : discoveredPromoters).total }
      : {}),
    staff: staffSlice.staff,
    staffInvites: staffSlice.staffInvites,
    staffAccess: staffSlice.staffAccess,
  };
}

/** Host studio: venues + promoters from partnerships/promoter-connections + discover + staff. */
export async function getHostPartnersData(
  search = '',
  active?: ActiveDiscover,
): Promise<HostPartnersData> {
  const organizationId = await getOrgId();
  const [
    partnerships,
    promoterConnections,
    discoveredVenues,
    discoveredPromoters,
    staffSlice,
    candidates,
  ] = await Promise.all([
    getPartnerships(),
    getPromoterConnections(),
    loadDiscover('venue', search, active),
    loadDiscover('promoter', search, active),
    getStaffFromApi(organizationId).catch(() => ({
      staff: [],
      staffInvites: [],
      staffAccess: { canManage: true },
    })),
    loadAssignablePromoterCandidates({ organizationId }).catch(() => null),
  ]);
  const base = toHostPartnersData({
    partnerships,
    promoterConnections,
    discoveredVenues: discoveredVenues.items,
    discoveredPromoters: discoveredPromoters.items,
    assignablePromoterIds: candidates ? new Set(candidates.map((item) => item.id)) : null,
  });
  return {
    ...base,
    ...(active
      ? { discoverTotal: (active.kind === 'venue' ? discoveredVenues : discoveredPromoters).total }
      : {}),
    staff: staffSlice.staff,
    staffInvites: staffSlice.staffInvites,
    staffAccess: staffSlice.staffAccess,
  };
}

/** Promoter studio: connections + discover. */
export async function getPromoterPartnersData(search = ''): Promise<PromoterPartnersData> {
  const organizationId = await getOrgId();
  const [promoterConnections, discovered] = await Promise.all([
    getPromoterConnections(),
    getDiscoverablePartners(buildDiscoverQuery(undefined, search)),
  ]);
  return toPromoterPartnersData({
    organizationId,
    promoterConnections,
    discovered,
  });
}
