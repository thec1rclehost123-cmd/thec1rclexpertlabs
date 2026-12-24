import { DirectoryLanding } from '@/features/directory/components/DirectoryLanding';
import { getCatalogDirectory } from '@/lib/catalog/catalog-data';
import { buildPublicMetadata } from '@/lib/seo/metadata';
import { isProductionSeo } from '@/lib/seo/site';

import type { Metadata } from 'next';

export function generateMetadata(): Metadata {
  return buildPublicMetadata({
    path: '/hosts',
    title: 'Hosts and Venues',
    description: 'Discover public hosts and venues on THE C1RCLE.',
    // Public list contracts do not yet expose verified/indexable entity states.
    indexable: false,
  });
}

export default async function HostsPage() {
  const { hosts, venues } = isProductionSeo()
    ? { hosts: [], venues: [] }
    : await getCatalogDirectory();
  return <DirectoryLanding hosts={hosts} venues={venues} />;
}
