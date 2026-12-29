import Link from 'next/link';

import styles from './Account.module.css';
import { BackLink, EmptyPosters } from './AccountPage';
import { ProfileEventCollection } from './ProfileEventCollection';
import { RetryButton } from './RetryButton';

import type { ProfileEventFilter, ProfileEventSummary } from '../types/profile.types';

const filters = [
  { value: 'upcoming', label: 'Coming up' },
  { value: 'attended', label: 'Been to' },
] as const;

export function ProfileEvents({
  activeFilter,
  events,
  available = true,
}: {
  activeFilter: ProfileEventFilter;
  events: readonly ProfileEventSummary[];
  available?: boolean;
}) {
  const isAttended = activeFilter === 'attended';

  return (
    <section aria-labelledby="profile-events-heading">
      <BackLink />
      <h1 id="profile-events-heading" className={styles['live']}>
        Your nights
      </h1>
      <nav aria-label="Which nights" className={styles['pick']}>
        {filters.map((filter) => (
          <Link
            key={filter.value}
            href={`/profile?view=events&filter=${filter.value}`}
            aria-current={filter.value === activeFilter ? 'page' : undefined}
          >
            {filter.label}
          </Link>
        ))}
      </nav>

      {!available ? (
        <div role="alert">
          <p className={styles['note']}>
            {isAttended
              ? 'We couldn’t load the nights you’ve been to.'
              : 'We couldn’t load your bookings.'}{' '}
            They’re safe, so try again in a moment.
          </p>
          <RetryButton className={`${styles['orange'] ?? ''} ${styles['gapTop'] ?? ''}`} />
        </div>
      ) : events.length > 0 ? (
        <ProfileEventCollection
          key={activeFilter}
          events={events}
          label={isAttended ? 'Nights you’ve been to' : 'Upcoming nights'}
        />
      ) : (
        <EmptyPosters
          title={isAttended ? 'No nights yet' : 'Nothing booked yet'}
          text={
            isAttended
              ? 'A night shows up here after your pass is scanned at the door.'
              : 'Book a night and it shows up here.'
          }
        >
          <Link href="/explore" className={styles['orange']}>
            Browse events
          </Link>
        </EmptyPosters>
      )}
    </section>
  );
}
