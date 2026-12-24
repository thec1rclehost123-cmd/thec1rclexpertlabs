'use client';

import Link from 'next/link';
import React from 'react';

import { PhoneStep } from './PhoneStep';

import type {
  AuthStep,
  CountryOption,
  LoginFieldErrors,
  LoginFormState,
  LoginStatusState,
  SignupMethod,
} from '../types/login.types';

interface LoginFormCardProps {
  step: AuthStep;
  form: LoginFormState;
  status: LoginStatusState;
  /** Inline, per-field errors (registration). */
  fieldErrors?: LoginFieldErrors;
  pending: boolean;
  /** True while a code is being (re)sent, so the button does not claim to verify. */
  sendingCode: boolean;
  /** Code steps: a code was sent for the current email or number. */
  codeSent: boolean;
  countries: CountryOption[];
  /** Registration: the one channel (email or mobile) the guest signs up with. */
  signupMethod: SignupMethod;
  onSignupMethodChange: (method: SignupMethod) => void;
  /** Registration: seconds until "Resend code" is allowed again (0 = now). */
  resendSeconds?: number;
  /** Code steps: go back to editing the email or number. */
  onChangeTarget: () => void;
  /** Which social sign-in is redirecting, if any. */
  socialPending: 'google' | 'apple' | null;
  onGoogle: () => void;
  onApple: () => void;
  onStep: (step: AuthStep) => void;
  onFormChange: (field: keyof LoginFormState, value: string) => void;
  onSubmit: (event: React.SyntheticEvent<HTMLFormElement>) => void;
  onResendCode: () => void;
}

const headings: Record<
  AuthStep,
  { eyebrow: string; title: string; accent: string; subtitle: string }
> = {
  methods: {
    eyebrow: 'MEMBER ACCESS',
    title: 'STEP INTO',
    accent: 'THE C1RCLE.',
    subtitle: 'Choose how you want to continue.',
  },
  signup: {
    eyebrow: 'CREATE ACCOUNT',
    title: 'JOIN',
    accent: 'THE C1RCLE.',
    subtitle: 'Create your member account. No password needed.',
  },
  email_code_login: {
    eyebrow: 'SIGN IN',
    title: 'SIGN IN WITH',
    accent: 'A CODE.',
    subtitle: 'We will email you a six-digit code. No password needed.',
  },
  phone_code_login: {
    eyebrow: 'SIGN IN',
    title: 'SIGN IN WITH',
    accent: 'YOUR PHONE.',
    subtitle: 'We will text you a six-digit code. No password needed.',
  },
  verify_phone: {
    eyebrow: 'VERIFY PHONE',
    title: 'ADD YOUR',
    accent: 'MOBILE.',
    subtitle: 'A one-time check. You will keep signing in with your email.',
  },
};

function submitLabel(
  step: Exclude<AuthStep, 'methods'>,
  codeSent: boolean,
): [idle: string, busy: string] {
  switch (step) {
    case 'email_code_login':
      return codeSent ? ['SIGN IN', 'SIGNING IN…'] : ['EMAIL ME A CODE', 'SENDING CODE…'];
    case 'phone_code_login':
      return codeSent ? ['SIGN IN', 'SIGNING IN…'] : ['TEXT ME A CODE', 'SENDING CODE…'];
    case 'signup':
      return codeSent ? ['CREATE ACCOUNT', 'CREATING ACCOUNT…'] : ['SEND CODE', 'SENDING CODE…'];
    case 'verify_phone':
      return codeSent ? ['VERIFY PHONE', 'VERIFYING…'] : ['SEND CODE', 'SENDING CODE…'];
  }
}

const labelClass = 'block text-[10px] font-black uppercase tracking-[0.25em] text-white/65';
const inputClass =
  'w-full rounded-2xl border bg-white/[0.04] px-5 py-4 text-sm font-bold tracking-wide text-white placeholder:text-white/25 focus:outline-none disabled:opacity-60';
