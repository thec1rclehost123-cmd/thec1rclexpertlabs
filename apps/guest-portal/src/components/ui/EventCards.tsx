import Link from 'next/link';

import { EventPosterArt } from '@/features/event-detail/components/EventPosterArt';
import {
  formatEventTime,
  formatMoney,
  formatShortDay,
} from '@/features/event-detail/event-detail-format';

import styles from './ui.module.css';

import type { ExploreEvent } from '@/features/explore/types/explore.types';

const salesLabels: Partial<Record<NonNullable<ExploreEvent['salesStatus']>, string>> = {
  sold_out: 'Sold out',
  sales_paused: 'Sales paused',
  ended: 'Sales ended',
  cancelled: 'Cancelled',
  postponed: 'Postponed',
  not_yet_available: 'Not on sale yet',
  temporarily_held: 'All held',
};

/** The price, or why it can't be bought right now. */
export function eventPriceLabel(event: ExploreEvent): string {
  const status = event.salesStatus ? salesLabels[event.salesStatus] : undefined;
  if (status) return status;
  if (!event.price) return event.isFree ? 'Free' : 'See prices';
  return event.price.amountPaise === 0 ? 'Free' : formatMoney(event.price.amountPaise);
}

/** One night. `poster` is the tall card of Explore and Search, `night` the shorter one in rows. */
export function EventCard({
  event,
  look = 'poster',
}: {
  readonly event: ExploreEvent;
  readonly look?: 'poster' | 'night';
}) {
  const day = formatShortDay(event.startsAt);
  const time = formatEventTime(event.startsAt);
  const place = [event.venue, event.city]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(', ');
  const price = eventPriceLabel(event);
  return (
    <Link
      href={`/event/${encodeURIComponent(event.slug)}`}
      aria-label={`${event.title}, ${day}, ${time}, ${place}, ${price}`}
      className={styles[look]}
    >
      <span className={styles['art']}>
        <EventPosterArt subject={event} />
      </span>
      <span className={styles['shade']} />
      <span className={styles['day']}>{day}</span>
      <span className={styles['words']}>
        <span className={styles['name']}>{event.title}</span>
        <span className={styles['place']}>
          {look === 'poster' ? [time, event.venue].filter(Boolean).join(', ') : place}
        </span>
        <span className={styles['price']}>{price}</span>
      </span>
    </Link>
  );
}
