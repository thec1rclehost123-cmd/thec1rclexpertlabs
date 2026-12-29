import Link from 'next/link';

import { EventPosterArt } from '@/features/event-detail/components/EventPosterArt';

import { nightAction, nightWhen, nightWhere } from '../place-format';

import styles from './Place.module.css';
import { PlaceHeading } from './PlaceHeading';
import { RetryButton } from './RetryButton';

import type { ExploreEvent } from '@/features/explore/types/explore.types';

/** `null` means the list didn't load, which is not the same as having no nights. */
export function PlaceNights({
  nights,
  showVenue = false,
}: {
  readonly nights: readonly ExploreEvent[] | null;
  readonly showVenue?: boolean;
}) {
  const inOrder = nights?.toSorted((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  return (
    <section aria-labelledby="next-nights" className={styles['section']}>
      <PlaceHeading
        id="next-nights"
        text="Next"
        orange={nights?.length === 1 ? 'night' : 'nights'}
      />
      {inOrder?.length ? (
        <ul className={styles['nights']}>
          {inOrder.map((event) => {
            const when = nightWhen(event);
            const where = showVenue ? nightWhere(event) : null;
            const action = nightAction(event);
            return (
              <li key={event.id}>
                <Link
                  href={`/event/${encodeURIComponent(event.slug)}`}
                  aria-label={[event.title, when, where, action].filter(Boolean).join(', ')}
                  className={styles['night']}
                >
                  <span className={styles['nightArt']}>
                    <EventPosterArt subject={event} />
                  </span>
                  <span className={styles['nightWords']}>
                    <span className={styles['nightName']}>{event.title}</span>
                    <span className={styles['nightLine']}>{when}</span>
                    {where ? <span className={styles['nightLine']}>{where}</span> : null}
                    <span className={styles['nightAction']}>{action}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className={styles['empty']}>
          <h3>{nights ? 'No upcoming nights' : 'We couldn’t load the nights'}</h3>
          <p>
            {nights
              ? 'New nights show up here when they’re announced.'
              : 'It’s on our side, not yours. Try again in a moment.'}
          </p>
          {nights ? (
            <Link href="/explore" className={styles['emptyLink']}>
              Browse events
            </Link>
          ) : (
            <RetryButton />
          )}
        </div>
      )}
    </section>
  );
}
