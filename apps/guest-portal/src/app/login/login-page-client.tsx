'use client';

import { useSearchParams } from 'next/navigation';
import React, { useState } from 'react';

import { LoginFormCard } from '../../features/auth/components/LoginFormCard';
import { LoginHeroPanel } from '../../features/auth/components/LoginHeroPanel';
import { loginFixture } from '../../features/auth/fixtures/login.fixture';
import {
  describeAuthError,
  loginWithEmail,
  navigateTo,
  sendEmailCode,
  signupWithEmail,
  startGoogleSignIn,
  verifyEmailCode,
} from '../../lib/auth/guest-auth';
import { safeNextPath } from '../../lib/auth/safe-next-path';

import type {
  AuthStep,
  LoginFormState,
  LoginStatusState,
} from '../../features/auth/types/login.types';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const initialForm: LoginFormState = {
  name: '',
  email: '',
  password: '',
  confirmPassword: '',
  code: '',
};

const previousStep: Record<AuthStep, AuthStep> = {
  methods: 'methods',
  email_login: 'methods',
  signup: 'methods',
  // The account already exists at this point; going back lets the guest sign in.
  verify_email: 'email_login',
};

export function LoginPageClient() {
  const searchParams = useSearchParams();
  const nextPath = safeNextPath(searchParams.get('next'), '/explore');
  const googleFailed = searchParams.get('reason') === 'google';

  const [step, setStep] = useState<AuthStep>(
    searchParams.get('mode') === 'register' ? 'signup' : 'methods',
  );
  const [form, setForm] = useState<LoginFormState>(initialForm);
  const [pending, setPending] = useState(false);
  const [googlePending, setGooglePending] = useState(false);
  const [sendingCode, setSendingCode] = useState(false);
  const [status, setStatus] = useState<LoginStatusState>(
    googleFailed
      ? { type: 'error', message: 'Google sign-in was not completed. Try again or use your email.' }
      : { type: 'idle' },
  );

  const fail = (message: string) => {
    setStatus({ type: 'error', message });
  };

  const finish = () => {
    navigateTo(nextPath);
  };

  const goToStep = (next: AuthStep) => {
    setStep(next);
    setStatus({ type: 'idle' });
    setForm((previous) => ({ ...previous, password: '', confirmPassword: '', code: '' }));
  };

  const handleFormChange = (field: keyof LoginFormState, value: string) => {
    setForm((previous) => ({ ...previous, [field]: value }));
    if (status.type === 'error') setStatus({ type: 'idle' });
  };

  const handleGoogle = async () => {
    if (googlePending) return;
    setGooglePending(true);
    setStatus({ type: 'idle' });
    try {
      navigateTo(await startGoogleSignIn(nextPath));
    } catch {
      fail('Google sign-in is not available right now. Use your email instead.');
      setGooglePending(false);
    }
  };

  const sendCode = async (email: string) => {
    setSendingCode(true);
    try {
      await sendEmailCode(email);
      setStatus({ type: 'info', message: `Code sent to ${email}.` });
    } finally {
      setSendingCode(false);
    }
  };

  const submit = async () => {
    const email = form.email.trim();

    if (step === 'email_login') {
      if (!EMAIL_PATTERN.test(email)) {
        fail('Enter a valid email address.');
        return;
      }
      if (form.password.length === 0) {
        fail('Enter your password.');
        return;
      }
      try {
        await loginWithEmail(email, form.password);
        finish();
      } catch (error) {
        fail(describeAuthError(error, 'login'));
      }
      return;
    }

    if (step === 'signup') {
      const displayName = form.name.trim();
      if (displayName.length < 2) {
        fail('Tell us what we should call you.');
        return;
      }
      if (!EMAIL_PATTERN.test(email)) {
        fail('Enter a valid email address.');
        return;
      }
      if (form.password.length < 8) {
        fail('Password must be at least 8 characters.');
        return;
      }
      if (form.password !== form.confirmPassword) {
        fail('Passwords do not match.');
        return;
      }
      try {
        await signupWithEmail({ displayName, email, password: form.password });
      } catch (error) {
        fail(describeAuthError(error, 'signup'));
        return;
      }
      goToStep('verify_email');
      try {
        await sendCode(email);
      } catch {
        fail('Your account is created, but we could not send the code. Tap "Resend code".');
      }
      return;
    }

    if (step === 'verify_email') {
      if (!/^\d{6}$/.test(form.code)) {
        fail('Enter the six-digit code.');
        return;
      }
      try {
        await verifyEmailCode(email, form.code);
        finish();
      } catch (error) {
        fail(describeAuthError(error, 'verify'));
      }
    }
  };

  const handleSubmit = (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    void submit().finally(() => {
      setPending(false);
    });
  };

  const handleResend = () => {
    if (pending) return;
    setPending(true);
    void sendCode(form.email.trim())
      .catch(() => {
        fail('We could not send a code. Wait a moment and try again.');
      })
      .finally(() => {
        setPending(false);
      });
  };

  return (
    <div className="relative min-h-screen w-full bg-black text-white selection:bg-[#FF4400]/30 selection:text-white">
      <div className="flex min-h-screen w-full flex-col md:flex-row">
        <LoginHeroPanel headline={loginFixture.hero.headline} tagline={loginFixture.hero.tagline} />

        <section className="relative flex flex-1 items-center justify-center bg-black px-6 py-24 md:px-12 md:py-16">
          {step !== 'methods' && (
            <button
              type="button"
              onClick={() => {
                goToStep(previousStep[step]);
              }}
              aria-label="Go back"
              className="absolute left-6 top-7 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white transition-colors hover:border-[#FF4400] hover:text-[#FF4400] md:left-12"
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
            pending={pending}
            sendingCode={sendingCode}
            googlePending={googlePending}
            onGoogle={() => {
              void handleGoogle();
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
