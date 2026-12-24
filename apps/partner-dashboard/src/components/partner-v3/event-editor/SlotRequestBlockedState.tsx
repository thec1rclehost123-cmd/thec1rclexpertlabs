import Link from 'next/link';

import styles from './slot-request-blocked-state.module.css';

export type SlotRequestBlockedTone = 'danger' | 'pending' | 'neutral';

export interface SlotRequestBlockedAction {
  readonly label: string;
  readonly href: string;
}

/**
 * Full-panel state shown by the Host event editor when the slot request it was
 * opened from cannot be turned into an event (not approved, missing, or its
 * Venue is no longer partnered). Always offers a way back to slot requests.
 */
export function SlotRequestBlockedState({
  title,
  description,
  tone = 'danger',
  primaryAction = { label: 'Back to slot requests', href: '/partner/host/slot-requests' },
  secondaryAction,
}: {
  readonly title: string;
  readonly description: string;
  readonly tone?: SlotRequestBlockedTone;
  readonly primaryAction?: SlotRequestBlockedAction;
  readonly secondaryAction?: SlotRequestBlockedAction;
}) {
  return (
    <div className={styles['root']}>
      <section className={styles['card']} data-tone={tone} role="alert">
        <span className={styles['mark']} aria-hidden="true">
          {tone === 'pending' ? '…' : '!'}
        </span>
        <p className={styles['eyebrow']}>Slot request</p>
        <h2 className={styles['title']}>{title}</h2>
        <p className={styles['description']}>{description}</p>
        <div className={styles['actions']}>
          <Link className={styles['primary']} href={primaryAction.href}>
            {primaryAction.label}
          </Link>
          {secondaryAction ? (
            <Link className={styles['secondary']} href={secondaryAction.href}>
              {secondaryAction.label}
            </Link>
          ) : null}
        </div>
      </section>
    </div>
  );
}
