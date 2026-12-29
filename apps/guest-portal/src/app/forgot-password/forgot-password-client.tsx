'use client';

import Link from 'next/link';
import { useState, type SyntheticEvent } from 'react';
import { ZodError } from 'zod';

import { isApiClientError } from '@c1rcle/api-client';
import { requestPasswordReset } from '@c1rcle/auth';

import styles from '@/features/auth/components/auth.module.css';
import { AuthField } from '@/features/auth/components/AuthField';
import { AuthShell } from '@/features/auth/components/AuthShell';

export function ForgotPasswordClient() {
  const [email, setEmail] = useState('');
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [sentAgain, setSentAgain] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendLink = async () => {
    if (pending) return;
    setError(null);
    setPending(true);
    try {
      await requestPasswordReset(email.trim());
      setSentAgain(sent);
      setSent(true);
    } catch (caught) {
      if (isApiClientError(caught) && caught.status === 429) {
        setError('Too many requests. Please wait a minute before trying again.');
      } else if (isApiClientError(caught) && caught.status === 400) {
        setError('Enter a valid email, like name@example.com.');
      } else if (caught instanceof ZodError) {
        setError('Enter a valid email, like name@example.com.');
      } else {
        setError('We could not send the email right now. Please try again shortly.');
      }
    } finally {
      setPending(false);
    }
  };

  const problem = error !== null && (
    <p id="forgot-error" role="alert" className={styles['error']}>
      {error}
    </p>
  );

  if (sent) {
    return (
      <AuthShell
        title="Check your email"
        focusTitle
        text={
          <span role="status">
            {sentAgain && 'We sent it again. '}
            If {email.trim()} has an account, a reset link is on its way. Look in spam if you can’t
            see it.
          </span>
        }
      >
        {problem}
        <Link href="/login" className={styles['go']}>
          Back to log in
        </Link>
        <div className={styles['links']}>
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              void sendLink();
            }}
            className={styles['link']}
          >
            {pending ? 'Sending…' : 'Send it again'}
          </button>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Reset password" text="We’ll email you a link to choose a new one.">
      <form
        noValidate
        onSubmit={(event: SyntheticEvent<HTMLFormElement>) => {
          event.preventDefault();
          void sendLink();
        }}
      >
        <AuthField
          id="forgot-email"
          label="Email"
          first
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          enterKeyHint="go"
          placeholder="name@example.com"
          required
          readOnly={pending}
          bad={error !== null}
          aria-describedby={error === null ? undefined : 'forgot-error'}
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setError(null);
          }}
        />
        {problem}
        <button type="submit" className={styles['go']} aria-disabled={pending}>
          {pending ? 'Sending…' : 'Send link'}
        </button>
      </form>
      <div className={styles['links']}>
        <Link href="/login" className={styles['link']}>
          Back to log in
        </Link>
      </div>
    </AuthShell>
  );
}
