'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';

import { useDialogFocus } from '../use-dialog-focus';

import styles from './EventDetailView.module.css';
import { EventIcon } from './EventIcon';

/** Slides up from the bottom on a phone and sits in the middle on a computer. */
export function EventSheet({
  title,
  onClose,
  children,
}: {
  readonly title: string;
  readonly onClose: () => void;
  readonly children: ReactNode;
}) {
  const headingId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const opener = document.activeElement;
    return () => {
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, []);
  // After the effect above, which has to note what was focused before the sheet takes over.
  useDialogFocus(true, dialogRef, onClose);

  return (
    <div className={styles['overlay']}>
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close sheet"
        className={styles['veil']}
        onClick={onClose}
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        tabIndex={-1}
        className={styles['sheet']}
      >
        <div className={styles['sheetHead']}>
          <h2 id={headingId} className={styles['heading']}>
            {title}
          </h2>
          <button
            type="button"
            aria-label="Close"
            className={`${styles['round'] ?? ''} ${styles['roundLight'] ?? ''}`}
            onClick={onClose}
          >
            <EventIcon name="close" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
