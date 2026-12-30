import { NextResponse } from 'next/server';

import { guestContinuePath } from '@/lib/auth/continue-path';
import { GOOGLE_SIGN_IN_COOKIE, GOOGLE_SIGN_IN_PENDING } from '@/lib/auth/google-sign-in';
import { safeNextPath } from '@/lib/auth/safe-next-path';
import { SOCIAL_PROVIDER_ORIGINS, type SocialProvider } from '@/lib/auth/social-providers';
import {
  assertSameOrigin,
  forwardToGateway,
  gatewayUnreachable,
  mintCsrfToken,
  rescopeSessionCookies,
  setCsrfCookie,
} from '@/lib/bff/auth-proxy';

import type { NextRequest } from 'next/server';

/** Asks the gateway for the provider's sign-in URL and keeps its state cookie on this origin. */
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

/** Back to sign-in, with a reason the page explains; provider errors never reach the URL. */
export function socialSignInFailure(req: NextRequest, provider: SocialProvider): NextResponse {
  return NextResponse.redirect(new URL(`/login?reason=${provider}`, req.url), 303);
}

/** Completes the provider's return and establishes the ordinary guest session. */
export async function finishSocialSignIn(
  req: NextRequest,
  provider: SocialProvider,
): Promise<NextResponse> {
  const failure = () => socialSignInFailure(req, provider);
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
    if (target.searchParams.get('error') === 'partner_email')
      return NextResponse.redirect(new URL('/login?reason=partner_email', req.url), 303);
    // Keep native callback errors out of Guest URLs and text.
    if (target.searchParams.has('error')) return failure();
    const response = NextResponse.redirect(
      new URL(guestContinuePath(target.pathname + target.search + target.hash), req.url),
    );
    rescopeSessionCookies(upstream, response, req.nextUrl.protocol === 'https:');
    setCsrfCookie(response, mintCsrfToken(), req.nextUrl.protocol === 'https:');
    // Google guests skip the phone step at sign-up; the browser ties this to the account.
    if (provider === 'google')
      response.cookies.set(GOOGLE_SIGN_IN_COOKIE, GOOGLE_SIGN_IN_PENDING, {
        httpOnly: false,
        sameSite: 'lax',
        secure: req.nextUrl.protocol === 'https:',
        path: '/',
        maxAge: 600,
      });
    response.headers.set('cache-control', 'no-store');
    return response;
  } catch {
    return failure();
  }
}
