import styles from './MessageScreen.module.css';

import type { ReactNode } from 'react';

/** One message on a full page, over the poster outlines. */
export function MessageScreen({
  title,
  text,
  note,
  children,
}: {
  readonly title: string;
  readonly text: string;
  readonly note?: string | undefined;
  readonly children?: ReactNode;
}) {
  return (
    <div className={styles['screen']}>
      <div aria-hidden="true" className={styles['outlines']}>
        <span />
        <span />
        <span />
        <span />
        <span />
      </div>
      <div className={styles['words']}>
        <div role="status">
          <h1 className={styles['title']}>{title}</h1>
          <p className={styles['text']}>{text}</p>
        </div>
        {children ? <div className={styles['actions']}>{children}</div> : null}
        {note ? <p className={styles['note']}>{note}</p> : null}
      </div>
    </div>
  );
}

export const mainActionClass = styles['main'] ?? '';
export const quietActionClass = styles['quiet'] ?? '';
