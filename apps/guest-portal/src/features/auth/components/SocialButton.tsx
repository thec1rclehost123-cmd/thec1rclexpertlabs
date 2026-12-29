'use client';

import { useState, type ReactNode } from 'react';
import { z } from 'zod';

import { createApiClient } from '@c1rcle/api-client';

import { captureGuestReturnFragment } from '@/lib/auth/return-fragment';
import { SOCIAL_PROVIDER_ORIGINS, type SocialProvider } from '@/lib/auth/social-providers';

import styles from './auth.module.css';

export function SocialButton({
  provider,
  name,
  logo,
  next,
}: {
  readonly provider: SocialProvider;
  readonly name: string;
  readonly logo: ReactNode;
  readonly next: string;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  async function start() {
    if (pending) return;
    captureGuestReturnFragment(next);
    setPending(true);
    setError(false);
    try {
      const body = await createApiClient({ baseUrl: window.location.origin }).post({
        path: `/api/auth/${provider}`,
        body: { next },
        schema: z.object({ url: z.string() }),
      });
      if (new URL(body.url).origin !== SOCIAL_PROVIDER_ORIGINS[provider])
        throw new Error('Unavailable');
      window.location.assign(body.url);
    } catch {
      setError(true);
      setPending(false);
    }
  }
  return (
    <div className={styles['social']}>
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          void start();
        }}
        className={styles['socialButton']}
      >
        {logo}
        {pending ? 'Connecting…' : `Continue with ${name}`}
      </button>
      {error && (
        <p role="alert" className={styles['error']}>
          {name} log-in isn’t working right now. Try again or use your email.
        </p>
      )}
    </div>
  );
}
