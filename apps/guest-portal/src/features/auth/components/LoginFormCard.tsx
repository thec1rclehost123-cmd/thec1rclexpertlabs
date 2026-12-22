'use client';

import Link from 'next/link';
import React from 'react';

import type { AuthStep, LoginFormState, LoginStatusState } from '../types/login.types';

interface LoginFormCardProps {
  step: AuthStep;
  form: LoginFormState;
  status: LoginStatusState;
  pending: boolean;
  /** True while an email code is being (re)sent, so the button does not claim to verify. */
  sendingCode: boolean;
  googlePending: boolean;
  onGoogle: () => void;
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
  email_login: {
    eyebrow: 'SIGN IN',
    title: 'WELCOME',
    accent: 'BACK.',
    subtitle: 'Sign in with your email and password.',
  },
  signup: {
    eyebrow: 'CREATE ACCOUNT',
    title: 'JOIN',
    accent: 'THE C1RCLE.',
    subtitle: 'Create your member account.',
  },
  verify_email: {
    eyebrow: 'VERIFY EMAIL',
    title: 'ENTER YOUR',
    accent: 'CODE.',
    subtitle: 'We sent a six-digit code to your email.',
  },
};

const submitLabels: Record<Exclude<AuthStep, 'methods'>, [idle: string, busy: string]> = {
  email_login: ['SIGN IN', 'SIGNING IN…'],
  signup: ['CREATE ACCOUNT', 'CREATING ACCOUNT…'],
  verify_email: ['VERIFY EMAIL', 'VERIFYING…'],
};

const labelClass = 'block text-[10px] font-black uppercase tracking-[0.25em] text-white/65';
const inputClass =
  'w-full rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-4 text-sm font-bold tracking-wide text-white placeholder:text-white/25 focus:border-[#FF4400]/60 focus:outline-none';
const linkButtonClass =
  'text-[10px] font-black uppercase tracking-[0.2em] text-white/55 underline-offset-4 transition-colors hover:text-[#FF4400] hover:underline disabled:opacity-40';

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

function StatusMessage({ status }: { status: LoginStatusState }) {
  if (!status.message) return null;
  return (
    <p
      role={status.type === 'error' ? 'alert' : 'status'}
      className={`rounded-xl border px-4 py-3 text-[10px] font-bold uppercase leading-5 tracking-[0.14em] ${
        status.type === 'error'
          ? 'border-red-500/30 bg-red-500/10 text-red-300'
          : 'border-[#FF4400]/25 bg-[#FF4400]/[0.08] text-[#FF8A5C]'
      }`}
    >
      {status.message}
    </p>
  );
}

function Field({
  id,
  label,
  type = 'text',
  value,
  autoComplete,
  placeholder,
  onChange,
  ...rest
}: {
  id: string;
  label: string;
  type?: string;
  value: string;
  autoComplete: string;
  placeholder?: string;
  onChange: (value: string) => void;
} & Pick<React.InputHTMLAttributes<HTMLInputElement>, 'inputMode' | 'maxLength' | 'minLength'>) {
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
        onChange={(event) => {
          onChange(event.target.value);
        }}
        className={inputClass}
        {...rest}
      />
    </div>
  );
}

export function LoginFormCard({
  step,
  form,
  status,
  pending,
  sendingCode,
  googlePending,
  onGoogle,
  onStep,
  onFormChange,
  onSubmit,
  onResendCode,
}: LoginFormCardProps) {
  const heading = headings[step];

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

      <div className="relative overflow-hidden rounded-[32px] border border-white/10 bg-[#080808]/90 p-7 shadow-[0_32px_80px_-20px_rgba(0,0,0,0.95)] backdrop-blur-2xl sm:p-9">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />

        {step === 'methods' ? (
          <div className="space-y-4">
            <button
              type="button"
              onClick={onGoogle}
              disabled={googlePending}
              className="flex h-14 w-full items-center justify-center gap-3 rounded-2xl bg-white text-xs font-black uppercase tracking-[0.18em] text-black transition-transform hover:-translate-y-0.5 disabled:opacity-60"
            >
              <GoogleMark />
              {googlePending ? 'Connecting…' : 'Continue with Google'}
            </button>
            <button
              type="button"
              onClick={() => {
                onStep('email_login');
              }}
              className="flex h-14 w-full items-center justify-center gap-3 rounded-2xl border border-white/15 bg-white/[0.04] text-xs font-black uppercase tracking-[0.18em] text-white transition-colors hover:border-[#FF4400]/60 hover:bg-[#FF4400]/10"
            >
              <MailMark />
              Continue with email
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
          <form onSubmit={onSubmit} className="space-y-5" noValidate>
            {step === 'signup' && (
              <Field
                id="signup-name"
                label="Name"
                autoComplete="name"
                value={form.name}
                maxLength={200}
                placeholder="What should we call you?"
                onChange={(value) => {
                  onFormChange('name', value);
                }}
              />
            )}

            {(step === 'email_login' || step === 'signup') && (
              <>
                <Field
                  id="auth-email"
                  label="Email address"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  placeholder="you@example.com"
                  onChange={(value) => {
                    onFormChange('email', value);
                  }}
                />
                <Field
                  id="auth-password"
                  label="Password"
                  type="password"
                  autoComplete={step === 'signup' ? 'new-password' : 'current-password'}
                  value={form.password}
                  maxLength={128}
                  {...(step === 'signup' ? { minLength: 8 } : {})}
                  onChange={(value) => {
                    onFormChange('password', value);
                  }}
                />
              </>
            )}

            {step === 'signup' && (
              <>
                <Field
                  id="auth-confirm-password"
                  label="Confirm password"
                  type="password"
                  autoComplete="new-password"
                  value={form.confirmPassword}
                  maxLength={128}
                  onChange={(value) => {
                    onFormChange('confirmPassword', value);
                  }}
                />
                <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-white/35">
                  At least 8 characters.
                </p>
              </>
            )}

            {step === 'verify_email' && (
              <div className="space-y-3">
                <label htmlFor="email-code" className={labelClass}>
                  Verification code
                </label>
                <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">
                  Sent to <span className="normal-case text-white">{form.email}</span>
                </p>
                <input
                  id="email-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={form.code}
                  onChange={(event) => {
                    onFormChange('code', event.target.value.replace(/\D/g, ''));
                  }}
                  placeholder="••••••"
                  className="w-full rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-4 text-center font-mono text-xl font-black tracking-[0.5em] text-white placeholder:text-white/20 focus:border-[#FF4400]/50 focus:outline-none"
                />
              </div>
            )}

            <StatusMessage status={status} />

            <button
              type="submit"
              disabled={pending}
              className="flex h-14 w-full items-center justify-center rounded-2xl bg-[#FF4400] text-xs font-black uppercase tracking-[0.22em] text-white transition-colors hover:bg-[#ff5b1f] disabled:opacity-60"
            >
              {sendingCode ? 'SENDING CODE…' : submitLabels[step][pending ? 1 : 0]}
            </button>

            <div className="flex flex-col items-center gap-3 pt-1">
              {step === 'email_login' && (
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
              {step === 'signup' && (
                <button
                  type="button"
                  onClick={() => {
                    onStep('email_login');
                  }}
                  className={linkButtonClass}
                >
                  Already have an account? Sign in
                </button>
              )}
              {step === 'verify_email' && (
                <button
                  type="button"
                  disabled={pending}
                  onClick={onResendCode}
                  className={linkButtonClass}
                >
                  Resend code
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
