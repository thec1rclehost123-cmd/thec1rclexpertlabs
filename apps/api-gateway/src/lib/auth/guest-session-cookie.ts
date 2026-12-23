/**
 * Browsers cap cookie lifetime at 400 days.
 *
 * Better Auth extends an active session in the database, but the guest panel
 * reads sessions server-side and cannot pass a renewed cookie to the browser.
 * With the default 7-day cookie an active guest was signed out 7 days after
 * login. The cookie only carries the signed token: the database row still
 * decides validity, so a session unused for 7 days expires as before.
 */
export const GUEST_SESSION_COOKIE_MAX_AGE_SECONDS = 400 * 24 * 60 * 60;

const SESSION_COOKIE = /^(?:__Secure-)?better-auth\.session_token=/;

/** Lengthens a live session `Set-Cookie`; every other cookie (and a clear) is unchanged. */
export function extendGuestSessionCookie(cookie: string): string {
  if (!SESSION_COOKIE.test(cookie)) return cookie;
  return cookie.replace(
    /;\s*Max-Age=[1-9]\d*/i,
    `; Max-Age=${GUEST_SESSION_COOKIE_MAX_AGE_SECONDS}`,
  );
}

export function isSessionCookie(cookie: string): boolean {
  return SESSION_COOKIE.test(cookie);
}
