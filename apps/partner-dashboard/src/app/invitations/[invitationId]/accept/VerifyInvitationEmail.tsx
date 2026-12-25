'use client';

import { useEffect, useState } from 'react';

import { refresh } from '@c1rcle/auth';

import { Button } from '@/components/partner-v3/Button';
import styles from '@/components/partner-v3/partners/partners.module.css';
import { authErrorMessage } from '@/lib/auth/auth-error-message';
import { sendOtp, verifyOtp } from '@/lib/onboarding/otp';

/** The gateway quietly ignores a second request inside a minute. */
const RESEND_SECONDS = 60;

/**
 * Confirms the signed-in address with an emailed code. Refreshing the session
 * afterwards is what lets the invitation page carry on and accept by itself.
 */
export function VerifyInvitationEmail({ email }: { readonly email: string }) {
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [wait, setWait] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (wait === 0) return;
    const timer = setTimeout(() => {
      setWait(wait - 1);
    }, 1000);
    return () => {
      clearTimeout(timer);
    };
  }, [wait]);

  const run = async (action: () => Promise<void>, fallback: string) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (caught) {
      setError(authErrorMessage(caught, fallback));
    } finally {
      setBusy(false);
    }
  };

  const send = () =>
    run(async () => {
      await sendOtp(email);
      setSent(true);
      setWait(RESEND_SECONDS);
    }, 'Could not send the code. Please try again.');

  const verify = () =>
    run(async () => {
      await verifyOtp(email, code);
      if (!(await refresh())) throw new Error('Your session has expired. Please sign in again.');
    }, 'Invalid or expired code.');

  return (
    <div className={styles['staffSection']}>
      <header className={styles['partnersHeader']}>
        <div>
          <span className={styles['sectionKicker']}>Team invitation</span>
          <h1>Verify your email</h1>
          <p>We need to confirm {email} before you can join the team.</p>
        </div>
      </header>
      <form
        className={styles['staffDialog']}
        onSubmit={(event) => {
          event.preventDefault();
          void (sent ? verify() : send());
        }}
      >
        {sent ? (
          <label className={styles['fieldLabel']} htmlFor="invitation-code">
            6-digit code
            <input
              id="invitation-code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(event) => {
                setCode(event.target.value.replace(/\D/gu, ''));
                setError('');
              }}
            />
          </label>
        ) : null}
        {error ? (
          <p className={styles['dialogNotice']} role="alert">
            {error}
          </p>
        ) : null}
        <Button type="submit" variant="primary" disabled={busy || (sent && code.length !== 6)}>
          {sent ? 'Verify and join' : 'Send code'}
        </Button>
        {sent ? (
          <Button type="button" disabled={busy || wait > 0} onClick={() => void send()}>
            {wait > 0 ? `Resend in ${String(wait)}s` : 'Resend code'}
          </Button>
        ) : null}
      </form>
    </div>
  );
}
