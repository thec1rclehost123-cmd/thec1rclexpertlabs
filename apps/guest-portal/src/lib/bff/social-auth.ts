import { NextResponse } from 'next/server';

import { safeNextPath } from '@/lib/auth/safe-next-path';
import {
  assertSameOrigin,
  forwardToGateway,
  gatewayUnreachable,
  mintCsrfToken,
  rescopeSessionCookies,
  setCsrfCookie,
} from '@/lib/bff/auth-proxy';

import type { NextRequest } from 'next/server';

/** Social providers the guest panel offers, with the only origin each may redirect to. */
export const SOCIAL_PROVIDER_ORIGINS = {
  google: 'https://accounts.google.com',
  apple: 'https://appleid.apple.com',
} as const;

export type SocialProvider = keyof typeof SOCIAL_PROVIDER_ORIGINS;

/**
 * `POST /api/auth/{provider}` → gateway `POST /api/v2/auth/{provider}` with a
 * safe `{ next }`. Returns the provider's consent URL (the gateway asks Better
 * Auth for it with `disableRedirect`) and re-scopes the OAuth state cookies.
 */
export async function startSocialSignIn(
  req: NextRequest,
  provider: SocialProvider,
): Promise<NextResponse> {
  const forbidden = assertSameOrigin(req);
  if (forbidden) return forbidden;
  try {
    const body = (await req.json()) as { next?: unknown };
    const upstream = await forwardToGateway(`/api/v2/auth/${provider}`, {
      method: 'POST',
      body: { next: safeNextPath(typeof body.next === 'string' ? body.next : null) },
      headers: { origin: req.nextUrl.origin },
    });
    if (!upstream.ok) return gatewayUnreachable();
    const payload = (await upstream.json()) as { url?: unknown };
    if (
      typeof payload.url !== 'string' ||
      new URL(payload.url).origin !== SOCIAL_PROVIDER_ORIGINS[provider]
    )
      return gatewayUnreachable();
    const response = NextResponse.json({ url: payload.url });
    rescopeSessionCookies(upstream, response, req.nextUrl.protocol === 'https:');
    response.headers.set('cache-control', 'no-store');
    return response;
  } catch {
    return gatewayUnreachable();
  }
}

/** Where a failed social sign-in lands; the login page explains `reason`. */
export function socialFailureUrl(req: NextRequest, provider: SocialProvider): URL {
  return new URL(`/login?reason=${provider}`, req.url);
}

/**
 * `GET /api/auth/{provider}/callback` → gateway `GET /api/v2/auth/callback/{provider}`
 * with the browser's cookies. Passes the gateway's same-origin redirect
 * through, re-scopes the new session cookie and mints a CSRF token.
 */
export async function proxySocialCallback(
  req: NextRequest,
  provider: SocialProvider,
): Promise<NextResponse> {
  const failure = () => NextResponse.redirect(socialFailureUrl(req, provider));
  try {
    // Restore production gateway cookie names after frontend host-only re-scoping.
    let cookie = req.headers.get('cookie') ?? '';
    for (const pair of cookie.split(';')) {
      const trimmed = pair.trim();
      if (/^better-auth\.(oauth_state|state)=/.test(trimmed)) cookie += `; __Secure-${trimmed}`;
    }
    const upstream = await forwardToGateway(
      `/api/v2/auth/callback/${provider}${req.nextUrl.search}`,
      { method: 'GET', cookie },
    );
    const location = upstream.headers.get('location');
    if (!location || upstream.status < 300 || upstream.status >= 400) return failure();
    const target = new URL(location, req.url);
    if (target.origin !== req.nextUrl.origin) return failure();
    // Keep native callback errors out of Guest URLs and text.
    if (target.searchParams.has('error')) return failure();
    const response = NextResponse.redirect(
      new URL(safeNextPath(target.pathname + target.search + target.hash, '/explore'), req.url),
    );
    rescopeSessionCookies(upstream, response, req.nextUrl.protocol === 'https:');
    setCsrfCookie(response, mintCsrfToken(), req.nextUrl.protocol === 'https:');
    response.headers.set('cache-control', 'no-store');
    return response;
  } catch {
    return failure();
  }
}
