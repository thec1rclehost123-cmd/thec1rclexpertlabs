'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, type SyntheticEvent } from 'react';

import { Icon } from '@/components/ui/Icon';
import { guestDestination } from '@/lib/auth/continue-path';
import { completeWithoutPhone, signedInWithGoogle } from '@/lib/auth/google-sign-in';
import { parseSignupPhone } from '@/lib/auth/guest-signup';
import { restoreGuestReturnFragment } from '@/lib/auth/return-fragment';

import styles from '../auth/components/auth.module.css';
import { AuthField } from '../auth/components/AuthField';
import { AuthShell } from '../auth/components/AuthShell';
import { CodeStep } from '../auth/components/CodeStep';

import { birthdayProblem } from './birthday';
import { readOnboarding, saveOnboarding, verifyOnboardingPhone } from './client';
import {
  clearPhoneChallenge,
  confirmPhoneCode,
  phoneAuthErrorMessage,
  requestPhoneCode,
} from './phone';

import type { PhoneConfirmation } from './phone';
import type { GuestOnboardingState } from '@c1rcle/contracts/guest-onboarding';

const RESEND_WAIT_SECONDS = 60;
const LOAD_ERROR = 'We couldn’t load your details. Please try again.';

/** First-time setup: name, birthday, phone, then likes. Each step is saved before the next. */
export function OnboardingClient({
  initialName,
  userId = '',
}: {
  readonly initialName: string;
  readonly userId?: string;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const destination = guestDestination(params.get('next'));
  // Booking sends guests here to prove a phone, whichever way they signed in.
  const phoneRequired = params.get('phone') === 'required';
  const [state, setState] = useState<GuestOnboardingState | null>(null);
  const [step, setStep] = useState(0);
  const [skipPhone, setSkipPhone] = useState(false);
  const [name, setName] = useState(initialName);
  const [dob, setDob] = useState('');
  const [phone, setPhone] = useState('');
  const [tastes, setTastes] = useState<string[]>([]);
  /** A code is out for the number in the box. */
  const [hasChallenge, setHasChallenge] = useState(false);
  const [enteringCode, setEnteringCode] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  /** Only a step the guest moved to takes focus, not the one the page opens on. */
  const [moved, setMoved] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const confirmation = useRef<PhoneConfirmation | null>(null);
  const sentPhone = useRef('');
  const applySaved = useCallback(
    (saved: GuestOnboardingState) => {
      setState(saved);
      setName(saved.displayName || initialName);
      setDob(saved.dateOfBirth);
      setPhone(saved.phoneNumber ?? '');
      setTastes(saved.tastes);
      // Google guests are not asked for a phone number at sign-up.
      const google = !phoneRequired && signedInWithGoogle(userId);
      setSkipPhone(google);
      if (saved.complete || (google && completeWithoutPhone(saved))) {
        router.replace(restoreGuestReturnFragment(destination));
        return;
      }
      setStep(
        !saved.displayName ? 0 : !saved.dateOfBirth ? 1 : !saved.phoneVerified && !google ? 2 : 3,
      );
    },
    [initialName, router, destination, phoneRequired, userId],
  );
  async function load() {
    setError(null);
    try {
      applySaved(await readOnboarding());
    } catch {
      setError(LOAD_ERROR);
    }
  }
  useEffect(() => {
    let active = true;
    void readOnboarding()
      .then((saved) => {
        if (active) applySaved(saved);
      })
      .catch(() => {
        if (active) setError(LOAD_ERROR);
      });
    return () => {
      active = false;
      clearPhoneChallenge();
    };
  }, [applySaved]);
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => {
      setCooldown((value) => value - 1);
    }, 1000);
    return () => {
      clearTimeout(timer);
    };
  }, [cooldown]);
  useEffect(() => {
    if (moved) field.current?.focus();
  }, [moved, step, enteringCode]);

  function goTo(next: number) {
    setMoved(true);
    setError(null);
    setEnteringCode(false);
    setStep(next);
  }
  function reject(message: string) {
    setError(message);
    field.current?.focus();
  }

  async function sendCode(number: string) {
    confirmation.current = await requestPhoneCode(number);
    sentPhone.current = number;
    setHasChallenge(true);
    setCooldown(RESEND_WAIT_SECONDS);
  }
  async function submitPhone() {
    const number = parseSignupPhone(phone);
    if (!number) {
      reject('Enter a 10-digit phone number. Outside India, start with + and your country code.');
      return;
    }
    if (state?.phoneVerified && number === state.phoneNumber) {
      goTo(3);
      return;
    }
    if (hasChallenge && sentPhone.current === number) {
      setMoved(true);
      setEnteringCode(true);
      return;
    }
    if (cooldown > 0) return;
    setPending(true);
    try {
      setPhone(number);
      await sendCode(number);
      setMoved(true);
      setEnteringCode(true);
    } catch (caught) {
      setError(phoneAuthErrorMessage(caught, 'send'));
    } finally {
      setPending(false);
    }
  }
  async function verifyCode(code: string) {
    if (!confirmation.current || sentPhone.current !== phone)
      throw new Error('Request a code for this phone number first.');
    const proof = await confirmPhoneCode(confirmation.current, code);
    await verifyOnboardingPhone(phone, proof);
    // The code is used up, so going back must not offer it again.
    confirmation.current = null;
    setHasChallenge(false);
    setState(await readOnboarding());
    goTo(3);
  }

  async function submit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError(null);
    if (step === 2) {
      await submitPhone();
      return;
    }
    const problem =
      step === 0
        ? name.trim().length < 2 && 'Enter your name.'
        : step === 1
          ? birthdayProblem(dob)
          : tastes.length === 0 && 'Pick at least one.';
    if (problem) {
      reject(problem);
      return;
    }
    setPending(true);
    try {
      if (step === 0) await saveOnboarding({ displayName: name });
      if (step === 1) await saveOnboarding({ dateOfBirth: dob });
      if (step === 3) {
        await saveOnboarding({ tastes });
        const saved = await readOnboarding();
        if (!saved.complete && !(skipPhone && completeWithoutPhone(saved)))
          throw new Error('Complete the remaining steps first.');
        router.replace(restoreGuestReturnFragment(guestDestination(params.get('next'))));
        router.refresh();
        return;
      }
      const saved = await readOnboarding();
      setState(saved);
      // A number proved at sign-up needs no second check.
      goTo(step === 1 && (saved.phoneVerified || skipPhone) ? 3 : step + 1);
    } catch {
      setError('We couldn’t save that. Check it and try again.');
    } finally {
      setPending(false);
    }
  }

  if (!state) {
    return error ? (
      <AuthShell title="That didn’t load" text={<span role="alert">{error}</span>}>
        <button
          type="button"
          onClick={() => {
            void load();
          }}
          className={styles['go']}
        >
          Try again
        </button>
      </AuthShell>
    ) : (
      <AuthShell title="One moment" text={<span role="status">Getting your details…</span>} />
    );
  }

  const shownSteps = skipPhone ? 3 : 4;
  if (step === 2 && enteringCode) {
    return (
      <AuthShell
        title="Check your texts"
        text={`We sent a 6-digit code to ${phone}.`}
        step={3}
        steps={shownSteps}
      >
        <CodeStep
          submitLabel="Confirm"
          pendingLabel="Checking…"
          resendWait={RESEND_WAIT_SECONDS}
          firstWait={cooldown}
          onSubmit={verifyCode}
          onResend={() => sendCode(phone)}
          describeError={(caught, action) =>
            phoneAuthErrorMessage(caught, action === 'send' ? 'send' : 'verify')
          }
        >
          <button
            type="button"
            onClick={() => {
              setEnteringCode(false);
            }}
            className={styles['link']}
          >
            Change number
          </button>
        </CodeStep>
        <div id="guest-phone-challenge" />
      </AuthShell>
    );
  }

  const titles = [
    'What should we call you?',
    'When’s your birthday?',
    'What’s your number?',
    'What are you into?',
  ];
  const texts = [
    undefined,
    'Only you see this. You need to be 18 or older.',
    'We’ll text you a 6-digit code. It’s for updates about your nights.',
    'Pick at least one.',
  ];
  const problemProps = {
    ref: field,
    first: true,
    required: true,
    readOnly: pending,
    bad: error !== null,
    'aria-describedby': error === null ? undefined : 'setup-error',
  };
  const waiting = step === 2 && cooldown > 0 && !hasChallenge;
  return (
    <AuthShell
      title={titles[step] ?? 'Welcome'}
      text={texts[step]}
      step={skipPhone && step === 3 ? 3 : step + 1}
      steps={shownSteps}
      focusTitle={moved && step === 3}
    >
      <form
        noValidate
        onSubmit={(event) => {
          void submit(event);
        }}
      >
        {step === 0 && (
          <AuthField
            {...problemProps}
            key="name"
            id="setup-name"
            label="Full name, as on your ID"
            maxLength={200}
            autoComplete="name"
            autoCapitalize="words"
            enterKeyHint="next"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setError(null);
            }}
          />
        )}
        {step === 1 && (
          <AuthField
            {...problemProps}
            key="birthday"
            id="setup-birthday"
            label="Date of birth"
            type="date"
            min="1900-01-01"
            autoComplete="bday"
            value={dob}
            onChange={(event) => {
              setDob(event.target.value);
              setError(null);
            }}
          />
        )}
        {step === 2 && (
          <AuthField
            {...problemProps}
            key="phone"
            id="setup-phone"
            label="Phone number"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            enterKeyHint="go"
            placeholder="+91 98765 43210"
            value={phone}
            onChange={(event) => {
              setPhone(event.target.value);
              setError(null);
              confirmation.current = null;
              setHasChallenge(false);
            }}
          />
        )}
        {step === 3 && (
          <div role="group" aria-label="What are you into?" className={styles['likes']}>
            {state.interestOptions.map((interest) => {
              const picked = tastes.includes(interest);
              return (
                <button
                  key={interest}
                  type="button"
                  aria-pressed={picked}
                  onClick={() => {
                    setError(null);
                    setTastes(
                      picked ? tastes.filter((taste) => taste !== interest) : [...tastes, interest],
                    );
                  }}
                  className={styles['like']}
                >
                  {picked && <Icon name="tick" />}
                  {interest}
                </button>
              );
            })}
          </div>
        )}
        {error && (
          <p id="setup-error" role="alert" className={styles['error']}>
            {error}
          </p>
        )}
        <button type="submit" className={styles['go']} disabled={waiting} aria-disabled={pending}>
          {step === 2
            ? pending
              ? 'Sending code…'
              : waiting
                ? `Send a new code in ${String(cooldown)}s`
                : hasChallenge
                  ? 'Enter the code'
                  : state.phoneVerified && phone === state.phoneNumber
                    ? 'Continue'
                    : 'Send code'
            : pending
              ? 'Saving…'
              : step === 3
                ? 'Finish'
                : 'Continue'}
        </button>
      </form>
      {step === 2 && <div id="guest-phone-challenge" />}
      {step > 0 && (
        <div className={styles['links']}>
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              goTo(skipPhone && step === 3 ? 1 : step - 1);
            }}
            className={styles['link']}
          >
            Back
          </button>
        </div>
      )}
    </AuthShell>
  );
}
