'use client';

import { SIDE_BY_SIDE, useWide } from '../use-wide';

import styles from './Tickets.module.css';
import { Ghosts, WalletFrame, WalletTitle } from './WalletFrame';

import type { ReactNode } from 'react';

/**
 * Nothing to list: empty, logged out or not loaded. The words sit over the ticket outlines on a
 * phone and beside them on a computer.
 */
export function WalletMessage({
  title,
  text,
  role = 'status',
  above,
  children,
}: {
  readonly title: string;
  readonly text: string;
  readonly role?: 'status' | 'alert' | undefined;
  readonly above?: ReactNode;
  readonly children: ReactNode;
}) {
  const wide = useWide(SIDE_BY_SIDE);
  const words = (
    <div className={styles['none']}>
      <div role={role}>
        <h2 className={styles['noneTitle']}>{title}</h2>
        <p className={styles['noneText']}>{text}</p>
      </div>
      <div className={styles['noneActions']}>{children}</div>
    </div>
  );
  return (
    <WalletFrame
      list={
        <section className={styles['left']} aria-label="Your tickets">
          <WalletTitle />
          {above}
          <div className={styles['noneBox']}>
            <Ghosts />
            {wide ? null : words}
          </div>
        </section>
      }
      pane={
        wide ? (
          <section className={styles['right']} aria-label="Tickets">
            <div className={styles['inside']}>{words}</div>
          </section>
        ) : null
      }
    />
  );
}
