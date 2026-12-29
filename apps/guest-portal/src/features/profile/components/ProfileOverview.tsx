import Link from 'next/link';

import { EventCard } from '@/components/ui/EventCards';
import { EventPosterArt } from '@/features/event-detail/components/EventPosterArt';
import { formatShortDay } from '@/features/event-detail/event-detail-format';

import account from './Account.module.css';
import { SectionHeading } from './AccountPage';
import { NextNightCard } from './NextNightCard';
import styles from './Profile.module.css';

import type { ProfileFixture } from '../types/profile.types';

const NIGHTS_SHOWN = 5;

export function ProfileOverview({ profile }: { profile: ProfileFixture }) {
  const { nextNight, upcomingEvents, attendedEvents, savedEvents } = profile;
  const ordersKnown = profile.orderHistoryAvailable ?? true;
  const nightsKnown = profile.attendanceHistoryAvailable ?? true;
  const hasMoreUpcoming = upcomingEvents.some((event) => event.id !== nextNight?.id);

  return (
    <div className={styles['main']}>
      <section aria-labelledby="profile-next-heading" className={styles['part']}>
        <div className={account['headingRow']}>
          <SectionHeading id="profile-next-heading" first="Your next" second="night" />
          {hasMoreUpcoming ? (
            <Link
              href="/profile?view=events&filter=upcoming"
              aria-label="See all your upcoming nights"
              className={account['link']}
            >
              See all
            </Link>
          ) : null}
        </div>
        {!ordersKnown ? (
          <p role="status" className={account['note']}>
            We couldn’t load your bookings. They’re safe, so try again in a moment.
          </p>
        ) : nextNight ? (
          <NextNightCard night={nextNight} />
        ) : hasMoreUpcoming ? (
          <p className={account['note']}>No pass to show yet. See all has your bookings.</p>
        ) : (
          <>
            <p className={account['note']}>Nothing booked yet. Find your next night out.</p>
            <Link
              href="/explore"
              className={`${account['orange'] ?? ''} ${account['gapTop'] ?? ''}`}
            >
              Browse events
            </Link>
          </>
        )}
      </section>

      <section aria-labelledby="profile-saved-heading" className={styles['part']}>
        <div className={account['headingRow']}>
          <SectionHeading id="profile-saved-heading" first="Saved" second="events" />
          <Link href="/profile/saved" aria-label="See all saved events" className={account['link']}>
            See all
          </Link>
        </div>
        {savedEvents === null ? (
          <p role="status" className={account['note']}>
            We couldn’t load your saved events. Try again in a moment.
          </p>
        ) : savedEvents.length > 0 ? (
          <div className={`${account['grid'] ?? ''} ${styles['saved'] ?? ''}`}>
            {savedEvents.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        ) : (
          <p className={account['note']}>Tap the heart on any event to keep it here.</p>
        )}
      </section>

      {!nightsKnown || attendedEvents.length > 0 ? (
        <section aria-labelledby="profile-nights-heading" className={styles['part']}>
          <div className={account['headingRow']}>
            <SectionHeading id="profile-nights-heading" first="Your" second="nights" />
            {attendedEvents.length > NIGHTS_SHOWN ? (
              <Link
                href="/profile?view=events&filter=attended"
                aria-label="See all the nights you’ve been to"
                className={account['link']}
              >
                See all
              </Link>
            ) : null}
          </div>
          {nightsKnown ? (
            <ul className={styles['nights']}>
              {attendedEvents.slice(0, NIGHTS_SHOWN).map((night) => (
                <li key={night.id}>
                  <Link
                    href={night.detailHref ?? `/event/${night.slug}`}
                    className={styles['night']}
                  >
                    <span className={styles['nightDate']}>{formatShortDay(night.startsAt)}</span>
                    <span className={styles['nightWords']}>
                      <span className={styles['nightName']}>{night.title}</span>
                      {night.venue ? (
                        <span className={styles['nightPlace']}>{night.venue}</span>
                      ) : null}
                    </span>
                    <span className={styles['nightArt']}>
                      <EventPosterArt subject={night} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p role="status" className={account['note']}>
              We couldn’t load the nights you’ve been to. Try again in a moment.
            </p>
          )}
        </section>
      ) : null}
    </div>
  );
}
