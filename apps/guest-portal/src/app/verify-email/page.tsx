import { redirect } from 'next/navigation';
import { Suspense } from 'react';

import { guestContinuePath } from '@/lib/auth/continue-path';
import { isMobileOnlyAccount } from '@/lib/auth/mobile-account';
import { requireGuestSession } from '@/lib/auth/require-session';

import { VerifyEmailClient } from './verify-email-client';

export default async function VerifyEmailPage({
  searchParams,
}: {
  readonly searchParams: Promise<{ next?: string }>;
}) {
  const session = await requireGuestSession('/verify-email');
  const params = await searchParams;
  if (session.user.emailVerified || isMobileOnlyAccount(session.user)) {
    redirect(guestContinuePath(params.next));
  }
  return (
    <Suspense fallback={null}>
      <VerifyEmailClient email={session.user.email} userId={session.user.id} />
    </Suspense>
  );
}
