'use client';

import { useSearchParams } from 'next/navigation';
import { useRef, useState } from 'react';

import { LoginPageClient } from '@/app/login/login-page-client';
import { SignupClient } from '@/app/signup/signup-client';
import { guestDestination } from '@/lib/auth/continue-path';
import { describeEmailCodeError, sendSignInCode } from '@/lib/auth/email-code-sign-in';

import { AppleButton } from './AppleButton';
import styles from './auth.module.css';
import { AuthField } from './AuthField';
import { AuthLegal, AuthShell } from './AuthShell';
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
      input.validity.valueMissing ? 'Enter your email.' : 'Enter an email like name@example.com.',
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
    <AuthShell title="Join the C1RCLE">
      {reason === 'expired' && (
        <p role="status" className={styles['note']}>
          You were logged out. Log in again to carry on.
        </p>
      )}
      {socialName && (
        <p role="alert" className={styles['note']}>
          {socialName} log-in didn’t finish. Try again or use your email.
        </p>
      )}
      <GoogleButton next={next} />
      <AppleButton next={next} />
      <p className={styles['or']}>or use your email</p>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void sendCode();
        }}
      >
        <AuthField
          ref={emailInput}
          id="auth-email"
          label="Email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          enterKeyHint="go"
          placeholder="name@example.com"
          required
          readOnly={pending}
          bad={emailError !== null}
          aria-describedby={emailError ? 'auth-email-error' : undefined}
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setEmailError(null);
          }}
        />
        {emailError && (
          <p id="auth-email-error" role="alert" className={styles['error']}>
            {emailError}
          </p>
        )}
        <button type="submit" aria-disabled={pending} className={styles['go']}>
          {pending ? 'Sending code…' : 'Continue'}
        </button>
      </form>
      <div className={styles['links']}>
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            setMethod('signup');
          }}
          className={styles['link']}
        >
          New here? Create an account
        </button>
      </div>
      <AuthLegal />
    </AuthShell>
  );
}
