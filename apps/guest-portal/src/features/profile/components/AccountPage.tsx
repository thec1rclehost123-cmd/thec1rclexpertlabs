import Link from 'next/link';

import { Icon } from '@/components/ui/Icon';
import ui from '@/components/ui/ui.module.css';

import styles from './Account.module.css';

import type { ReactNode } from 'react';

/** The frame every account page sits in. */
export function AccountPage({
  children,
  glow = true,
}: {
  readonly children: ReactNode;
  readonly glow?: boolean;
}) {
  return (
    <div className={ui['page']}>
      {glow ? <div aria-hidden="true" className={styles['glow']} /> : null}
      <div className={styles['body']}>{children}</div>
    </div>
  );
}

export function BackLink({
  href = '/profile',
  children = 'Profile',
}: {
  readonly href?: string;
  readonly children?: ReactNode;
}) {
  return (
    <Link href={href} className={styles['back']}>
      <Icon name="back" />
      <span>{children}</span>
    </Link>
  );
}

/** A section heading whose last word is orange. */
export function SectionHeading({
  id,
  first,
  second,
}: {
  readonly id?: string;
  readonly first: string;
  readonly second: string;
}) {
  return (
    <h2 id={id} className={styles['heading']}>
      <span>
        {first} <em>{second}</em>
      </span>
    </h2>
  );
}

/** Outlines of posters with a short message over them. */
export function EmptyPosters({
  title,
  text,
  children,
}: {
  readonly title: string;
  readonly text: string;
  readonly children?: ReactNode;
}) {
  return (
    <div className={styles['empty']}>
      <div aria-hidden="true" className={styles['outlines']}>
        <span />
        <span />
        <span />
        <span />
      </div>
      <div role="status" className={styles['emptyWords']}>
        <p className={styles['emptyTitle']}>{title}</p>
        <p className={styles['emptyText']}>{text}</p>
        {children}
      </div>
    </div>
  );
}
