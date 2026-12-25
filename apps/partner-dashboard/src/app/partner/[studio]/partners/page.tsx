import { StudioPartnersClient } from '@/components/partner-v3/partners/StudioPartnersClient';

import type {
  PartnerDiscoverView,
  PartnerSegment,
  PartnerSubView,
  PromoterPartnerFilter,
  PromoterPartnerTab,
} from '@/data/partner-data-source';

export default async function StudioPartnersPage({
  params,
  searchParams,
}: {
  readonly params: Promise<{ studio: string }>;
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { studio } = await params;
  if (studio !== 'venue' && studio !== 'host' && studio !== 'promoter') return null;

  const query = await searchParams;
  const getValue = (value: string | string[] | undefined) =>
    Array.isArray(value) ? value[0] : value;
  const tab = getValue(query['tab']);
  const view = getValue(query['view']);
  const segment: PartnerSegment =
    tab === 'promoters'
      ? 'promoters'
      : tab === 'staff'
        ? 'staff'
        : studio === 'host'
          ? 'venues'
          : 'hosts';
  const subView: PartnerSubView =
    view === 'discover' ? 'discover' : view === 'requests' ? 'requests' : 'connected';
  const profileId = getValue(query['profile']);
  const sort = getValue(query['sort']);
  const page = Number(getValue(query['page']));
  const discoverView: PartnerDiscoverView = {
    city: (getValue(query['city']) ?? '').trim().slice(0, 100),
    sort: sort === 'name_desc' || sort === 'newest' ? sort : 'name_asc',
    page: Number.isInteger(page) && page >= 1 && page <= 1000 ? page : 1,
  };
  const tabValue = getValue(query['tab']);
  const filterValue = getValue(query['filter']);
  const promoterTab: PromoterPartnerTab =
    tabValue === 'active' ||
    tabValue === 'incoming' ||
    tabValue === 'pending' ||
    tabValue === 'declined'
      ? tabValue
      : 'discover';
  const promoterFilter: PromoterPartnerFilter =
    filterValue === 'venues' || filterValue === 'hosts' ? filterValue : 'all';

  return (
    <StudioPartnersClient
      studio={studio}
      segment={segment}
      subView={subView}
      search={getValue(query['search']) ?? ''}
      discoverView={discoverView}
      promoterTab={promoterTab}
      promoterFilter={promoterFilter}
      {...(profileId ? { profileId } : {})}
    />
  );
}