const linkButtonClass =
  'text-[10px] font-black uppercase tracking-[0.2em] text-white/55 underline-offset-4 transition-colors hover:text-[#FF4400] hover:underline disabled:opacity-40 disabled:hover:text-white/55 disabled:hover:no-underline';
const fieldErrorClass = 'text-[10px] font-bold uppercase tracking-[0.14em] text-red-300';

function borderClass(error: string | undefined): string {
  return error
    ? 'border-red-500/50 focus:border-red-400'
    : 'border-white/10 focus:border-[#FF4400]/60';
}

function CodeInput({
  id,
  sentTo,
  value,
  error,
  disabled,
  onChange,
}: {
  id: string;
  sentTo: string;
  value: string;
  error?: string | undefined;
  disabled?: boolean;
  onChange: (value: string) => void;
}) {
  const errorId = `${id}-error`;
  return (
    <div className="space-y-3">
      <label htmlFor={id} className={labelClass}>
        Verification code
      </label>
      <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">
        Sent to <span className="break-all normal-case text-white">{sentTo}</span>
      </p>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]*"
        value={value}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        onChange={(event) => {
          // No `maxLength`: it would truncate a pasted "123 456" before the
          // non-digits are stripped. Strip first, then keep six digits.
          onChange(event.target.value.replace(/\D/g, '').slice(0, 6));
        }}
        placeholder="••••••"
        className={`w-full rounded-2xl border bg-white/[0.04] px-5 py-4 text-center font-mono text-xl font-black tracking-[0.5em] text-white placeholder:text-white/20 focus:outline-none disabled:opacity-60 ${borderClass(error)}`}
      />
      {error && (
        <p id={errorId} role="alert" className={fieldErrorClass}>
          {error}
        </p>
      )}
    </div>
  );
}

function GoogleMark() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.31v2.77h3.56c2.08-1.92 3.28-4.74 3.28-8.09Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.77c-.99.66-2.24 1.06-3.72 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.1A6.62 6.62 0 0 1 5.49 12c0-.73.13-1.43.35-2.1V7.08H2.18A11 11 0 0 0 1 12c0 1.78.43 3.45 1.18 4.94l3.66-2.84Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A10.6 10.6 0 0 0 12 1a11 11 0 0 0-9.82 6.07l3.66 2.84A6.56 6.56 0 0 1 12 5.38Z"
      />
    </svg>
  );
}

/** Apple logo, filled with the button's text colour (Apple sign-in guidelines). */
function AppleMark() {
  return (
    <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43Zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45Z" />
    </svg>
  );
}

function MailMark() {
  return (
    <svg
      className="h-5 w-5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
        d="M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Zm0 1 8 6 8-6"
      />
    </svg>
  );
}

function PhoneMark() {
  return (
    <svg
      className="h-5 w-5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
        d="M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Zm3 15h2"
      />
    </svg>
  );
}

function StatusMessage({
  status,
  onSignIn,
  onUseEmail,
}: {
  status: LoginStatusState;
  onSignIn?: () => void;
  onUseEmail?: () => void;
}) {
  if (!status.message) return null;
  const actionClass =
    'ml-1 font-black text-white underline underline-offset-4 hover:text-[#FF4400]';
  return (
    <div
      role={status.type === 'error' ? 'alert' : 'status'}
      className={`rounded-xl border px-4 py-3 text-[10px] font-bold uppercase leading-5 tracking-[0.14em] ${
        status.type === 'error'
          ? 'border-red-500/30 bg-red-500/10 text-red-300'
          : 'border-[#FF4400]/25 bg-[#FF4400]/[0.08] text-[#FF8A5C]'
      }`}
    >
      {status.message}
      {status.signInInstead && onSignIn && (
        <button type="button" onClick={onSignIn} className={actionClass}>
          Sign in instead
        </button>
      )}
      {status.useEmailInstead && onUseEmail && (
        <button type="button" onClick={onUseEmail} className={actionClass}>
          Use email instead
        </button>
      )}
    </div>
  );
}

