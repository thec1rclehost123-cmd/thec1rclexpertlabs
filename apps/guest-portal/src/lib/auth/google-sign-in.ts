import type { GuestOnboardingState } from '@c1rcle/contracts/guest-onboarding';

/** Set when Google sign-in finishes; the browser then ties it to the signed-in account. */
export const GOOGLE_SIGN_IN_COOKIE = 'c1rcle_guest_google';
export const GOOGLE_SIGN_IN_PENDING = 'pending';

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/**
 * Whether this account signed in with Google in this browser. Those guests are
 * not asked for a phone number at sign-up; booking still needs a verified one.
 */
export function signedInWithGoogle(userId: string): boolean {
  if (!userId || typeof document === 'undefined') return false;
  const value = new RegExp(`(?:^|;\\s*)${GOOGLE_SIGN_IN_COOKIE}=([^;]*)`).exec(
    document.cookie,
  )?.[1];
  const owner = encodeURIComponent(userId);
  if (value === GOOGLE_SIGN_IN_PENDING) {
    // Tied to the account so another guest on this browser still verifies a phone.
    const secure = window.location.protocol === 'https:' ? '; secure' : '';
    document.cookie = `${GOOGLE_SIGN_IN_COOKIE}=${owner}; path=/; max-age=${String(ONE_YEAR_SECONDS)}; samesite=lax${secure}`;
    return true;
  }
  return value === owner;
}

/** Server-side read of the same mark; the browser ties a pending one to the account later. */
export function hasGoogleSignIn(cookieHeader: string, userId: string): boolean {
  if (!userId) return false;
  const pairs = cookieHeader.split(/;\s*/);
  return [GOOGLE_SIGN_IN_PENDING, encodeURIComponent(userId)].some((value) =>
    pairs.includes(`${GOOGLE_SIGN_IN_COOKIE}=${value}`),
  );
}

/** Sign-up is finished for a Google guest once everything except the phone is saved. */
export function completeWithoutPhone(
  state: Pick<GuestOnboardingState, 'displayName' | 'dateOfBirth' | 'tastes'>,
): boolean {
  return (
    state.displayName.trim().length >= 2 && Boolean(state.dateOfBirth) && state.tastes.length > 0
  );
}
