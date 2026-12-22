/**
 * Single definition of the Better-Auth session cookie name and the rule for
 * forwarding it to the gateway. Shared by `server-session.ts` and the apps'
 * auth BFF proxies so the two can never drift apart.
 *
 * Framework-agnostic and free of `server-only`, so it can be imported from
 * Next.js route handlers, the proxy, and tests alike.
 */

/** Name the frontend stores the Better-Auth session cookie under. */
export const SESSION_COOKIE_NAME = 'better-auth.session_token';

/** Name a production gateway (`useSecureCookies`) reads instead. */
export const SECURE_SESSION_COOKIE_NAME = `__Secure-${SESSION_COOKIE_NAME}`;

const SESSION_COOKIE_PATTERN = /(?:^|;)\s*better-auth\.session_token=([^;]+)/;

/**
 * A production gateway reads the `__Secure-` prefixed session cookie; a
 * development gateway reads the unprefixed name. The frontend always stores
 * the unprefixed name, so when forwarding browser cookies to the gateway both
 * names are emitted with the same value — the gateway picks whichever it is
 * configured for, and the other is ignored.
 */
export function withGatewaySessionCookieName<T extends string | null | undefined>(
  cookieHeader: T,
): T | string {
  if (cookieHeader === undefined || cookieHeader === null || cookieHeader.length === 0) {
    return cookieHeader;
  }
  if (cookieHeader.includes(`${SECURE_SESSION_COOKIE_NAME}=`)) {
    return cookieHeader;
  }
  const value = SESSION_COOKIE_PATTERN.exec(cookieHeader)?.[1];
  if (value === undefined) {
    return cookieHeader;
  }
  return `${cookieHeader}; ${SECURE_SESSION_COOKIE_NAME}=${value}`;
}
