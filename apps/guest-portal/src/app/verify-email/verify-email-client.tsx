'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, type SyntheticEvent } from 'react';

import { fetchSession } from '@c1rcle/auth';

import {
  AuthShell,
  authButtonClass,
  authErrorClass,
  authInputClass,
} from '@/features/auth/components/AuthShell';
import { guestContinuePath, guestDestination } from '@/lib/auth/continue-path';
import { canSkipEmail, skipEmailVerification } from '@/lib/auth/email-skip';
import { sendEmailVerification, verifyEmail } from '@/lib/auth/email-verification';
import { captureGuestReturnFragment } from '@/lib/auth/return-fragment';
import { safeNextPath } from '@/lib/auth/safe-next-path';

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
  const [code, setCode] = useState('');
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
    } catch {
      setError('We could not send a code. Please wait a moment and try again.');
    } finally {
      setPending(false);
    }
  }

  async function submit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!sent) {
      await send();
      return;
    }
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      await verifyEmail(email, code);
      await fetchSession();
      captureGuestReturnFragment(safeNextPath(params.get('next'), '/explore'));
      router.replace(guestContinuePath(params.get('next')));
      router.refresh();
    } catch {
      setError('We could not verify your email. Check the code or try again shortly.');
    } finally {
      setPending(false);
    }
  }

  function skip() {
    skipEmailVerification(userId);
    captureGuestReturnFragment(safeNextPath(params.get('next'), '/explore'));
    router.replace(guestContinuePath(params.get('next')));
  }

  return (
    <AuthShell eyebrow="Member access" title="Verify your email">
      <form
        onSubmit={(event) => {
          void submit(event);
        }}
        className="space-y-5"
      >
        <p className="text-sm text-white/70">
          {sent
            ? `Enter the code sent to ${email}.`
            : 'Your account is created. Send a code to verify your email.'}
        </p>
        {sent && (
          <label className="block text-sm text-white/70">
            Verification code
            <input
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              value={code}
              onChange={(event) => {
                setCode(event.target.value);
              }}
              className={authInputClass}
            />
          </label>
        )}
        {error && (
          <p role="alert" className={authErrorClass}>
            {error}
          </p>
        )}
        <button disabled={pending} type="submit" className={authButtonClass}>
          {pending ? 'Please wait…' : sent ? 'Verify email' : 'Send verification code'}
        </button>
        {sent && (
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              void send();
            }}
            className="text-sm text-white/70 underline"
          >
            Resend code
          </button>
        )}
        {canSkipEmail(guestDestination(params.get('next'))) && (
          <button
            type="button"
            disabled={pending}
            onClick={skip}
            className="mx-auto block text-sm text-white/70 hover:text-white"
          >
            Skip for now
          </button>
        )}
      </form>
      <Link
        href={`/login?next=${encodeURIComponent(safeNextPath(params.get('next')))}`}
        className="mt-5 block text-sm text-white/70 underline"
      >
        Already have an account? Sign in
      </Link>
    </AuthShell>
  );
}
