'use client';

import { useEffect, useRef, useState, type ReactNode, type SyntheticEvent } from 'react';

import { authButtonClass, authErrorClass, authInputClass } from './AuthShell';

const RESEND_WAIT_SECONDS = 30;

/** Entry of a 6-digit one-time code that has just been sent, with a paced resend. */
export function CodeStep({
  label,
  emptyMessage,
  submitLabel,
  pendingLabel,
  onSubmit,
  onResend,
  describeError,
  children,
}: {
  readonly label: string;
  readonly emptyMessage: string;
  readonly submitLabel: string;
  readonly pendingLabel: string;
  /** Leaves the page on success, so the form stays busy once this resolves. */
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
  const [wait, setWait] = useState(RESEND_WAIT_SECONDS);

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
      setError(emptyMessage);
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
      setWait(RESEND_WAIT_SECONDS);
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
        className="space-y-5"
      >
        <label className="block text-sm text-white/70">
          {label}
          <input
            ref={codeInput}
            inputMode="numeric"
            autoComplete="one-time-code"
            required
            aria-invalid={error !== null}
            aria-describedby={error ? 'one-time-code-error' : undefined}
            value={code}
            onChange={(event) => {
              // Pasted codes can carry spaces or dashes.
              setCode(event.target.value.replace(/\D/g, '').slice(0, 6));
              setError(null);
            }}
            className={`${authInputClass} mt-2 tracking-[0.4em]`}
          />
        </label>
        {error !== null && (
          <p id="one-time-code-error" role="alert" className={authErrorClass}>
            {error}
          </p>
        )}
        {resent && (
          <p role="status" className="text-sm text-white/70">
            New code sent. Only the latest one works.
          </p>
        )}
        <button type="submit" className={authButtonClass} disabled={pending !== null}>
          {pending === 'submit' ? pendingLabel : submitLabel}
        </button>
      </form>
      <div className="mt-6 flex flex-col items-start gap-3 text-sm text-white/55">
        <button
          type="button"
          disabled={pending !== null || wait > 0}
          onClick={() => {
            void resend();
          }}
          className="underline hover:text-white disabled:no-underline disabled:hover:text-white/55"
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
