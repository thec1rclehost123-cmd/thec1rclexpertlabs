import styles from './Explore.module.css';

import type { ReactNode } from 'react';

const GHOSTS = [1, 2, 3, 4, 5];

/** Faint empty cards with one message: nothing to show, or it couldn't load. */
export function ExploreMessage({
  title,
  text,
  role = 'status',
  compact = false,
  children,
}: {
  readonly title: string;
  readonly text: string;
  readonly role?: 'status' | 'alert';
  /** Without the empty cards, where the page above already takes up a phone's screen. */
  readonly compact?: boolean;
  readonly children: ReactNode;
}) {
  return (
    <div data-compact={compact} className={styles['message']}>
      {compact ? null : (
        <div aria-hidden="true" className={styles['ghosts']}>
          {GHOSTS.map((ghost) => (
            <div key={ghost} />
          ))}
        </div>
      )}
      <div className={styles['messageWords']}>
        <div role={role}>
          <h2>{title}</h2>
          <p>{text}</p>
        </div>
        {children}
      </div>
    </div>
  );
}

export const messageButtonClass = styles['messageButton'] ?? '';
