'use client';

import Link from 'next/link';
import { useCallback, useState } from 'react';

import { getGuestToneClass } from '../eventDetailPalette';

import styles from './EventDetailView.module.css';
import { EventSheet } from './EventSheet';

import type { EventDetailGuest } from '../types/event-detail.types';

/** Faces only. The page never says how many people are going. */
export function GuestlistPreviewClient({
  guests,
  past = false,
}: {
  readonly guests: readonly EventDetailGuest[];
  readonly past?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => {
    setOpen(false);
  }, []);
  const names = guests.slice(0, 2).map((guest) => guest.name);
  const who = guests.length > 2 ? `${names.join(', ')} and others` : names.join(' and ');

  return (
    <>
      <button
        type="button"
        className={styles['going']}
        aria-label={past ? 'See who went' : 'See who’s going'}
        onClick={() => {
          setOpen(true);
        }}
      >
        <span className={styles['faces']}>
          {guests.slice(0, 6).map((guest) => (
            <span
              key={guest.id}
              className={`${styles['face'] ?? ''} ${getGuestToneClass(guest.tone)}`}
            >
              {guest.initials}
            </span>
          ))}
        </span>
        <span className={styles['goingText']}>
          {who} {past ? 'went' : 'going'}
        </span>
      </button>
      {open ? (
        <EventSheet title={past ? 'Who went' : 'Who’s going'} onClose={close}>
          <ul className={styles['people']}>
            {guests.map((guest) => (
              <li key={guest.id}>
                <Link
                  href={`/profile/${encodeURIComponent(guest.id)}`}
                  aria-label={`View ${guest.name} profile`}
                  className={styles['person']}
                >
                  <span
                    className={`${styles['personFace'] ?? ''} ${getGuestToneClass(guest.tone)}`}
                  >
                    {guest.initials}
                  </span>
                  {guest.name}
                </Link>
              </li>
            ))}
          </ul>
        </EventSheet>
      ) : null}
    </>
  );
}
