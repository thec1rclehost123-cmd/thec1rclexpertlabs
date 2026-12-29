'use client';

import { EventPosterArt } from '@/features/event-detail/components/EventPosterArt';

import styles from './Tickets.module.css';

import type { PassPicture } from './PassArt';
import type { OrderChip } from '../order-view';

/** One night in the list. */
export function TicketRow({
  picture,
  chip,
  day,
  place,
  count,
  current,
  dull = false,
  onOpen,
}: {
  readonly picture: PassPicture;
  readonly chip: OrderChip;
  readonly day: string;
  readonly place: string;
  readonly count: string;
  readonly current: boolean;
  readonly dull?: boolean;
  readonly onOpen: () => void;
}) {
  return (
    <button
      type="button"
      className={styles['row']}
      aria-current={current ? 'true' : undefined}
      aria-label={[picture.title, chip.label, day, place, count].filter(Boolean).join(', ')}
      onClick={onOpen}
    >
      <span className={styles['rowTicket']}>
        <span aria-hidden="true" className={styles['rowArt']} data-dull={dull}>
          <EventPosterArt subject={picture} />
        </span>
        <span className={styles['rowText']}>
          <span className={styles['block']}>
            <span className={styles['rowName']}>{picture.title}</span>
            <span className={styles['chip']}>
              <span aria-hidden="true" className={styles['dot']} data-tone={chip.tone} />
              {chip.label}
            </span>
          </span>
          <span className={styles['rowFoot']}>
            <span className={styles['rowDay']}>
              <span className={styles['rowDate']}>{day}</span>
              <span className={styles['rowPlace']}>{place}</span>
            </span>
            <span className={styles['rowCount']}>{count}</span>
          </span>
        </span>
      </span>
    </button>
  );
}
