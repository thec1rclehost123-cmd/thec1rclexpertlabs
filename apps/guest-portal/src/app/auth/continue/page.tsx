import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

import { guestOnboardingStateSchema } from '@c1rcle/contracts/guest-onboarding';

import { guestDestination } from '@/lib/auth/continue-path';
import { hasSkippedEmail } from '@/lib/auth/email-skip';
import { completeWithoutPhone, hasGoogleSignIn } from '@/lib/auth/google-sign-in';
import { isMobileOnlyAccount } from '@/lib/auth/mobile-account';
import { requireGuestSession } from '@/lib/auth/require-session';
import { forwardToGateway } from '@/lib/bff/auth-proxy';

export default async function ContinueGuest({
  searchParams,
}: {
  readonly searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const next = guestDestination(params.next);
  const session = await requireGuestSession(`/auth/continue?next=${encodeURIComponent(next)}`);
  const cookieHeader = (await cookies()).toString();
  if (
    !session.user.emailVerified &&
    !isMobileOnlyAccount(session.user) &&
    !hasSkippedEmail(cookieHeader, session.user.id, next)
  )
    redirect(`/verify-email?next=${encodeURIComponent(next)}`);
  let complete = false;
  try {
    const response = await forwardToGateway('/api/v2/profile/onboarding', {
      method: 'GET',
      cookie: cookieHeader,
    });
    if (response.ok) {
      const state = guestOnboardingStateSchema.parse(await response.json());
      // Google guests are not asked for a phone number at sign-up.
      complete =
        state.complete ||
        (hasGoogleSignIn(cookieHeader, session.user.id) && completeWithoutPhone(state));
    }
  } catch {
    /* Onboarding renders a retry state rather than bypassing required progress. */
  }
  redirect(complete ? next : `/onboarding?next=${encodeURIComponent(next)}`);
}
