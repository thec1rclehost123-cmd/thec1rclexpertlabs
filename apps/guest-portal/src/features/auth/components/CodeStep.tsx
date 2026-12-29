'use client';

import { useEffect, useRef, useState, type ReactNode, type SyntheticEvent } from 'react';

import styles from './auth.module.css';
import { AuthField } from './AuthField';

const RESEND_WAIT_SECONDS = 30;

/** Entry of a 6-digit one-time code that has just been sent, with a paced resend. */
export function CodeStep({
  submitLabel,
  pendingLabel,
  resendWait = RESEND_WAIT_SECONDS,
  firstWait = resendWait,
  onSubmit,
  onResend,
  describeError,
  children,
}: {
  readonly submitLabel: string;
  readonly pendingLabel: string;
  readonly resendWait?: number;
  /** Seconds left when this opens, if the last code was sent a while ago. */
  readonly firstWait?: number;
  /** Leaves this step on success, so the form stays busy once this resolves. */
  readonly onSubmit: (code: string) => Promise<void>;
  readonly onResend: () => Promise<void>;
  readonly describeError: (error: unknown, action: 'submit' | 'send') => string;
  readonly children?: ReactNode;
}) {
  const codeInput = useRef<HTMLInputElement>(null);
  const [code, setCode] = useState('');
  const [pending, setPending] = useState<'submit' | 'send' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resent, setResent] = useState(false);
  const [wait, setWait] = useState(firstWait);

  useEffect(() => {
    codeInput.current?.focus();
  }, []);

  useEffect(() => {
    if (wait === 0) return;
    const timer = setTimeout(() => {
      setWait(wait - 1);
    }, 1000);
    return () => {
      clearTimeout(timer);
    };
  }, [wait]);

  async function submit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setResent(false);
    if (code.length !== 6) {
      setError('Enter all 6 digits.');
      codeInput.current?.focus();
      return;
    }
    setError(null);
    setPending('submit');
    try {
      await onSubmit(code);
    } catch (caught) {
      setError(describeError(caught, 'submit'));
      setPending(null);
    }
  }

  async function resend() {
    if (pending || wait > 0) return;
    setError(null);
    setResent(false);
    setPending('send');
    try {
      await onResend();
      setCode('');
      setResent(true);
      setWait(resendWait);
      codeInput.current?.focus();
    } catch (caught) {
      setError(describeError(caught, 'send'));
    } finally {
      setPending(null);
    }
  }

  return (
    <>
      <form
        noValidate
        onSubmit={(event) => {
          void submit(event);
        }}
      >
        <AuthField
          ref={codeInput}
          id="one-time-code"
          label="Code"
          first
          inputMode="numeric"
          autoComplete="one-time-code"
          enterKeyHint="go"
          required
          bad={error !== null}
          aria-describedby={error ? 'one-time-code-error' : undefined}
          value={code}
          onChange={(event) => {
            // Pasted codes can carry spaces or dashes.
            setCode(event.target.value.replace(/\D/g, '').slice(0, 6));
            setError(null);
          }}
        />
        {error !== null && (
          <p id="one-time-code-error" role="alert" className={styles['error']}>
            {error}
          </p>
        )}
        {resent && (
          <p role="status" className={styles['hint']}>
            New code sent. Only the latest one works.
          </p>
        )}
        <button type="submit" className={styles['go']} aria-disabled={pending !== null}>
          {pending === 'submit' ? pendingLabel : submitLabel}
        </button>
      </form>
      <div className={styles['links']}>
        <button
          type="button"
          disabled={pending !== null || wait > 0}
          onClick={() => {
            void resend();
          }}
          className={styles['link']}
        >
          {pending === 'send'
            ? 'Sending…'
            : wait > 0
              ? `Send a new code in ${String(wait)}s`
              : 'Send a new code'}
        </button>
        {children}
      </div>
    </>
  );
}
