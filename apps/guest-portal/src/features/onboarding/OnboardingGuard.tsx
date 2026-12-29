'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';

import { useSessionStore } from '@c1rcle/auth';

import { guestDestination } from '@/lib/auth/continue-path';
import { hasSkippedEmail } from '@/lib/auth/email-skip';
import { completeWithoutPhone, signedInWithGoogle } from '@/lib/auth/google-sign-in';
import { isMobileOnlyAccount } from '@/lib/auth/mobile-account';
import { captureGuestReturnFragment, restoreGuestReturnFragment } from '@/lib/auth/return-fragment';

import styles from '../auth/components/auth.module.css';

import { readOnboarding, readOnboardingStatus } from './client';

export function OnboardingGuard({
  signedOut = false,
  children,
}: {
  /** The server found no login, so there is no account to check and the page can show at once. */
  readonly signedOut?: boolean;
  readonly children?: ReactNode;
}) {
  const session = useSessionStore();
  const pathname = usePathname();
  const router = useRouter();
  const [checked, setChecked] = useState<string | null>(null);
  const user = session.session?.user;
  const userId = user?.id ?? '';
  const mustVerifyEmail =
    user?.emailVerified === false &&
    !isMobileOnlyAccount(user) &&
    !hasSkippedEmail(document.cookie, user.id, pathname);
  const key = userId;
  const onboardingExempt = [
    '/onboarding',
    '/verify-email',
    '/login',
    '/signup',
    '/forgot-password',
    '/reset-password',
    '/auth',
  ].some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  useEffect(() => {
    if (
      !session.hydrated ||
      session.status !== 'authenticated' ||
      !userId ||
      onboardingExempt ||
      (checked === key && !mustVerifyEmail)
    )
      return;
    let active = true;
    const intent = pathname + window.location.search;
    captureGuestReturnFragment(intent);
    const next = encodeURIComponent(guestDestination(intent));
    if (mustVerifyEmail) {
      router.replace(`/verify-email?next=${next}`);
      return;
    }
    void readOnboardingStatus()
      .then(
        async (state) =>
          state.complete ||
          // Google guests are not asked for a phone number at sign-up.
          (signedInWithGoogle(userId) && completeWithoutPhone(await readOnboarding())),
      )
      .then((complete) => {
        if (!active) return;
        if (complete) {
          const restored = restoreGuestReturnFragment(intent);
          if (restored !== intent) window.history.replaceState(window.history.state, '', restored);
          setChecked(key);
        } else router.replace(`/onboarding?next=${next}`);
      })
      .catch(() => {
        if (active) router.replace(`/onboarding?next=${next}`);
      });
    return () => {
      active = false;
    };
  }, [
    pathname,
    router,
    session.hydrated,
    session.status,
    mustVerifyEmail,
    userId,
    onboardingExempt,
    checked,
    key,
  ]);
  if (
    onboardingExempt ||
    session.status === 'anonymous' ||
    (signedOut && session.status === 'unknown')
  )
    return <>{children}</>;
  if (session.status === 'authenticated' && !mustVerifyEmail && checked === key)
    return <>{children}</>;
  return (
    <p role="status" className={styles['checking']}>
      Checking your account…
    </p>
  );
}
