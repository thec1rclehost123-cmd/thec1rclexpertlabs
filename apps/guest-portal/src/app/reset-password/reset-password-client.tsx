'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, type SyntheticEvent } from 'react';

import { isApiClientError } from '@c1rcle/api-client';
import { resetPassword } from '@c1rcle/auth';

import styles from '@/features/auth/components/auth.module.css';
import { AuthField } from '@/features/auth/components/AuthField';
import { AuthShell } from '@/features/auth/components/AuthShell';

export function ResetPasswordClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // The one-time token lives only in this ref: captured once, then stripped
  // from the URL so it cannot leak via history, Referer or screenshots.
  const tokenRef = useRef<string | null>(null);
  const [hasToken, setHasToken] = useState<boolean | null>(null);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState<{
    on: 'password' | 'confirm' | 'link' | null;
    message: string;
  } | null>(null);
  const passwordInput = useRef<HTMLInputElement>(null);
  const confirmInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (tokenRef.current === null) {
      const token = searchParams.get('token');
      if (token !== null && token.length > 0) {
        tokenRef.current = token;
        router.replace('/reset-password');
      }
      setHasToken(tokenRef.current !== null);
    }
  }, [router, searchParams]);

  const handleSubmit = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending || tokenRef.current === null) return;
    if (password.length < 8) {
      setError({ on: 'password', message: 'Your password needs at least 8 characters.' });
      passwordInput.current?.focus();
      return;
    }
    if (password !== confirm) {
      setError({ on: 'confirm', message: 'The two passwords don’t match.' });
      confirmInput.current?.focus();
      return;
    }
    setError(null);
    setPending(true);
    try {
      await resetPassword({ token: tokenRef.current, newPassword: password });
      tokenRef.current = null;
      setDone(true);
    } catch (caught) {
      if (isApiClientError(caught) && caught.status === 429) {
        setError({ on: null, message: 'Too many attempts. Please wait a minute and try again.' });
      } else if (!isApiClientError(caught) || caught.status === undefined || caught.status >= 500) {
        setError({
          on: null,
          message: 'We couldn’t save your password right now. Please try again shortly.',
        });
      } else {
        setError({
          on: 'link',
          message: 'This reset link is invalid or has expired. Get a new one below.',
        });
      }
    } finally {
      setPending(false);
    }
  };

  if (done) {
    return (
      <AuthShell
        title="Password changed"
        focusTitle
        text={<span role="status">Your new password is saved.</span>}
      >
        <Link href="/login" className={styles['go']}>
          Go to log in
        </Link>
      </AuthShell>
    );
  }

  if (hasToken === false) {
    return (
      <AuthShell
        title="This link won’t work"
        text={<span role="alert">Part of the reset link is missing. Get a new one.</span>}
      >
        <Link href="/forgot-password" className={styles['go']}>
          Send a new link
        </Link>
        <div className={styles['links']}>
          <Link href="/login" className={styles['link']}>
            Back to log in
          </Link>
        </div>
      </AuthShell>
    );
  }

  const describedBy = (field: 'password' | 'confirm') =>
    error?.on === field ? 'reset-error' : undefined;
  return (
    <AuthShell title="New password" text="Use one you don’t use anywhere else.">
      <form
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
        noValidate
      >
        <AuthField
          ref={passwordInput}
          id="reset-password"
          label="New password, 8+ characters"
          first
          type={visible ? 'text' : 'password'}
          onToggleVisible={() => {
            setVisible(!visible);
          }}
          autoComplete="new-password"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="next"
          required
          bad={error?.on === 'password'}
          aria-describedby={describedBy('password')}
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setError(null);
          }}
        />
        <AuthField
          ref={confirmInput}
          id="reset-confirm"
          label="Type it again"
          type={visible ? 'text' : 'password'}
          autoComplete="new-password"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="go"
          required
          bad={error?.on === 'confirm'}
          aria-describedby={describedBy('confirm')}
          value={confirm}
          onChange={(event) => {
            setConfirm(event.target.value);
            setError(null);
          }}
        />
        {error !== null && (
          <p id="reset-error" role="alert" className={styles['error']}>
            {error.message}
          </p>
        )}
        <button type="submit" className={styles['go']} aria-disabled={pending || hasToken === null}>
          {pending ? 'Saving…' : 'Save password'}
        </button>
      </form>
      {error?.on === 'link' && (
        <div className={styles['links']}>
          <Link href="/forgot-password" className={styles['link']}>
            Send a new link
          </Link>
        </div>
      )}
    </AuthShell>
  );
}
