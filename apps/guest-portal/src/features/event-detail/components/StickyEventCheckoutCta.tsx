'use client';

import { forwardRef } from 'react';

import styles from './EventDetailView.module.css';

/** The one main button: under the poster on a computer, fixed to the bottom on a phone. */
export const StickyEventCheckoutCta = forwardRef<
  HTMLButtonElement,
  {
    label: string;
    detail?: string;
    calm?: boolean;
    onClick?: () => void;
  }
>(function StickyEventCheckoutCta({ label, detail, calm = false, onClick }, ref) {
  return (
    <button
      type="button"
      ref={ref}
      onClick={onClick}
      className={`${styles['cta'] ?? ''} ${calm ? (styles['ctaCalm'] ?? '') : ''}`}
    >
      <span className={styles['ctaLabel']}>{label}</span>{' '}
      {detail ? <span className={styles['ctaDetail']}>{detail}</span> : null}
    </button>
  );
});
