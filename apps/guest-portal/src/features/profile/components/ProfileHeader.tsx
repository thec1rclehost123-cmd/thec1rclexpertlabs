import Link from 'next/link';

import account from './Account.module.css';
import { GuestAvatar } from './GuestAvatar';
import styles from './Profile.module.css';

import type { ProfileIdentity } from '../types/profile.types';

const LONG_NAME = 16;

export function profileNameClass(name: string): string {
  const isLong = name.length > LONG_NAME;
  return `${styles['name'] ?? ''} ${isLong ? (styles['nameLong'] ?? '') : ''}`;
}

export function ProfileHeader({
  identity,
  nightsOut,
}: {
  identity: ProfileIdentity;
  /** The owner's own scanned nights. Nothing is shown when there are none or they can't be read. */
  nightsOut: number;
}) {
  return (
    <section aria-label="You" className={styles['you']}>
      <GuestAvatar
        name={identity.displayName}
        url={identity.avatarUrl}
        size="big"
        label="Your photo"
      />
      <h1 className={profileNameClass(identity.displayName)}>{identity.displayName}</h1>
      {identity.city ? <p className={styles['city']}>{identity.city}</p> : null}
      {nightsOut > 0 ? (
        <p className={styles['stat']}>
          <b>{nightsOut}</b> <span>{nightsOut === 1 ? 'Night out' : 'Nights out'}</span>
        </p>
      ) : null}
      <div className={styles['buttons']}>
        <Link href="/profile?view=settings&section=personal" className={account['white']}>
          Edit profile
        </Link>
        <Link href="/profile?view=settings&section=account" className={account['soft']}>
          Settings
        </Link>
      </div>
    </section>
  );
}
