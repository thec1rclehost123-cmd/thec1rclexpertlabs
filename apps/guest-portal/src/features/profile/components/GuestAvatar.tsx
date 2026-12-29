'use client';

import Image from 'next/image';
import { useState } from 'react';

import styles from './Account.module.css';

const sizes = { big: '216px', middle: '104px', small: '56px' } as const;

/** The guest's photo, or the first letter of their name when there is none or it won't load. */
export function GuestAvatar({
  name,
  url,
  size,
  label = '',
}: {
  readonly name: string;
  readonly url: string | null | undefined;
  readonly size: keyof typeof sizes;
  /** Leave out when the name is written next to the photo. */
  readonly label?: string;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  const shown = url && failed !== url ? url : null;
  return (
    <div className={`${styles['avatar'] ?? ''} ${styles[size] ?? ''}`}>
      {shown ? (
        <Image
          src={shown}
          alt={label}
          fill
          unoptimized
          sizes={sizes[size]}
          onError={() => {
            setFailed(shown);
          }}
        />
      ) : (
        <span aria-hidden="true">{Array.from(name.trim())[0] ?? 'C'}</span>
      )}
    </div>
  );
}
