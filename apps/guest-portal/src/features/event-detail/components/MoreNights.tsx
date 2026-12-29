import Link from 'next/link';

import { formatEventTime, formatMoney, formatShortDay } from '../event-detail-format';

import styles from './EventDetailView.module.css';
import { EventPosterArt } from './EventPosterArt';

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

function priceLabel(event: ExploreEvent): string {
  const status = event.salesStatus ? salesLabels[event.salesStatus] : undefined;
  if (status) return status;
  if (!event.price) return event.isFree ? 'Free' : 'See prices';
  return event.price.amountPaise === 0 ? 'Free' : formatMoney(event.price.amountPaise);
}

export function MoreNights({ events }: { readonly events: readonly ExploreEvent[] }) {
  return (
    <ul className={styles['more']}>
      {events.map((event) => {
        const day = formatShortDay(event.startsAt);
        const place = [event.venue, event.city]
          .map((part) => part.trim())
          .filter(Boolean)
          .join(', ');
        const price = priceLabel(event);
        return (
          <li key={event.id}>
            <Link
              href={`/event/${encodeURIComponent(event.slug)}`}
              aria-label={`${event.title}, ${day}, ${formatEventTime(event.startsAt)}, ${place}, ${price}`}
              className={styles['card']}
            >
              <span className={styles['cardArt']}>
                <EventPosterArt subject={event} />
              </span>
              <span className={styles['cardShade']} />
              <span className={styles['cardDay']}>{day}</span>
              <span className={styles['cardText']}>
                <span className={styles['cardTitle']}>{event.title}</span>
                <span className={styles['cardPlace']}>{place}</span>
                <span className={styles['cardPrice']}>{price}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
