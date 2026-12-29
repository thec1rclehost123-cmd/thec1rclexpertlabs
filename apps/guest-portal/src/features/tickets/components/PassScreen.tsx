'use client';

import { useEffect, useRef, type ReactNode } from 'react';

import { EventPosterArt } from '@/features/event-detail/components/EventPosterArt';

import styles from './PassScreen.module.css';

/** One big ticket beside one question. Used for a pass sent by a friend, and for using cover. */
export function PassScreen({
  lettering,
  stub,
  stubNote,
  title,
  text,
  look = 'lit',
  announce = 'status',
  focusTitle = false,
  children,
}: {
  /** Written across the ticket where a poster would be. */
  readonly lettering: string;
  readonly stub: string;
  readonly stubNote: string;
  readonly title: string;
  readonly text: ReactNode;
  /** Grey once a pass can't be used, blank while it loads. */
  readonly look?: 'lit' | 'grey' | 'loading';
  readonly announce?: 'status' | 'alert';
  /** Moves the focus to the title when the button that was pressed has gone. */
  readonly focusTitle?: boolean;
  readonly children?: ReactNode;
}) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (focusTitle) titleRef.current?.focus();
  }, [focusTitle]);
  return (
    <div data-look={look} className={styles['page']}>
      <section aria-labelledby="pass-heading" className={styles['body']}>
        <div aria-hidden="true" className={styles['lift']}>
          <div className={styles['ticket']}>
            <div className={styles['art']}>
              {look === 'loading' ? null : (
                <EventPosterArt subject={{ title: lettering, image: '' }} />
              )}
            </div>
            <div className={styles['stub']}>
              <span className={styles['stubTitle']}>{stub}</span>
              <span className={styles['stubNote']}>{stubNote}</span>
            </div>
          </div>
        </div>
        <div className={styles['words']}>
          <div role={announce}>
            <h1 id="pass-heading" ref={titleRef} tabIndex={-1}>
              {title}
            </h1>
            <div className={styles['text']}>{text}</div>
          </div>
          {children}
        </div>
      </section>
    </div>
  );
}
