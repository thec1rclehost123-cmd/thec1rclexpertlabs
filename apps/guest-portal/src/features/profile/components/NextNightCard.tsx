'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';

import { Icon } from '@/components/ui/Icon';
import { EventPosterArt } from '@/features/event-detail/components/EventPosterArt';
import { formatEventDay, formatEventTime } from '@/features/event-detail/event-detail-format';
import { FALLBACK_IMAGE } from '@/features/event-detail/event-detail-mapping';

import styles from './Profile.module.css';

import type { ProfileNextNight } from '../types/profile.types';

const LONG_NAME = 20;

export function NextNightCard({ night }: { readonly night: ProfileNextNight }) {
  const [hasPhoto, setHasPhoto] = useState(night.image !== FALLBACK_IMAGE);
  const when = `${formatEventDay(night.startsAt)}, ${formatEventTime(night.startsAt)}`;
  const many = night.passCount > 1;
  return (
    <Link
      href="/tickets"
      aria-label={`${night.title}, ${when}. Open your ${many ? 'passes' : 'pass'}`}
      className={styles['next']}
    >
      {hasPhoto ? (
        <span aria-hidden="true" className={styles['nextBlur']}>
          <Image
            src={night.image}
            alt=""
            fill
            unoptimized
            sizes="744px"
            onError={() => {
              setHasPhoto(false);
            }}
          />
        </span>
      ) : null}
      <span className={styles['nextShade']} />
      <span className={styles['nextArt']}>
        <EventPosterArt subject={night} />
      </span>
      <span className={styles['nextWords']}>
        <span
          className={`${styles['nextName'] ?? ''} ${night.title.length > LONG_NAME ? (styles['nextLong'] ?? '') : ''}`}
        >
          {night.title}
        </span>
        <span className={styles['facts']}>
          <span>
            <Icon name="calendar" />
            {when}
          </span>
          {night.venue ? (
            <span>
              <Icon name="pin" />
              {night.venue}
            </span>
          ) : null}
        </span>
        <span className={styles['pass']}>
          <b>
            <Icon name="qr" />
            {many ? 'Show passes' : 'Show pass'}
          </b>
          <span>{many ? `${String(night.passCount)} passes` : '1 pass'}</span>
        </span>
      </span>
    </Link>
  );
}
