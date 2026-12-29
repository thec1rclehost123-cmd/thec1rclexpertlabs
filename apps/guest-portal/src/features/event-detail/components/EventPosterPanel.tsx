'use client';

import styles from './EventDetailView.module.css';
import { EventPosterArt } from './EventPosterArt';

import type { EventDetailFixture } from '../types/event-detail.types';
import type { ReactNode } from 'react';

export function EventPosterPanel({
  event,
  dimmed = false,
  onMissing,
  children,
}: {
  readonly event: EventDetailFixture;
  readonly dimmed?: boolean;
  readonly onMissing?: () => void;
  readonly children?: ReactNode;
}) {
  return (
    <section aria-label="Event poster" className={styles['poster']}>
      <div className={`${styles['posterArt'] ?? ''} ${dimmed ? (styles['dimmed'] ?? '') : ''}`}>
        <EventPosterArt
          hero
          subject={{
            title: event.title,
            image: event.image,
            titleFont: event.media?.titleFont,
          }}
          {...(onMissing ? { onMissing } : {})}
        />
      </div>
      <div aria-hidden="true" className={styles['posterShade']} />
      {children}
    </section>
  );
}
