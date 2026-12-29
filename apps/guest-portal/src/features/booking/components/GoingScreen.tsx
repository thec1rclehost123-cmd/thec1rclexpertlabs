'use client';

/* eslint-disable no-restricted-syntax -- the page colour comes from the poster at runtime */

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useState, type CSSProperties, type ReactNode } from 'react';

import { Icon } from '@/components/ui/Icon';
import { EventPhoto } from '@/features/event-detail/components/EventPhoto';
import { EventPosterArt, posterTitleSize } from '@/features/event-detail/components/EventPosterArt';
import { EventShareSheet } from '@/features/event-detail/components/EventShareSheet';
import { formatEventDay, formatEventTime } from '@/features/event-detail/event-detail-format';
import { FALLBACK_IMAGE, FALLBACK_VENUE } from '@/features/event-detail/event-detail-mapping';
import { useEventColour } from '@/features/event-detail/use-event-colour';

import styles from './Confirmation.module.css';
import vinyl from './vinyl.webp';

import type { BookingEventFixture } from '../types/booking.types';
import type { EventDetailFixture } from '@/features/event-detail/types/event-detail.types';

const BAND = Array.from({ length: 28 }, (_, index) => index);
const names = new Intl.ListFormat('en-GB', { type: 'conjunction' });

/** Tickets are ready: the poster slides off its record. */
export function GoingScreen({
  event,
  details,
  heading,
  children,
}: {
  readonly event: BookingEventFixture;
  readonly details: EventDetailFixture | null;
  readonly heading: string;
  readonly children: ReactNode;
}) {
  const [sharing, setSharing] = useState(false);
  const closeShare = useCallback(() => {
    setSharing(false);
  }, []);
  const { colour } = useEventColour(
    event.image && event.image !== FALLBACK_IMAGE ? event.image : null,
  );
  const [noPoster, setNoPoster] = useState(false);
  // A missing poster is already drawn as the event's name, so the name isn't lettered twice.
  const lettered = !noPoster && Boolean(event.image) && event.image !== FALLBACK_IMAGE;
  const known = event.detailsAvailable !== false && event.startsAt !== '';
  const postponed = details?.lifecycle === 'postponed';
  const when = postponed
    ? 'Postponed. The host will set a new date.'
    : known
      ? `${formatEventDay(event.startsAt)}, ${formatEventTime(event.startsAt)}`
      : '';
  const where =
    event.venue === FALLBACK_VENUE
      ? 'Venue to be announced'
      : [...new Set([event.venue, event.city])].filter(Boolean).join(', ');
  const acts = (details?.media?.spotlights ?? []).filter((act) => act.imageUrl).slice(0, 3);

  return (
    <div className={styles['going']} style={{ '--event-colour': colour } as CSSProperties}>
      <div aria-hidden="true" className={styles['band']}>
        <div>
          {BAND.map((index) => (
            <span key={index}>{heading}</span>
          ))}
        </div>
      </div>
      <section aria-labelledby="going-heading" className={styles['main']}>
        {lettered ? (
          <div aria-hidden="true" className={styles['lettering']}>
            <span
              data-title-font={event.titleFont ?? 'condensed'}
              style={{ fontSize: `${String(posterTitleSize(event.title, 4_200))}cqw` }}
            >
              {event.title}
            </span>
          </div>
        ) : null}
        <div aria-hidden="true" className={styles['record']}>
          <div className={styles['disc']}>
            <div>
              <span>
                <Image src={vinyl} alt="" unoptimized />
              </span>
            </div>
          </div>
          <div className={styles['sleeve']}>
            <EventPosterArt
              subject={event}
              onMissing={() => {
                setNoPoster(true);
              }}
            />
          </div>
        </div>
        <div className={styles['words']}>
          <h1 id="going-heading">{heading}</h1>
          <p className={styles['name']}>{event.title}</p>
          <div className={styles['facts']}>
            {known ? (
              <p>
                {when}
                <br />
                {where}
              </p>
            ) : (
              <p>We can’t show the event details here. Your ticket is in Tickets.</p>
            )}
            {acts.length > 0 ? (
              <div
                role="img"
                aria-label={`Playing: ${names.format(acts.map((act) => act.title))}`}
                className={styles['faces']}
              >
                {acts.map((act) => (
                  <EventPhoto key={act.id} src={act.imageUrl} alt="" width={52} height={52} />
                ))}
              </div>
            ) : null}
          </div>
          <div className={styles['bar']}>
            {details ? (
              <button
                type="button"
                aria-label="Share"
                className={styles['round']}
                onClick={() => {
                  setSharing(true);
                }}
              >
                <Icon name="share" />
              </button>
            ) : null}
            <Link href="/tickets" className={styles['view']}>
              View ticket
            </Link>
            <Link
              href={details ? `/event/${encodeURIComponent(details.slug)}` : '/explore'}
              aria-label={details ? 'Back to the event' : 'Find another event'}
              className={styles['round']}
            >
              <Icon name="close" />
            </Link>
          </div>
        </div>
      </section>
      <div className={styles['below']}>{children}</div>
      {sharing && details ? (
        <EventShareSheet event={details} when={when} where={where} onClose={closeShare} />
      ) : null}
    </div>
  );
}
