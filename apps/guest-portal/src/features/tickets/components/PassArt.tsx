import { TicketBars } from '@/features/booking/components/TicketBars';
import { EventPosterArt } from '@/features/event-detail/components/EventPosterArt';

import { FALLBACK_POSTER } from '../wallet-mapping';

import styles from './Tickets.module.css';

import type { UserTicketItem } from '../types/tickets.types';

export interface PassPicture {
  readonly title: string;
  readonly image: string;
  readonly titleFont?: string | undefined;
}

export function pictureOf(ticket: UserTicketItem): PassPicture {
  return { title: ticket.eventTitle, image: ticket.posterUrl, titleFont: ticket.titleFont };
}

/** The poster to read the page colour from, or nothing when there is only a stand-in. */
export function colourSource(image: string): string | null {
  return image && image !== FALLBACK_POSTER ? image : null;
}

/** One whole ticket: poster on top, white stub below. */
export function PassStub({
  picture,
  name,
  note,
  bars = false,
  dull = false,
}: {
  readonly picture: PassPicture;
  readonly name: string;
  readonly note: string;
  readonly bars?: boolean;
  readonly dull?: boolean;
}) {
  return (
    <div className={styles['stubCard']} data-dull={dull}>
      <div className={styles['stubBody']}>
        <div aria-hidden="true" className={styles['stubArt']}>
          <EventPosterArt subject={picture} />
        </div>
        <div className={styles['stubFoot']}>
          <div className={styles['grow']}>
            <div className={styles['stubName']}>{name}</div>
            <div className={styles['stubNote']}>{note}</div>
          </div>
          {bars ? <TicketBars width={56} /> : null}
        </div>
      </div>
    </div>
  );
}
