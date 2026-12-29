'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { isApiClientError } from '@c1rcle/api-client';
import { fetchSession } from '@c1rcle/auth';

import styles from '@/features/auth/components/auth.module.css';
import { AuthShell } from '@/features/auth/components/AuthShell';
import { CodeStep } from '@/features/auth/components/CodeStep';
import { guestContinuePath, guestDestination } from '@/lib/auth/continue-path';
import { canSkipEmail, skipEmailVerification } from '@/lib/auth/email-skip';
import { sendEmailVerification, verifyEmail } from '@/lib/auth/email-verification';
import { captureGuestReturnFragment } from '@/lib/auth/return-fragment';
import { safeNextPath } from '@/lib/auth/safe-next-path';

function describeError(error: unknown, action: 'submit' | 'send'): string {
  if (isApiClientError(error) && error.status === 429)
    return 'Too many attempts. Please wait a minute and try again.';
  return action === 'send'
    ? 'We could not send a code. Please wait a moment and try again.'
    : 'We could not verify your email. Check the code or try again shortly.';
}

/** For signed-in accounts whose email was never verified, such as older password sign-ups. */
export function VerifyEmailClient({
  email,
  userId,
}: {
  readonly email: string;
  readonly userId: string;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      await sendEmailVerification(email);
      setSent(true);
    } catch (caught) {
      setError(describeError(caught, 'send'));
    } finally {
      setPending(false);
    }
  }

  async function verify(code: string) {
    await verifyEmail(email, code);
    await fetchSession();
    captureGuestReturnFragment(safeNextPath(params.get('next'), '/explore'));
    router.replace(guestContinuePath(params.get('next')));
    router.refresh();
  }

  function skip() {
    skipEmailVerification(userId);
    captureGuestReturnFragment(safeNextPath(params.get('next'), '/explore'));
    router.replace(guestContinuePath(params.get('next')));
  }

  const otherWays = (
    <>
      {canSkipEmail(guestDestination(params.get('next'))) && (
        <button type="button" disabled={pending} onClick={skip} className={styles['link']}>
          Skip for now
        </button>
      )}
      <Link
        href={`/login?next=${encodeURIComponent(safeNextPath(params.get('next')))}`}
        className={styles['link']}
      >
        Use another account
      </Link>
    </>
  );

  if (sent) {
    return (
      <AuthShell title="Check your email" text={`We sent a 6-digit code to ${email}.`}>
        <CodeStep
          submitLabel="Verify email"
          pendingLabel="Checking…"
          onSubmit={verify}
          onResend={() => sendEmailVerification(email)}
          describeError={describeError}
        >
          {otherWays}
        </CodeStep>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Verify your email"
      text={`Your tickets and receipts go to ${email}. We’ll send it a 6-digit code.`}
    >
      {error && (
        <p role="alert" className={styles['error']}>
          {error}
        </p>
      )}
      <button
        type="button"
        aria-disabled={pending}
        onClick={() => {
          void send();
        }}
        className={styles['go']}
      >
        {pending ? 'Sending…' : 'Send code'}
      </button>
      <div className={styles['links']}>{otherWays}</div>
    </AuthShell>
  );
}
