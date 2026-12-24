'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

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
    <AuthShell eyebrow="Member access" title="Enter your code">
      <p className="mb-5 text-sm text-white/70">
        If <span className="font-semibold wrap-anywhere text-white">{email}</span> has an account, a
        6-digit code is on its way. It works for 10 minutes.
      </p>
      <CodeStep
        label="Sign-in code"
        emptyMessage="Enter the 6-digit code from your email."
        submitLabel="Sign in"
        pendingLabel="Signing in…"
        onSubmit={signIn}
        onResend={() => sendSignInCode(email)}
        describeError={(error, action) =>
          describeEmailCodeError(error, action === 'send' ? 'send' : 'sign-in')
        }
      >
        <button type="button" onClick={onChangeEmail} className="underline hover:text-white">
          Use a different email
        </button>
        <p>
          No code? Check your spam folder, or{' '}
          <Link
            href={`/signup?next=${encodeURIComponent(nextPath)}`}
            className="underline hover:text-white"
          >
            create an account
          </Link>{' '}
          if you are new.
        </p>
      </CodeStep>
    </AuthShell>
  );
}
