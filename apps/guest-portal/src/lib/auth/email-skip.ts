const EMAIL_SKIP_COOKIE = 'c1rcle_guest_email_skipped';
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/** Booking is refused by the gateway until the email is verified, so it cannot be skipped there. */
export function canSkipEmail(destination: string): boolean {
  return !/^\/checkout(\/|\?|#|$)/.test(destination);
}

/** Remembers the choice for this account only; another guest on this browser is still asked. */
export function skipEmailVerification(userId: string): void {
  const secure = window.location.protocol === 'https:' ? '; secure' : '';
  document.cookie = `${EMAIL_SKIP_COOKIE}=${encodeURIComponent(userId)}; path=/; max-age=${String(ONE_YEAR_SECONDS)}; samesite=lax${secure}`;
}

/** `cookieHeader` is `document.cookie` in the browser or the request cookies on the server. */
export function hasSkippedEmail(
  cookieHeader: string,
  userId: string,
  destination: string,
): boolean {
  return (
    Boolean(userId) &&
    canSkipEmail(destination) &&
    cookieHeader.split(/;\s*/).includes(`${EMAIL_SKIP_COOKIE}=${encodeURIComponent(userId)}`)
  );
}
