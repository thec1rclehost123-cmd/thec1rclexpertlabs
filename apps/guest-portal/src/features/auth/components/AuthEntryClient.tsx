'use client';

import { useSearchParams } from 'next/navigation';
import { useRef, useState } from 'react';

import { LoginPageClient } from '@/app/login/login-page-client';
import { SignupClient } from '@/app/signup/signup-client';
import { guestDestination } from '@/lib/auth/continue-path';
import { describeEmailCodeError, sendSignInCode } from '@/lib/auth/email-code-sign-in';

import { AppleButton } from './AppleButton';
import { AuthShell, authButtonClass, authErrorClass, authInputClass } from './AuthShell';
import { GoogleButton } from './GoogleButton';

const SOCIAL_NAMES: Readonly<Record<string, string>> = { google: 'Google', apple: 'Apple' };

/** Email entry never reveals account existence; the Guest chooses their next action. */
export function AuthEntryClient() {
  const params = useSearchParams();
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const emailInput = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState(false);
  const [method, setMethod] = useState<'login' | 'signup' | null>(null);

  function emailIsValid(): boolean {
    const input = emailInput.current;
    if (!input || input.validity.valid) return true;
    setEmailError(
      input.validity.valueMissing
        ? 'Enter your email address.'
        : 'Enter a valid email address, like you@example.com.',
    );
    input.focus();
    return false;
  }

  async function sendCode() {
    if (pending || !emailIsValid()) return;
    setEmailError(null);
    setPending(true);
    try {
      await sendSignInCode(email.trim());
      setMethod('login');
    } catch (caught) {
      setEmailError(describeEmailCodeError(caught, 'send'));
    } finally {
      setPending(false);
    }
  }

  if (method === 'login') {
    return (
      <LoginPageClient
        email={email.trim()}
        onChangeEmail={() => {
          setMethod(null);
        }}
      />
    );
  }
  if (method === 'signup') {
    return (
      <SignupClient
        suggestedEmail={email}
        onSignIn={() => {
          setMethod(null);
        }}
      />
    );
  }

  const reason = params.get('reason') ?? '';
  const socialName = Object.hasOwn(SOCIAL_NAMES, reason) ? SOCIAL_NAMES[reason] : undefined;
  const next = guestDestination(params.get('next'));
  return (
    <AuthShell eyebrow="Member access" title="Join the C1RCLE">
      {reason === 'expired' && (
        <p role="status" className="mb-4 text-sm text-white/70">
          Your session expired. Sign in again to continue.
        </p>
      )}
      {reason === 'partner_email' && (
        <p role="alert" className="mb-4 text-sm text-white/70">
          This email is registered as a partner. Use a different email for your guest account.
        </p>
      )}
      {socialName && (
        <p role="alert" className="mb-4 text-sm text-white/70">
          {socialName} sign-in was not completed. Try again or continue with email.
        </p>
      )}
      <GoogleButton next={next} />
      <AppleButton next={next} />
      <p className="mb-5 text-center text-sm text-white/50">or continue with email</p>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void sendCode();
        }}
        className="space-y-5"
      >
        <div className="space-y-2">
          <label className="block text-sm text-white/70">
            Email address
            <input
              ref={emailInput}
              type="email"
              aria-invalid={emailError !== null}
              aria-describedby={emailError ? 'auth-email-error' : undefined}
              required
              autoComplete="email"
              readOnly={pending}
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setEmailError(null);
              }}
              className={authInputClass}
            />
          </label>
          {emailError && (
            <p id="auth-email-error" role="alert" className={authErrorClass}>
              {emailError}
            </p>
          )}
        </div>
        <div className="space-y-3">
          <button type="submit" disabled={pending} className={authButtonClass}>
            {pending ? 'Sending code…' : 'Email me a sign-in code'}
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              setMethod('signup');
            }}
            className="min-h-12 w-full rounded-full border border-white/25 px-6 text-sm text-white disabled:opacity-50"
          >
            Create account
          </button>
        </div>
      </form>
    </AuthShell>
  );
}
