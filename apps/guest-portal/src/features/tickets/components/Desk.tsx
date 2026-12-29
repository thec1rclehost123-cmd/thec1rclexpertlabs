'use client';

import { useEffect, useRef, type ReactNode } from 'react';

import { Icon } from '@/components/ui/Icon';

import styles from './Tickets.module.css';

/** A job inside the open order, such as sending a pass. Back returns to the order. */
export function Desk({
  title,
  onBack,
  busy = false,
  children,
}: {
  readonly title: string;
  readonly onBack: () => void;
  readonly busy?: boolean;
  readonly children: ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
  }, []);
  return (
    <div className={styles['desk']}>
      <div className={styles['deskTop']}>
        <button
          type="button"
          aria-label="Back to your order"
          className={styles['back']}
          disabled={busy}
          onClick={onBack}
        >
          <Icon name="back" />
        </button>
        <h2 ref={heading} tabIndex={-1} className={styles['deskTitle']}>
          {title}
        </h2>
      </div>
      <div className={styles['deskBody']}>{children}</div>
    </div>
  );
}

/** Where a request has got to. Only steps the server has confirmed are ticked. */
export function Steps({
  steps,
  done,
}: {
  readonly steps: readonly { readonly name: string; readonly note: string }[];
  readonly done: number;
}) {
  return (
    <ol className={styles['steps']}>
      {steps.map((step, index) => (
        <li
          key={step.name}
          data-state={index < done ? 'done' : index === done ? 'now' : 'next'}
          aria-current={index === done ? 'step' : undefined}
        >
          <span aria-hidden="true" className={styles['stepDot']}>
            {index < done ? <Icon name="tick" /> : null}
          </span>
          <span className={styles['stepName']}>{step.name}</span>
          <span className={styles['stepNote']}>{step.note}</span>
        </li>
      ))}
    </ol>
  );
}
