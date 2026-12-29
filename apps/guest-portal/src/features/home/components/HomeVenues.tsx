import Link from 'next/link';

import { EventPhoto } from '@/features/event-detail/components/EventPhoto';

import styles from './Home.module.css';
import { SectionTitle } from './SectionTitle';

import type { HomeVenue } from '../home-sections';

export function HomeVenues({
  venues,
  photos,
}: {
  readonly venues: readonly HomeVenue[];
  readonly photos: ReadonlyMap<string, string>;
}) {
  if (venues.length === 0) return null;
  return (
    <section aria-labelledby="home-venues-heading" className={styles['section']}>
      <SectionTitle
        id="home-venues-heading"
        start="Top"
        accent="venues"
        link={{ href: '/hosts', label: 'See all venues' }}
      />
      <div className={styles['venues']}>
        {venues.map((venue) => (
          <Link
            key={venue.slug}
            href={`/venue/${encodeURIComponent(venue.slug)}`}
            aria-label={`Explore events at ${venue.name}${venue.city ? `, ${venue.city}` : ''}`}
            className={styles['venue']}
          >
            <EventPhoto
              src={photos.get(venue.slug)}
              alt=""
              fill
              sizes="(max-width: 859px) 50vw, 300px"
              className={styles['venuePhoto']}
              fallback={
                <span aria-hidden="true" className={styles['venueLetters']}>
                  {venue.name.slice(0, 2)}
                </span>
              }
            />
            <span className={styles['venueText']}>
              <span className={styles['venueName']}>{venue.name}</span>
              {venue.city ? <span className={styles['venueCity']}>{venue.city}</span> : null}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
