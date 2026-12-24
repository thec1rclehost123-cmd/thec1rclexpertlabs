'use client';

import { useSearchParams } from 'next/navigation';
import React, { useEffect, useRef, useState } from 'react';

import { LoginFormCard } from '../../features/auth/components/LoginFormCard';
import { LoginHeroPanel } from '../../features/auth/components/LoginHeroPanel';
import { loginFixture } from '../../features/auth/fixtures/login.fixture';
import { toE164 } from '../../features/auth/utils/phone';
import {
  describeAuthError,
  describeSignupError,
  loginWithEmailCode,
  loginWithPhoneCode,
  navigateTo,
  sendLoginCode,
  sendPhoneCode,
  sendPhoneLoginCode,
  sendSignupCode,
  signupWithCode,
  startAppleSignIn,
  startGoogleSignIn,
  verifyPhoneCode,
  type GuestUser,
  type SignupErrorView,
} from '../../lib/auth/guest-auth';
import { safeNextPath } from '../../lib/auth/safe-next-path';

import type {
  AuthStep,
  LoginFieldErrors,
  LoginFormState,
  LoginStatusState,
  SignupMethod,
} from '../../features/auth/types/login.types';
import type { GuestSignupOtpSendRequest } from '@c1rcle/contracts';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CODE_PATTERN = /^\d{6}$/;
/** Registration: how long "Resend code" stays disabled after a send. */
const RESEND_COOLDOWN_SECONDS = 60;

const initialForm: LoginFormState = {
  name: '',
  email: '',
  code: '',
  country: loginFixture.supportedCountries[0]?.code ?? 'IN',
  phone: '',
};

/** `null`: no back button (the guest is already signed in on that step). */
const previousStep: Record<AuthStep, AuthStep | null> = {
  methods: 'methods',
  email_code_login: 'methods',
  phone_code_login: 'methods',
  signup: 'methods',
  verify_phone: null,
};

const SOCIAL_FAILED: Record<string, string> = {
  google: 'Google sign-in was not completed. Try again or use your email.',
  apple: 'Apple sign-in failed. Please try again or use your email.',
};

function initialStep(searchParams: URLSearchParams, requirePhone: boolean): AuthStep {
  if (requirePhone && searchParams.get('step') === 'phone') return 'verify_phone';
  return searchParams.get('mode') === 'register' ? 'signup' : 'methods';
}

