'use client';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { useSessionStore } from '@c1rcle/auth';

import account from '@/features/profile/components/Account.module.css';
import { AccountPage } from '@/features/profile/components/AccountPage';

/** Mounted only after the existing protected-route OnboardingGuard permits it. */
export function SavedEventReturn({ destination }: { destination: string }) {
  const router = useRouter();
  const { hydrated, status } = useSessionStore();
  useEffect(() => {
    if (hydrated && status === 'authenticated') router.replace(destination);
  }, [destination, router, hydrated, status]);
  return (
    <AccountPage>
      <p role="status" className={account['note']}>
        Taking you back to your event…
      </p>
    </AccountPage>
  );
}