function Field({
  id,
  label,
  type = 'text',
  value,
  autoComplete,
  placeholder,
  error,
  onChange,
  ...rest
}: {
  id: string;
  label: string;
  type?: string;
  value: string;
  autoComplete: string;
  placeholder?: string;
  error?: string | undefined;
  onChange: (value: string) => void;
} & Pick<
  React.InputHTMLAttributes<HTMLInputElement>,
  'inputMode' | 'maxLength' | 'minLength' | 'disabled'
>) {
  const errorId = `${id}-error`;
  return (
    <div className="space-y-2">
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <input
        id={id}
        type={type}
        required
        autoComplete={autoComplete}
        value={value}
        placeholder={placeholder}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        className={`${inputClass} ${borderClass(error)}`}
        {...rest}
      />
      {error && (
        <p id={errorId} className={fieldErrorClass}>
          {error}
        </p>
      )}
    </div>
  );
}

function SignupMethodToggle({
  value,
  disabled,
  onChange,
}: {
  value: SignupMethod;
  disabled: boolean;
  onChange: (method: SignupMethod) => void;
}) {
  const options: { value: SignupMethod; label: string }[] = [
    { value: 'email', label: 'Email' },
    { value: 'phone', label: 'Mobile' },
  ];
  return (
    <fieldset className="space-y-2" disabled={disabled}>
      <legend className={`${labelClass} mb-2`}>Sign up with</legend>
      <div className="grid grid-cols-2 gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-1">
        {options.map((option) => (
          <label
            key={option.value}
            className={`flex h-11 cursor-pointer items-center justify-center rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#FF4400]/60 ${
              value === option.value ? 'bg-[#FF4400] text-white' : 'text-white/55 hover:text-white'
            }`}
          >
            <input
              type="radio"
              name="signup-method"
              value={option.value}
              checked={value === option.value}
              onChange={() => {
                onChange(option.value);
              }}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function LoginFormCard({
  step,
  form,
  status,
  fieldErrors = {},
  pending,
  sendingCode,
  codeSent,
  countries,
  signupMethod,
  onSignupMethodChange,
  resendSeconds = 0,
  onChangeTarget,
  socialPending,
  onGoogle,
  onApple,
  onStep,
  onFormChange,
  onSubmit,
  onResendCode,
}: LoginFormCardProps) {
  const heading = headings[step];
  const dialCode = countries.find((c) => c.code === form.country)?.dialCode ?? '';
  const phoneLabel = `${dialCode} ${form.phone}`.trim();
  const goToSignIn = () => {
    onStep('email_code_login');
  };
  /** From registration: sign in with the channel the guest was registering with. */
  const goToSignInInstead = () => {
    onStep(signupMethod === 'phone' ? 'phone_code_login' : 'email_code_login');
  };
  const isPhoneStep = step === 'verify_phone' || step === 'phone_code_login';
  const isLoginStep = step === 'email_code_login' || step === 'phone_code_login';

  return (
    <div className="w-full max-w-[460px] space-y-6">
      <div className="text-left">
        <p className="mb-2 text-[10px] font-black uppercase tracking-[0.4em] text-[#FF4400]">
          {heading.eyebrow}
        </p>
        <h1
          aria-label={`${heading.title} ${heading.accent}`}
          className="text-4xl font-black uppercase leading-[0.92] tracking-[-0.055em] text-white sm:text-5xl"
        >
          {heading.title}
          <br />
          <span className="text-[#FF4400]">{heading.accent}</span>
        </h1>
        <p className="mt-3 text-sm leading-6 text-white/50">{heading.subtitle}</p>
      </div>

      <div className="relative overflow-hidden rounded-[32px] border border-white/10 bg-[#080808]/90 p-6 shadow-[0_32px_80px_-20px_rgba(0,0,0,0.95)] backdrop-blur-2xl sm:p-9">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />

        {step === 'methods' ? (
          <div className="space-y-4">
            <button
              type="button"
              onClick={onGoogle}
              disabled={socialPending !== null}
              className="flex h-14 w-full items-center justify-center gap-3 rounded-2xl bg-white text-xs font-black uppercase tracking-[0.18em] text-black transition-transform hover:-translate-y-0.5 disabled:opacity-60 disabled:hover:translate-y-0"
            >
              <GoogleMark />
              {socialPending === 'google' ? 'Connecting…' : 'Continue with Google'}
            </button>
            {/* Apple's guidelines: white button on a dark background, Apple logo,
                "Continue with Apple" in title case and the system font. */}
            <button
              type="button"
              onClick={onApple}
              disabled={socialPending !== null}
              className="flex h-14 w-full items-center justify-center gap-2.5 rounded-2xl bg-white font-[family-name:-apple-system,BlinkMacSystemFont,system-ui,sans-serif] text-[17px] font-semibold normal-case tracking-normal text-black transition-transform hover:-translate-y-0.5 disabled:opacity-60 disabled:hover:translate-y-0"
            >
              <AppleMark />
              {socialPending === 'apple' ? 'Connecting…' : 'Continue with Apple'}
            </button>
            <button
              type="button"
              onClick={goToSignIn}
              className="flex h-14 w-full items-center justify-center gap-3 rounded-2xl border border-white/15 bg-white/[0.04] text-xs font-black uppercase tracking-[0.18em] text-white transition-colors hover:border-[#FF4400]/60 hover:bg-[#FF4400]/10"
            >
              <MailMark />
              Continue with email
            </button>
            <button
              type="button"
              onClick={() => {
                onStep('phone_code_login');
              }}
              className="flex h-14 w-full items-center justify-center gap-3 rounded-2xl border border-white/15 bg-white/[0.04] text-xs font-black uppercase tracking-[0.18em] text-white transition-colors hover:border-[#FF4400]/60 hover:bg-[#FF4400]/10"
            >
              <PhoneMark />
              Continue with phone number
            </button>
            <StatusMessage status={status} />
            <p className="pt-1 text-center text-[10px] font-bold uppercase tracking-[0.18em] text-white/45">
              New here?{' '}
              <button
                type="button"
                onClick={() => {
                  onStep('signup');
                }}
                className="font-black text-white underline-offset-4 hover:text-[#FF4400] hover:underline"
              >
                Create an account
              </button>
            </p>
            <div className="flex items-center gap-3 py-3">
              <div className="h-px flex-1 bg-white/10" />
              <span className="text-[9px] font-black uppercase tracking-[0.25em] text-white/30">
                OR
              </span>
              <div className="h-px flex-1 bg-white/10" />
            </div>
            <Link
              href="/explore"
              className="flex h-12 w-full items-center justify-center text-[10px] font-black uppercase tracking-[0.22em] text-white/55 transition-colors hover:text-[#FF4400]"
            >
              Explore as guest →
            </Link>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-5" noValidate aria-busy={pending}>
            {step === 'signup' && !codeSent && (
              <>
                <SignupMethodToggle
                  value={signupMethod}
                  disabled={pending}
                  onChange={onSignupMethodChange}
                />
                <Field
                  id="signup-name"
                  label="Name"
                  autoComplete="name"
                  value={form.name}
                  maxLength={200}
                  disabled={pending}
                  error={fieldErrors.name}
                  placeholder="What should we call you?"
                  onChange={(value) => {
                    onFormChange('name', value);
                  }}
                />
                {signupMethod === 'email' ? (
                  <Field
                    id="auth-email"
                    label="Email address"
                    type="email"
                    autoComplete="email"
                    value={form.email}
                    disabled={pending}
                    error={fieldErrors.email}
                    placeholder="you@example.com"
                    onChange={(value) => {
                      onFormChange('email', value);
                    }}
                  />
                ) : (
                  <PhoneStep
                    countries={countries}
                    selectedCountry={form.country}
                    phone={form.phone}
                    disabled={pending}
                    {...(fieldErrors.phone ? { error: fieldErrors.phone } : {})}
                    onCountryChange={(value) => {
                      onFormChange('country', value);
                    }}
                    onPhoneChange={(value) => {
                      onFormChange('phone', value);
                    }}
                  />
                )}
              </>
            )}

            {step === 'signup' && codeSent && (
              <CodeInput
                id="signup-code"
                sentTo={signupMethod === 'phone' ? phoneLabel : form.email}
                value={form.code}
                error={fieldErrors.code}
                disabled={pending}
                onChange={(value) => {
                  onFormChange('code', value);
                }}
              />
            )}

            {step === 'email_code_login' && (
              <Field
                id="auth-email"
                label="Email address"
                type="email"
                autoComplete="email"
                value={form.email}
                disabled={pending}
                placeholder="you@example.com"
                onChange={(value) => {
                  onFormChange('email', value);
                }}
              />
            )}

            {step === 'email_code_login' && codeSent && (
              <CodeInput
                id="login-code"
                sentTo={form.email}
                value={form.code}
                disabled={pending}
                onChange={(value) => {
                  onFormChange('code', value);
                }}
              />
            )}

            {isPhoneStep && !codeSent && (
              <PhoneStep
                countries={countries}
                selectedCountry={form.country}
                phone={form.phone}
                disabled={pending}
                onCountryChange={(value) => {
                  onFormChange('country', value);
                }}
                onPhoneChange={(value) => {
                  onFormChange('phone', value);
                }}
              />
            )}

            {isPhoneStep && codeSent && (
              <CodeInput
                id="phone-code"
                sentTo={phoneLabel}
                value={form.code}
                disabled={pending}
                onChange={(value) => {
                  onFormChange('code', value);
                }}
              />
            )}

            <StatusMessage
              status={status}
              onSignIn={goToSignInInstead}
              onUseEmail={() => {
                onSignupMethodChange('email');
              }}
            />

            <button
              type="submit"
              disabled={pending}
              className="flex h-14 w-full items-center justify-center rounded-2xl bg-[#FF4400] text-xs font-black uppercase tracking-[0.22em] text-white transition-colors hover:bg-[#ff5b1f] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {sendingCode ? 'SENDING CODE…' : submitLabel(step, codeSent)[pending ? 1 : 0]}
            </button>

            <div className="flex flex-col items-center gap-3 pt-1">
              {isLoginStep && !codeSent && (
                <button
                  type="button"
                  onClick={() => {
                    onStep('signup');
                  }}
                  className={linkButtonClass}
                >
                  New here? Create an account
                </button>
              )}
              {(isLoginStep || step === 'verify_phone') && codeSent && (
                <button
                  type="button"
                  disabled={pending}
                  onClick={onResendCode}
                  className={linkButtonClass}
                >
                  Resend code
                </button>
              )}
              {step === 'signup' && codeSent && (
                <button
                  type="button"
                  disabled={pending || resendSeconds > 0}
                  onClick={onResendCode}
                  className={linkButtonClass}
                >
                  {resendSeconds > 0 ? `Resend code in ${String(resendSeconds)}s` : 'Resend code'}
                </button>
              )}
              {step === 'signup' && codeSent && (
                <button
                  type="button"
                  disabled={pending}
                  onClick={onChangeTarget}
                  className={linkButtonClass}
                >
                  {signupMethod === 'phone' ? 'Change number' : 'Change email'}
                </button>
              )}
              {isPhoneStep && codeSent && (
                <button type="button" onClick={onChangeTarget} className={linkButtonClass}>
                  Change number
                </button>
              )}
              {step === 'signup' && (
                <button type="button" onClick={goToSignInInstead} className={linkButtonClass}>
                  Already have an account? Sign in
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