export function LoginPageClient({ requirePhone = false }: { requirePhone?: boolean }) {
  const searchParams = useSearchParams();
  const nextPath = safeNextPath(searchParams.get('next'), '/explore');
  const socialFailure = SOCIAL_FAILED[searchParams.get('reason') ?? ''];

  const [step, setStep] = useState<AuthStep>(() =>
    initialStep(new URLSearchParams(searchParams.toString()), requirePhone),
  );
  /** Code steps: whether a code has been sent for the current email or number. */
  const [codeSent, setCodeSent] = useState(false);
  const [form, setForm] = useState<LoginFormState>(initialForm);
  const [signupMethod, setSignupMethod] = useState<SignupMethod>('email');
  /** Registration: the method + identifier the current code was sent to. */
  const [signupTarget, setSignupTarget] = useState<GuestSignupOtpSendRequest | null>(null);
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({});
  const [pending, setPending] = useState(false);
  const [socialPending, setSocialPending] = useState<'google' | 'apple' | null>(null);
  const [sendingCode, setSendingCode] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(0);
  const [status, setStatus] = useState<LoginStatusState>(
    socialFailure ? { type: 'error', message: socialFailure } : { type: 'idle' },
  );
  /** Synchronous guard: two clicks in one frame both see `pending === false`. */
  const inFlight = useRef(false);

  useEffect(() => {
    if (resendSeconds <= 0) return undefined;
    const timer = setTimeout(() => {
      setResendSeconds((seconds) => seconds - 1);
    }, 1000);
    return () => {
      clearTimeout(timer);
    };
  }, [resendSeconds]);

  const fail = (message: string) => {
    setStatus({ type: 'error', message });
  };

  const finish = () => {
    navigateTo(nextPath);
  };

  /** Back to editing the email / number: the sent code no longer applies. */
  const resetCode = () => {
    setCodeSent(false);
    setSignupTarget(null);
    setResendSeconds(0);
    setFieldErrors({});
    setStatus({ type: 'idle' });
    setForm((previous) => ({ ...previous, code: '' }));
  };

  const goToStep = (next: AuthStep) => {
    setStep(next);
    resetCode();
  };

  const changeSignupMethod = (method: SignupMethod) => {
    setSignupMethod(method);
    resetCode();
  };

  /** Signed in: verify the phone once if required, otherwise continue. */
  const afterSignIn = (user: Pick<GuestUser, 'phoneVerified'>) => {
    if (requirePhone && user.phoneVerified !== true) {
      goToStep('verify_phone');
      return;
    }
    finish();
  };

  const handleFormChange = (field: keyof LoginFormState, value: string) => {
    setForm((previous) => ({ ...previous, [field]: value }));
    // A new email or number needs a fresh code.
    if (field === 'email' || field === 'phone' || field === 'country') {
      setCodeSent(false);
      setSignupTarget(null);
    }
    const errorKey = field === 'country' ? 'phone' : field;
    setFieldErrors((previous) =>
      errorKey in previous
        ? Object.fromEntries(Object.entries(previous).filter(([key]) => key !== errorKey))
        : previous,
    );
    if (status.type === 'error') setStatus({ type: 'idle' });
  };

  const handleSocial = async (provider: 'google' | 'apple') => {
    if (socialPending !== null || inFlight.current) return;
    inFlight.current = true;
    setSocialPending(provider);
    setStatus({ type: 'idle' });
    try {
      navigateTo(await (provider === 'google' ? startGoogleSignIn : startAppleSignIn)(nextPath));
    } catch {
      fail(
        `${provider === 'google' ? 'Google' : 'Apple'} sign-in is not available right now. Use your email instead.`,
      );
      setSocialPending(null);
    } finally {
      inFlight.current = false;
    }
  };

  const withSending = async (send: () => Promise<void>, message: string) => {
    setSendingCode(true);
    try {
      await send();
      setCodeSent(true);
      setStatus({ type: 'info', message });
    } finally {
      setSendingCode(false);
    }
  };

  const sendLoginCodeTo = (email: string) =>
    // Same message whether or not the address has an account.
    withSending(() => sendLoginCode(email), `If ${email} has an account, a code is on its way.`);

  const sendPhoneCodeTo = (phoneNumber: string) =>
    withSending(() => sendPhoneCode(phoneNumber), `Code sent to ${phoneNumber}.`);

  const sendPhoneLoginCodeTo = (phoneNumber: string) =>
    withSending(
      () => sendPhoneLoginCode(phoneNumber),
      `If ${phoneNumber} has an account, a code is on its way.`,
    );

  const showSignupError = (view: SignupErrorView) => {
    if (view.onCode) {
      setFieldErrors({ code: view.message });
      setStatus({ type: 'idle' });
      return;
    }
    if (view.fieldErrors) {
      setFieldErrors(view.fieldErrors);
      // A detail field was rejected: show the details form again to fix it.
      if (Object.keys(view.fieldErrors).some((field) => field !== 'code')) setCodeSent(false);
    }
    setStatus({
      type: 'error',
      message: view.message,
      ...(view.signInInstead ? { signInInstead: true } : {}),
      ...(view.useEmailInstead ? { useEmailInstead: true } : {}),
    });
  };

  /**
   * Registration: the send-code request for the chosen method, or null when the
   * identifier is invalid. The phone path carries only the E.164 number — never
   * an email.
   */
  const signupTargetFromForm = (): GuestSignupOtpSendRequest | null => {
    if (signupMethod === 'phone') {
      const phoneNumber = toE164(loginFixture.supportedCountries, form.country, form.phone);
      return phoneNumber === null ? null : { method: 'phone', phoneNumber };
    }
    const email = form.email.trim();
    return EMAIL_PATTERN.test(email) ? { method: 'email', email } : null;
  };

  /** Registration step A (and resend). Errors are shown, never thrown. */
  const sendSignupCodeNow = async (target: GuestSignupOtpSendRequest): Promise<void> => {
    setSendingCode(true);
    try {
      await sendSignupCode(target);
      setSignupTarget(target);
      setCodeSent(true);
      setResendSeconds(RESEND_COOLDOWN_SECONDS);
      setFieldErrors({});
      setForm((previous) => ({ ...previous, code: '' }));
      setStatus({
        type: 'info',
        message: `Code sent to ${target.method === 'phone' ? target.phoneNumber : target.email}.`,
      });
    } catch (error) {
      showSignupError(describeSignupError(error, 'send', target.method));
    } finally {
      setSendingCode(false);
    }
  };

  const submitSignup = async () => {
    const displayName = form.name.trim();

    if (!codeSent || signupTarget === null) {
      const target = signupTargetFromForm();
      const errors: LoginFieldErrors = {};
      if (displayName.length < 2) errors.name = 'Tell us what we should call you.';
      if (target === null) {
        if (signupMethod === 'phone') errors.phone = 'Enter a valid mobile number.';
        else errors.email = 'Enter a valid email address.';
      }
      if (target === null || Object.keys(errors).length > 0) {
        setFieldErrors(errors);
        setCodeSent(false);
        fail('Check the highlighted fields.');
        return;
      }
      await sendSignupCodeNow(target);
      return;
    }

    if (!CODE_PATTERN.test(form.code)) {
      setFieldErrors({ code: 'Enter the six-digit code.' });
      return;
    }
    // Step B reuses exactly the method + identifier the code was sent to.
    let user: GuestUser;
    try {
      user = await signupWithCode({ ...signupTarget, displayName, code: form.code });
    } catch (error) {
      showSignupError(describeSignupError(error, 'create', signupTarget.method));
      return;
    }
    afterSignIn(user);
  };

  const submit = async () => {
    const email = form.email.trim();

    if (step === 'email_code_login') {
      if (!EMAIL_PATTERN.test(email)) {
        fail('Enter a valid email address.');
        return;
      }
      if (!codeSent) {
        try {
          await sendLoginCodeTo(email);
        } catch (error) {
          fail(describeAuthError(error, 'verify'));
        }
        return;
      }
      if (!CODE_PATTERN.test(form.code)) {
        fail('Enter the six-digit code.');
        return;
      }
      let user: GuestUser;
      try {
        user = await loginWithEmailCode(email, form.code);
      } catch (error) {
        fail(describeAuthError(error, 'verify'));
        return;
      }
      afterSignIn(user);
      return;
    }

    if (step === 'phone_code_login') {
      const phoneNumber = toE164(loginFixture.supportedCountries, form.country, form.phone);
      if (phoneNumber === null) {
        fail('Enter a valid mobile number.');
        return;
      }
      if (!codeSent) {
        try {
          await sendPhoneLoginCodeTo(phoneNumber);
        } catch (error) {
          fail(describeAuthError(error, 'verify'));
        }
        return;
      }
      if (!CODE_PATTERN.test(form.code)) {
        fail('Enter the six-digit code.');
        return;
      }
      let user: GuestUser;
      try {
        user = await loginWithPhoneCode(phoneNumber, form.code);
      } catch (error) {
        fail(describeAuthError(error, 'verify'));
        return;
      }
      afterSignIn(user);
      return;
    }

    if (step === 'verify_phone') {
      const phoneNumber = toE164(loginFixture.supportedCountries, form.country, form.phone);
      if (phoneNumber === null) {
        fail('Enter a valid mobile number.');
        return;
      }
      if (!codeSent) {
        try {
          await sendPhoneCodeTo(phoneNumber);
        } catch (error) {
          fail(describeAuthError(error, 'phone'));
        }
        return;
      }
      if (!CODE_PATTERN.test(form.code)) {
        fail('Enter the six-digit code.');
        return;
      }
      try {
        await verifyPhoneCode(phoneNumber, form.code);
      } catch (error) {
        fail(describeAuthError(error, 'phone'));
        return;
      }
      finish();
      return;
    }

    if (step === 'signup') await submitSignup();
  };

  /** Runs one form action at a time; a second click while one is in flight is dropped. */
  const runExclusive = (action: () => Promise<void>) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setPending(true);
    void action().finally(() => {
      inFlight.current = false;
      setPending(false);
    });
  };

  const handleSubmit = (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    runExclusive(submit);
  };

  const handleResend = () => {
    if (step === 'signup') {
      if (resendSeconds > 0 || signupTarget === null) return;
      const target = signupTarget;
      runExclusive(() => sendSignupCodeNow(target));
      return;
    }
    const resend = (): Promise<void> => {
      if (step === 'verify_phone' || step === 'phone_code_login') {
        const phoneNumber = toE164(loginFixture.supportedCountries, form.country, form.phone);
        return phoneNumber === null
          ? Promise.reject(new Error('invalid phone'))
          : step === 'phone_code_login'
            ? sendPhoneLoginCodeTo(phoneNumber)
            : sendPhoneCodeTo(phoneNumber);
      }
      return sendLoginCodeTo(form.email.trim());
    };
    runExclusive(() =>
      resend().catch((error: unknown) => {
        fail(
          step === 'verify_phone'
            ? describeAuthError(error, 'phone')
            : 'We could not send a code. Wait a moment and try again.',
        );
      }),
    );
  };

  return (
    <div className="relative min-h-screen w-full bg-black text-white selection:bg-[#FF4400]/30 selection:text-white">
      <div className="flex min-h-screen w-full flex-col md:flex-row">
        <LoginHeroPanel headline={loginFixture.hero.headline} tagline={loginFixture.hero.tagline} />

        <section className="relative flex flex-1 items-center justify-center bg-black px-4 py-24 sm:px-6 md:px-12 md:py-16">
          {previousStep[step] !== null && step !== 'methods' && (
            <button
              type="button"
              onClick={() => {
                goToStep(previousStep[step] ?? 'methods');
              }}
              aria-label="Go back"
              className="absolute left-4 top-7 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white transition-colors hover:border-[#FF4400] hover:text-[#FF4400] sm:left-6 md:left-12"
            >
              <svg
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2.5}
                  d="M10 19l-7-7m0 0 7-7m-7 7h18"
                />
              </svg>
            </button>
          )}

          <LoginFormCard
            step={step}
            form={form}
            status={status}
            fieldErrors={fieldErrors}
            pending={pending}
            sendingCode={sendingCode}
            codeSent={codeSent}
            countries={loginFixture.supportedCountries}
            signupMethod={signupMethod}
            onSignupMethodChange={changeSignupMethod}
            resendSeconds={resendSeconds}
            onChangeTarget={resetCode}
            socialPending={socialPending}
            onGoogle={() => {
              void handleSocial('google');
            }}
            onApple={() => {
              void handleSocial('apple');
            }}
            onStep={goToStep}
            onFormChange={handleFormChange}
            onSubmit={handleSubmit}
            onResendCode={handleResend}
          />
        </section>
      </div>
    </div>
  );
}
