'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, type SyntheticEvent } from 'react';

import { isApiClientError } from '@c1rcle/api-client';

import { AppleButton } from '@/features/auth/components/AppleButton';
import {
  AuthShell,
  authButtonClass,
  authErrorClass,
  authInputClass,
} from '@/features/auth/components/AuthShell';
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
      reject('email', 'Enter a valid email address, like you@example.com.');
      return;
    }
    const phoneNumber = parseSignupPhone(phone);
    if (!phoneNumber) {
      reject(
        'phoneNumber',
        'Enter a valid mobile number. Outside India, start with + and your country code.',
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

  const signInClass = 'text-sm text-white/70 underline hover:text-white';
  const signIn = onSignIn ? (
    <button type="button" onClick={onSignIn} className={signInClass}>
      Already have an account? Sign in
    </button>
  ) : (
    <Link href={`/login?next=${encodeURIComponent(next)}`} className={signInClass}>
      Already have an account? Sign in
    </Link>
  );

  if (sentTo) {
    return (
      <AuthShell eyebrow="Member access" title="Enter your code">
        <p className="mb-5 text-sm text-white/70">
          We sent a 6-digit code to{' '}
          <span className="font-semibold wrap-anywhere text-white">{sentTo.phoneNumber}</span>.
        </p>
        <CodeStep
          label="Verification code"
          emptyMessage="Enter the 6-digit code we sent you."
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
            className="underline hover:text-white"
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
    <AuthShell eyebrow="Member access" title="Create your account">
      <GoogleButton next={next} />
      <AppleButton next={next} />
      <p className="mb-5 text-center text-sm text-white/50">or use your email and mobile number</p>
      <form
        noValidate
        onSubmit={(event) => {
          void requestCode(event);
        }}
        className="space-y-5"
      >
        <label className="block text-sm text-white/70">
          Name
          <input
            ref={nameInput}
            required
            maxLength={200}
            autoComplete="name"
            readOnly={pending}
            aria-invalid={error?.field === 'name'}
            aria-describedby={error?.field === 'name' ? 'signup-error' : undefined}
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setError(null);
            }}
            className={`${authInputClass} mt-2`}
          />
        </label>
        <label className="block text-sm text-white/70">
          Email address
          <input
            ref={emailInput}
            required
            type="email"
            autoComplete="email"
            readOnly={pending}
            aria-invalid={error?.field === 'email'}
            aria-describedby={error?.field === 'email' ? 'signup-error' : undefined}
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setError(null);
            }}
            className={`${authInputClass} mt-2`}
          />
        </label>
        <div>
          <label className="block text-sm text-white/70">
            Mobile number
            <input
              ref={phoneInput}
              required
              type="tel"
              autoComplete="tel"
              placeholder="+91 98765 43210"
              readOnly={pending}
              aria-invalid={error?.field === 'phoneNumber'}
              aria-describedby={
                error?.field === 'phoneNumber'
                  ? 'signup-phone-hint signup-error'
                  : 'signup-phone-hint'
              }
              value={phone}
              onChange={(event) => {
                setPhone(event.target.value);
                setError(null);
              }}
              className={`${authInputClass} mt-2`}
            />
          </label>
          <p id="signup-phone-hint" className="mt-2 text-xs text-white/55">
            We’ll send a 6-digit code to this number.
          </p>
        </div>
        {error && (
          <p id="signup-error" role="alert" className={authErrorClass}>
            {error.message}
          </p>
        )}
        <button disabled={pending} type="submit" className={authButtonClass}>
          {pending ? 'Sending code…' : 'Send code'}
        </button>
      </form>
      <div id="guest-phone-challenge" />
      <div className="mt-5">{signIn}</div>
    </AuthShell>
  );
}
