import ui from '@/components/ui/ui.module.css';
import { loadExploreEvents } from '@/features/explore/explore-data';
import styles from '@/features/home/components/Home.module.css';
import { HomeFeatured } from '@/features/home/components/HomeFeatured';
import { HomeGetApp } from '@/features/home/components/HomeGetApp';
import { HomeHero } from '@/features/home/components/HomeHero';
import { HomeMoments } from '@/features/home/components/HomeMoments';
import { HomeNights } from '@/features/home/components/HomeNights';
import { HomeNotice } from '@/features/home/components/HomeNotice';
import { HomeScenes } from '@/features/home/components/HomeScenes';
import { HomeVenues } from '@/features/home/components/HomeVenues';
import { FEATURED_COUNT, pickForYou, pickFree, pickVenues } from '@/features/home/home-sections';
import { loadVenuePhotos } from '@/features/home/home-venue-photos';
import { JsonLd } from '@/lib/seo/json-ld';
import { buildPublicMetadata } from '@/lib/seo/metadata';
import { absoluteUrl } from '@/lib/seo/site';

import type { Metadata } from 'next';

export function generateMetadata(): Metadata {
  return buildPublicMetadata({
    path: '/',
    title: 'THE C1RCLE | Discover Life Offline',
    description:
      'Discover C1RCLE events, venues, hosts, popups, and curated nightlife experiences.',
  });
}

// Public visibility can change immediately when a Host makes an event private.
// Render the listing from the current authoritative discovery response.
export const revalidate = 0;

export default async function HomePage() {
  const discovery = await loadExploreEvents().then(
    (events) => ({ kind: 'ready' as const, events }),
    () => ({ kind: 'unavailable' as const, events: [] }),
  );
  const organization = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'THE C1RCLE',
    url: absoluteUrl('/'),
    logo: absoluteUrl('/c1rcle-logo.webp'),
  };
  const website = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'THE C1RCLE',
    url: absoluteUrl('/'),
  };

  const { events } = discovery;
  const venues = pickVenues(events);
  const photos = await loadVenuePhotos(venues);

  return (
    <div className={`${ui['page'] ?? ''} ${styles['home'] ?? ''}`}>
      <JsonLd data={[organization, website]} />
      <HomeHero />
      {events.length === 0 ? (
        <HomeNotice kind={discovery.kind === 'unavailable' ? 'unavailable' : 'empty'} />
      ) : (
        <>
          <HomeFeatured events={events.slice(0, FEATURED_COUNT)} />
          <div className={styles['glow']}>
            <HomeScenes events={events} />
            <HomeNights
              id="home-for-you-heading"
              start="For"
              accent="you"
              events={pickForYou(events)}
            />
            <HomeNights
              id="home-free-events-heading"
              start="Free"
              accent="events"
              events={pickFree(events)}
            />
            <HomeVenues venues={venues} photos={photos} />
          </div>
        </>
      )}
      <HomeMoments />
      <HomeGetApp />
    </div>
  );
}
