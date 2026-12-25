'use client';

import { useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';

import styles from './event-edit-dialog.module.css';

const subscribeToHydration = (_onStoreChange: () => void) => () => undefined;
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

/**
 * Modal-shaped loading state for the edit route, so opening "Edit" shows the
 * dialog loading over the event workspace instead of the full page skeleton.
 */
export function EventEditDialogSkeleton() {
  // Portal into <body> (client only) so workspace blur layers can't become
  // the overlay's containing block — same as ConnectedEventEditScreen.
  const mounted = useSyncExternalStore(subscribeToHydration, getClientSnapshot, getServerSnapshot);
  if (!mounted) return null;

  return createPortal(
    <div className={styles['root']} role="presentation">
      <div className={styles['scrim']} aria-hidden="true" />
      <section
        className={styles['panel']}
        role="dialog"
        aria-modal="true"
        aria-busy="true"
        aria-labelledby="event-edit-loading-title"
      >
        <header className={styles['header']}>
          <div className={styles['headerText']}>
            <span className={styles['kicker']}>Edit event</span>
            <h1 id="event-edit-loading-title" className={styles['title']}>
              Edit event details
            </h1>
            <p className={styles['subtitle']}>Loading event…</p>
          </div>
        </header>
        <div className={styles['body']}>
          <section className={styles['section']}>
            {[styles['skeletonField'], styles['skeletonTextarea'], styles['skeletonTextarea']].map(
              (variant, index) => (
                <div key={index} className={styles['field']}>
                  <span
                    className={`${styles['skeletonBlock'] ?? ''} ${styles['skeletonLabel'] ?? ''}`}
                  />
                  <span className={`${styles['skeletonBlock'] ?? ''} ${variant ?? ''}`} />
                </div>
              ),
            )}
          </section>
        </div>
      </section>
    </div>,
    document.body,
  );
}
