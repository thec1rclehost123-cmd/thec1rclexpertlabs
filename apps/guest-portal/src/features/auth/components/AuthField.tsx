'use client';

import styles from './auth.module.css';

import type { ComponentProps } from 'react';

/** One rounded field with its label inside. */
export function AuthField({
  id,
  label,
  value,
  bad = false,
  first = false,
  onToggleVisible,
  ...input
}: Omit<ComponentProps<'input'>, 'className' | 'id' | 'value'> & {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly bad?: boolean;
  /** Sits a little lower on phones, under the title. */
  readonly first?: boolean;
  /** Passwords only: adds the Show and Hide button. */
  readonly onToggleVisible?: () => void;
}) {
  const visible = input.type !== 'password';
  return (
    <div
      className={styles['field']}
      data-bad={bad}
      data-empty={value === ''}
      data-eye={onToggleVisible !== undefined}
      data-first={first}
    >
      <input {...input} id={id} value={value} aria-invalid={bad} className={styles['input']} />
      <label htmlFor={id} className={styles['label']}>
        {label}
      </label>
      {onToggleVisible && (
        <button
          type="button"
          aria-label={visible ? 'Hide password' : 'Show password'}
          onClick={onToggleVisible}
          className={styles['eye']}
        >
          {visible ? 'Hide' : 'Show'}
        </button>
      )}
    </div>
  );
}
