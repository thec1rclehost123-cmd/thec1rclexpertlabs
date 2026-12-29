import Link from 'next/link';

import ui from '@/components/ui/ui.module.css';
import { EventPosterArt } from '@/features/event-detail/components/EventPosterArt';
import { formatEventTime, formatShortDay } from '@/features/event-detail/event-detail-format';

import styles from './Account.module.css';

import type { ProfileEventSummary } from '../types/profile.types';

export function ProfileEventCard({ event }: { event: ProfileEventSummary }) {
  const place = [formatEventTime(event.startsAt), event.venue].filter(Boolean).join(', ');
  return (
    <article>
      <Link
        href={event.detailHref ?? `/event/${event.slug}`}
        aria-label={`View ${event.title}`}
        className={ui['poster']}
      >
        <span className={ui['art']}>
          <EventPosterArt subject={event} />
        </span>
        <span className={ui['shade']} />
        <time dateTime={event.startsAt} className={ui['day']}>
          {formatShortDay(event.startsAt)}
        </time>
        <div className={ui['words']}>
          <h2 className={`${ui['name'] ?? ''} ${styles['cardTitle'] ?? ''}`}>{event.title}</h2>
          <span className={ui['place']}>{place}</span>
          {event.participationLabel ? (
            <span className={ui['price']}>{event.participationLabel}</span>
          ) : null}
        </div>
      </Link>
    </article>
  );
}
