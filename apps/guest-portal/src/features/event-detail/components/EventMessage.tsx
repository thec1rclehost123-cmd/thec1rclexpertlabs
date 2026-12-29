import styles from './EventDetailView.module.css';

import type { ReactNode } from 'react';

/** Full-page message: the night can't be shown, isn't here, or needs a code. */
export function EventMessage({
  title,
  text,
  children,
}: {
  readonly title: string;
  readonly text: string;
  readonly children: ReactNode;
}) {
  return (
    <div className={styles['message']}>
      <div aria-hidden="true" className={styles['messageArt']}>
        <span />
        <span />
        <span />
        <span />
        <span />
      </div>
      <div className={styles['messageBody']}>
        <h1>{title}</h1>
        <p>{text}</p>
        {children}
      </div>
    </div>
  );
}

export function EventMessageActions({ children }: { readonly children: ReactNode }) {
  return <div className={styles['messageActions']}>{children}</div>;
}

export const messageActionClass = styles['messageMain'] ?? '';
export const messageQuietActionClass = styles['messageQuiet'] ?? '';
