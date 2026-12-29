'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, type SyntheticEvent } from 'react';

import { isApiClientError } from '@c1rcle/api-client';

import { AppleButton } from '@/features/auth/components/AppleButton';
import styles from '@/features/auth/components/auth.module.css';
import { AuthField } from '@/features/auth/components/AuthField';
import { AuthLegal, AuthShell } from '@/features/auth/components/AuthShell';
import { CodeStep } from '@/features/auth/components/CodeStep';
import { GoogleButton } from '@/features/auth/components/GoogleButton';
import {
  clearPhoneChallenge,
  confirmPhoneCode,
  type PhoneConfirmation,
} from '@/features/onboarding/phone';
import { guestContinuePath, guestDestination } from '@/lib/auth/continue-path';
import {
  createGuestAccount,
  describeSignupError,
  parseSignupEmail,
  parseSignupPhone,
  sendSignupCode,
  takenSignupField,
  type SignupContact,
  type SignupField,
} from '@/lib/auth/guest-signup';
import { captureGuestReturnFragment } from '@/lib/auth/return-fragment';

type FormField = 'name' | SignupField;

/** Registers a guest with an email and a mobile number, proved by a code sent to the mobile. */
export function SignupClient({
  suggestedEmail = '',
  onSignIn,
}: {
  readonly suggestedEmail?: string;
  /** Returns to a sign-in form on the same page; without it, sign-in is a link. */
  readonly onSignIn?: () => void;
}) {
  const params = useSearchParams();
  const next = guestDestination(params.get('next'));
  const nameInput = useRef<HTMLInputElement>(null);
  const emailInput = useRef<HTMLInputElement>(null);
  const phoneInput = useRef<HTMLInputElement>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState(suggestedEmail);
  const [phone, setPhone] = useState('');
  const confirmation = useRef<PhoneConfirmation | null>(null);
  /** Kept when only creating the account failed: a code can be confirmed once. */
  const proof = useRef<string | null>(null);
  const [sentTo, setSentTo] = useState<SignupContact | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<{ field: FormField | null; message: string } | null>(null);

  useEffect(() => clearPhoneChallenge, []);

  async function sendCode(contact: SignupContact) {
    confirmation.current = await sendSignupCode(contact);
    proof.current = null;
  }

  async function createAccount(contact: SignupContact, code: string) {
    if (!proof.current) {
      if (!confirmation.current) throw new Error('No code was requested.');
      proof.current = await confirmPhoneCode(confirmation.current, code);
    }
    try {
      await createGuestAccount(contact, name.trim(), proof.current);
    } catch (caught) {
      // The server refused the proof itself, so only a new code can help.
      if (isApiClientError(caught) && caught.status === 400) proof.current = null;
      throw caught;
    }
  }

  function reject(field: FormField, message: string) {
    setError({ field, message });
    const inputs = { name: nameInput, email: emailInput, phoneNumber: phoneInput };
    inputs[field].current?.focus();
  }

  async function requestCode(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (name.trim().length < 2) {
      reject('name', 'Enter your name.');
      return;
    }
    const validEmail = parseSignupEmail(email);
    if (!validEmail) {
      reject('email', 'Enter an email like name@example.com.');
      return;
    }
    const phoneNumber = parseSignupPhone(phone);
    if (!phoneNumber) {
      reject(
        'phoneNumber',
        'Enter a 10-digit phone number. Outside India, start with + and your country code.',
      );
      return;
    }
    const contact = { email: validEmail, phoneNumber };
    setError(null);
    setPending(true);
    try {
      await sendCode(contact);
      setSentTo(contact);
    } catch (caught) {
      const message = describeSignupError(caught, 'send');
      const taken = takenSignupField(caught);
      if (taken) reject(taken, message);
      else setError({ field: null, message });
    } finally {
      setPending(false);
    }
  }

  const signIn = onSignIn ? (
    <button type="button" onClick={onSignIn} className={styles['link']}>
      Have an account? Log in
    </button>
  ) : (
    <Link href={`/login?next=${encodeURIComponent(next)}`} className={styles['link']}>
      Have an account? Log in
    </Link>
  );

  if (sentTo) {
    return (
      <AuthShell
        title="Check your texts"
        text={
          <>
            We sent a 6-digit code to <span>{sentTo.phoneNumber}</span>.
          </>
        }
      >
        <CodeStep
          submitLabel="Create account"
          pendingLabel="Creating account…"
          onSubmit={async (code) => {
            await createAccount(sentTo, code);
            captureGuestReturnFragment(next);
            // Read the new session in a fresh document, as sign-in does.
            globalThis.location.assign(guestContinuePath(next));
          }}
          onResend={() => sendCode(sentTo)}
          describeError={(caught, action) =>
            describeSignupError(caught, action === 'send' ? 'send' : 'create')
          }
        >
          <button
            type="button"
            onClick={() => {
              setSentTo(null);
            }}
            className={styles['link']}
          >
            Change your details
          </button>
          {signIn}
        </CodeStep>
        <div id="guest-phone-challenge" />
      </AuthShell>
    );
  }

  return (
    <AuthShell title="You’re new here" text="Set up once, then book in seconds.">
      {/* The log-in screen that opens this form has just offered the same buttons. */}
      {!onSignIn && (
        <>
          <GoogleButton next={next} />
          <AppleButton next={next} />
          <p className={styles['or']}>or use your email and phone</p>
        </>
      )}
      <form
        noValidate
        onSubmit={(event) => {
          void requestCode(event);
        }}
      >
        <AuthField
          ref={nameInput}
          id="signup-name"
          label="Full name, as on your ID"
          first={onSignIn !== undefined}
          required
          maxLength={200}
          autoComplete="name"
          autoCapitalize="words"
          enterKeyHint="next"
          readOnly={pending}
          bad={error?.field === 'name'}
          aria-describedby={error?.field === 'name' ? 'signup-error' : undefined}
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setError(null);
          }}
        />
        <AuthField
          ref={emailInput}
          id="signup-email"
          label="Email"
          required
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          enterKeyHint="next"
          placeholder="name@example.com"
          readOnly={pending}
          bad={error?.field === 'email'}
          aria-describedby={error?.field === 'email' ? 'signup-error' : undefined}
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setError(null);
          }}
        />
        <AuthField
          ref={phoneInput}
          id="signup-phone"
          label="Phone number"
          required
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          enterKeyHint="go"
          placeholder="+91 98765 43210"
          readOnly={pending}
          bad={error?.field === 'phoneNumber'}
          aria-describedby={
            error?.field === 'phoneNumber' ? 'signup-phone-hint signup-error' : 'signup-phone-hint'
          }
          value={phone}
          onChange={(event) => {
            setPhone(event.target.value);
            setError(null);
          }}
        />
        <p id="signup-phone-hint" className={styles['hint']}>
          We’ll text a 6-digit code to this number.
        </p>
        {error && (
          <p id="signup-error" role="alert" className={styles['error']}>
            {error.message}
          </p>
        )}
        <button aria-disabled={pending} type="submit" className={styles['go']}>
          {pending ? 'Sending code…' : 'Send code'}
        </button>
      </form>
      <div id="guest-phone-challenge" />
      <div className={styles['links']}>{signIn}</div>
      <AuthLegal />
    </AuthShell>
  );
}
