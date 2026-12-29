'use client';

import Link from 'next/link';
import { useEffect, useRef, type ReactNode } from 'react';

import styles from './auth.module.css';

/** The orange picture side and the title that every log-in and setup page shares. */
export function AuthShell({
  title,
  text,
  step,
  steps = 4,
  focusTitle = false,
  children,
}: {
  readonly title: string;
  readonly text?: ReactNode;
  readonly step?: number;
  readonly steps?: number;
  /** Moves focus here when a screen with no field replaces the one before it. */
  readonly focusTitle?: boolean;
  readonly children?: ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (focusTitle) heading.current?.focus();
  }, [focusTitle, title]);

  return (
    <div className={styles['page']}>
      <div className={styles['hero']} aria-hidden="true">
        <div className={styles['word']}>
          Get in
          <br />
          the
          <br />
          C1rcle
        </div>
        <div className={styles['tag']}>
          <i />
          <span>DISCOVER LIFE OFFLINE</span>
          <i />
        </div>
      </div>
      <section className={styles['side']}>
        <div className={styles['box']}>
          {step !== undefined && (
            <div
              role="img"
              aria-label={`Step ${String(step)} of ${String(steps)}`}
              className={styles['steps']}
            >
              {Array.from({ length: steps }, (_, index) => (
                <span key={index} data-done={index < step} />
              ))}
            </div>
          )}
          <h1 ref={heading} tabIndex={-1} className={styles['title']}>
            {title}
          </h1>
          {text && <p className={styles['text']}>{text}</p>}
          {children}
        </div>
      </section>
    </div>
  );
}

export function AuthLegal() {
  return (
    <p className={styles['legal']}>
      By continuing you agree to our <br />
      <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy policy</Link>.
    </p>
  );
}
