/**
 * App Bouncer — edge auth redirect + per-request CSP nonce.
 *
 * UX redirect only — real auth is per-request at the gateway.
 *
 * This proxy is a fast UX redirect, NOT a security boundary: the edge cannot
 * validate the httpOnly session cookie (it has no secret), so it only checks
 * cookie *presence*. A visitor landing on a gated path with no cookie is sent
 * to `/login?next=<path>` for a smooth experience; real enforcement — a `401`
 * / `403` — happens per request at the backend gateway, which re-validates the
 * session for every call.
 *
 * The proxy also mints a fresh nonce per request and stamps the
 * `Content-Security-Policy` header with the spec §11.3 directives (Next 16
 * nonce pattern). Nonces require dynamic rendering: a fresh nonce is generated
 * on every render, so static optimisation, ISR and PPR are disabled app-wide.
 *
 * `/onboard` is intentionally NOT in the redirect list: the wizard is the
 * signup entry point and must render anonymously at its ROLE step (inline
 * signup happens at AUTH). Authentication is still enforced per request — the
 * gateway re-validates the session for every onboarding BFF call, and the
 * wizard itself routes unauthenticated users at DETAILS+ to `/login`.
 */

import { NextResponse } from 'next/server';

import { getClientEnv } from '@c1rcle/config';

import type { NextRequest } from 'next/server';

/**
 * Better Auth's httpOnly session cookie, re-scoped to the frontend origin by
 * the auth BFF (`src/lib/bff/auth-proxy.ts`). The BFF always stores the
 * unprefixed name, but the production gateway's `__Secure-` variant is also
 * honoured defensively. Absence of both is the only signal the edge can read;
 * the gateway re-validates at every call.
 */
const SESSION_COOKIE = 'better-auth.session_token';
const SECURE_SESSION_COOKIE = '__Secure-better-auth.session_token';

/**
 * Paths that demand a session. Host/path-char gating is done in the handler.
 *
 * `/onboard` is deliberately NOT here: it is the public application wizard
 * for prospective partners who have no account yet — its own `email_verify`
 * step calls `signup()` to create the session mid-flow. Gating the page
 * itself would make it impossible for a new applicant to ever reach it.
 */
const AUTH_GATED_PREFIXES = ['/venue', '/host', '/promoter', '/partner', '/partner-network'];

/** Gateway origin for `connect-src`, read once via @c1rcle/config at module load. */
const GATEWAY_ORIGIN = getClientEnv().NEXT_PUBLIC_API_BASE_URL.replace(/\/$/, '');

/** Development-mode CSP needs `'unsafe-eval'` for React's dev error stacks. */
const IS_DEV = getClientEnv().NEXT_PUBLIC_ENVIRONMENT === 'development';

/*
 * `upgrade-insecure-requests` rewrites every http:// subresource to https://.
 * A plain-http gateway (local/LAN dev, e.g. http://192.168.1.10:8080) has no
 * TLS listener, so the upgraded call is blocked by connect-src and would fail
 * anyway. Only send the directive when the gateway itself is https.
 */
const UPGRADE_INSECURE = GATEWAY_ORIGIN.startsWith('https://');

function isAuthGated(pathname: string): boolean {
  return AUTH_GATED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

function buildContentSecurityPolicy(nonce: string): string {
  const cspHeader = `
    default-src 'self';
    script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${IS_DEV ? " 'unsafe-eval'" : ''};
    style-src 'self' 'unsafe-inline';
    img-src 'self' blob: data: https:;
    font-src 'self';
    connect-src 'self' blob: ${GATEWAY_ORIGIN} https://storage.googleapis.com https://*.googleapis.com https://www.google.com https://www.gstatic.com;
    object-src 'none';
    base-uri 'self';
    form-action 'self';
    frame-src 'self' https://www.google.com/recaptcha/ https://recaptcha.net/recaptcha/;
    frame-ancestors 'none';
    ${UPGRADE_INSECURE ? 'upgrade-insecure-requests;' : ''}
  `;
  return cspHeader.replace(/\s{2,}/g, ' ').trim();
}

export function proxy(request: NextRequest): NextResponse {
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
  const contentSecurityPolicy = buildContentSecurityPolicy(nonce);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('Content-Security-Policy', contentSecurityPolicy);

  if (
    request.method === 'GET' &&
    isAuthGated(request.nextUrl.pathname) &&
    !request.cookies.has(SESSION_COOKIE) &&
    !request.cookies.has(SECURE_SESSION_COOKIE)
  ) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('next', request.nextUrl.pathname);
    const response = NextResponse.redirect(loginUrl);
    response.headers.set('Content-Security-Policy', contentSecurityPolicy);
    return response;
  }

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });
  response.headers.set('Content-Security-Policy', contentSecurityPolicy);

  return response;
}

export const config = {
  matcher: [
    /*
     * The gated prefixes drive the auth redirect (`isAuthGated`); the negative
     * pattern plus the explicit page prefixes are for the CSP nonce (skip API
     * routes and static assets, per the docs).
     */
    '/venue/:path*',
    '/host/:path*',
    '/promoter/:path*',
    '/onboard/:path*',
    '/partner/:path*',
    '/partner-network/:path*',
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};
