'use client';

import { useState } from 'react';

import styles from './EventDetailView.module.css';
import { EventPosterArt } from './EventPosterArt';
import { EventSheet } from './EventSheet';

import type { EventDetailFixture } from '../types/event-detail.types';

export function EventShareSheet({
  event,
  when,
  where,
  referralCode,
  onClose,
}: {
  readonly event: EventDetailFixture;
  readonly when: string;
  readonly where: string;
  /** Kept in the link so the promoter still gets the credit. */
  readonly referralCode?: string | undefined;
  readonly onClose: () => void;
}) {
  const [result, setResult] = useState<'idle' | 'copied' | 'failed'>('idle');
  // Codes in the address after # are private to the guest, so they are never shared.
  const link = `${window.location.origin}/event/${encodeURIComponent(event.slug)}${referralCode ? `?ref=${encodeURIComponent(referralCode)}` : ''}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setResult('copied');
    } catch {
      setResult('failed');
    }
  };
  return (
    <EventSheet title="Share this night" onClose={onClose}>
      <div className={styles['shareCard']}>
        <div className={styles['shareArt']}>
          <EventPosterArt
            subject={{
              title: event.title,
              image: event.image,
              titleFont: event.media?.titleFont,
            }}
          />
        </div>
        <div className={styles['shareText']}>
          <p className={styles['shareTitle']}>{event.title}</p>
          <p>{when}</p>
          <p>{where}</p>
        </div>
      </div>
      <div className={styles['field']}>
        <span className={styles['shareLink']}>{link.replace(/^https?:\/\//, '')}</span>
        <button
          type="button"
          onClick={() => void copy()}
          className={`${styles['fieldButton'] ?? ''} ${result === 'copied' ? (styles['fieldButtonDone'] ?? '') : ''}`}
        >
          {result === 'copied' ? 'Copied' : 'Copy link'}
        </button>
      </div>
      <p role="status" className={result === 'failed' ? styles['fieldError'] : styles['hidden']}>
        {result === 'copied'
          ? 'Event link copied.'
          : result === 'failed'
            ? 'The link didn’t copy. Try again.'
            : ''}
      </p>
    </EventSheet>
  );
}
