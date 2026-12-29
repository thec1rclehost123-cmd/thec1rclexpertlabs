import { Suspense } from 'react';

import { AuthShell } from '@/features/auth/components/AuthShell';
import { OnboardingClient } from '@/features/onboarding/OnboardingClient';
import { requireGuestSession } from '@/lib/auth/require-session';

export default async function OnboardingPage() {
  const session = await requireGuestSession('/onboarding');
  return (
    <Suspense fallback={<AuthShell title="One moment" />}>
      <OnboardingClient initialName={session.user.displayName} userId={session.user.id} />
    </Suspense>
  );
}
