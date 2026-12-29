'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

import styles from '@/features/auth/components/auth.module.css';
import { AuthShell } from '@/features/auth/components/AuthShell';
import { CodeStep } from '@/features/auth/components/CodeStep';
import { guestContinuePath, guestDestination } from '@/lib/auth/continue-path';
import {
  describeEmailCodeError,
  sendSignInCode,
  signInWithEmailCode,
} from '@/lib/auth/email-code-sign-in';
import { captureGuestReturnFragment } from '@/lib/auth/return-fragment';

/** Second step of email sign-in: enter the code that was just emailed. */
export function LoginPageClient({
  email,
  onChangeEmail,
}: {
  readonly email: string;
  readonly onChangeEmail: () => void;
}) {
  const searchParams = useSearchParams();
  const nextPath = guestDestination(searchParams.get('next'));

  async function signIn(code: string) {
    await signInWithEmailCode(email, code);
    captureGuestReturnFragment(nextPath);
    // Read the new session in a fresh document while preserving the trusted
    // onboarding continuation and any ticket return fragment.
    globalThis.location.assign(guestContinuePath(nextPath));
  }

  return (
    <AuthShell
      title="Check your email"
      text={
        <>
          If {email} has an account, a <span className={styles['together']}>6-digit code</span> is
          on its way. It works for 10 minutes.
        </>
      }
    >
      <CodeStep
        submitLabel="Confirm"
        pendingLabel="Logging in…"
        onSubmit={signIn}
        onResend={() => sendSignInCode(email)}
        describeError={(error, action) =>
          describeEmailCodeError(error, action === 'send' ? 'send' : 'sign-in')
        }
      >
        <button type="button" onClick={onChangeEmail} className={styles['link']}>
          Use another email
        </button>
      </CodeStep>
      <p className={styles['legal']}>
        No code? Look in spam, or{' '}
        <Link href={`/signup?next=${encodeURIComponent(nextPath)}`}>create an account</Link> if
        you’re new.
      </p>
    </AuthShell>
  );
}
