'use client';

/* eslint-disable no-restricted-syntax -- the lettering size depends on the length of the name */

import Image from 'next/image';
import { useState } from 'react';

import { FALLBACK_IMAGE } from '../event-detail-mapping';

import styles from './EventDetailView.module.css';

export interface PosterSubject {
  readonly title: string;
  readonly image: string;
  readonly titleFont?: string | undefined;
}

/** Largest size that keeps the longest word on one line and the whole name inside the poster.
    `space` is the room there is: smaller for a wide, short spot. */
export function posterTitleSize(title: string, space = 9_000): number {
  const words = title.trim().split(/\s+/);
  const longest = Math.max(1, ...words.map((word) => word.length));
  return Math.round(
    Math.max(8, Math.min(30, 138 / longest, Math.sqrt(space / Math.max(1, title.length)))),
  );
}

export function EventPosterArt({
  subject,
  hero = false,
  onMissing,
}: {
  readonly subject: PosterSubject;
  readonly hero?: boolean;
  readonly onMissing?: () => void;
}) {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const { image, title, titleFont } = subject;

  if (!image || image === FALLBACK_IMAGE || failedSource === image) {
    return (
      <div aria-hidden="true" className={styles['blank']}>
        <span
          data-title-font={titleFont ?? 'condensed'}
          className={styles['blankTitle']}
          style={{ fontSize: `${String(posterTitleSize(title))}cqw` }}
        >
          {title}
        </span>
      </div>
    );
  }
  return (
    <Image
      src={image}
      alt={hero ? `${title} event poster` : ''}
      fill
      unoptimized
      preload={hero}
      sizes={hero ? '(max-width: 719px) 100vw, 440px' : '184px'}
      className={styles['art']}
      onError={() => {
        setFailedSource(image);
        onMissing?.();
      }}
    />
  );
}
