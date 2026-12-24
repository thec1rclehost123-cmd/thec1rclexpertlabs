'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';

import { hasGuestSession } from '@/lib/auth/guest-auth';
import { csrfHeaders } from '@/lib/bff/csrf';

// Cookies have no change event; the session check below handles updates.
const subscribe = () => () => undefined;
const hasSignInCookie = () => Object.keys(csrfHeaders()).length > 0;
const signedOutOnServer = () => false;

/**
 * Whether the header should show the profile link. Public pages are cached, so
 * the server cannot render this; the session cookie is httpOnly, so the browser
 * asks the auth BFF. The CSRF cookie issued at sign-in gives an instant first
 * answer, and the session check then confirms or corrects it. Signing in and
 * out are full page loads, so one check per load is enough.
 */
export function useSignedIn(): boolean {
  const likelySignedIn = useSyncExternalStore(subscribe, hasSignInCookie, signedOutOnServer);
  const [confirmed, setConfirmed] = useState<boolean | null>(null);

  useEffect(() => {
    let current = true;
    hasGuestSession().then(
      (value) => {
        if (current) setConfirmed(value);
      },
      () => {
        // Server unreachable: keep the last known state.
      },
    );
    return () => {
      current = false;
    };
  }, []);

  return confirmed ?? likelySignedIn;
}
