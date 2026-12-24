/* eslint-disable no-restricted-globals, no-restricted-syntax --
 * Module is a sanctioned BFF proxy (the guest Help intake). `@c1rcle/api-client`
 * only ever hands back parsed JSON and cannot forward raw cookies, so these
 * routes use `fetch` directly against the gateway. Config still comes only
 * from `@c1rcle/config`.
 *
 * Auth model: the guest's browser holds the Better Auth session cookie
 * (host-scoped, SameSite=Lax). These routes forward that cookie header (plus
 * the `__Secure-` twin a production gateway reads) to the gateway, whose auth plugin resolves the actor from it — the same
 * path `requireGuestSession`/`getServerSession` already uses. SameSite=Lax
 * already stops cross-site POSTs from carrying the cookie; `assertSameOrigin`
 * is the second line for state-changing routes.
 */
import { NextResponse } from 'next/server';

import { getClientEnv } from '@c1rcle/config';

import type { NextRequest } from 'next/server';

function gatewayBaseUrl(): string {
  return getClientEnv().NEXT_PUBLIC_API_BASE_URL.replace(/\/$/, '');
}

/** Name the frontend uses for the Better-Auth session cookie (proxy + BFF). */
export const SESSION_COOKIE_NAME = 'better-auth.session_token';

/**
 * A production gateway (`useSecureCookies`) itself reads the `__Secure-`
 * prefixed session cookie; a development gateway reads the unprefixed name.
 * The frontend always stores the unprefixed name (see `rescopeSessionCookies`),
 * so when forwarding browser cookies to the gateway we emit both names with
 * the same value — the gateway picks whichever name it is configured for, and
 * the other is ignored.
 */
export function withGatewaySessionCookieName(
  cookieHeader: string | null | undefined,
): string | null | undefined {
  if (cookieHeader === undefined || cookieHeader === null || cookieHeader.length === 0) {
    return cookieHeader;
  }
  if (cookieHeader.includes(`__Secure-${SESSION_COOKIE_NAME}=`)) {
    return cookieHeader;
  }
  const match = new RegExp(`(?:^|;)\\s*${escapeRegExp(SESSION_COOKIE_NAME)}=([^;]+)`).exec(
    cookieHeader,
  );
  if (match === null) {
    return cookieHeader;
  }
  const value = match[1];
  if (value === undefined) {
    return cookieHeader;
  }
  return `${cookieHeader}; __Secure-${SESSION_COOKIE_NAME}=${value}`;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function newRequestId(): string {
  return crypto.randomUUID();
}

/**
 * `next dev` reports `req.nextUrl.origin` as `localhost` even when the page is
 * opened on a LAN address (e.g. `http://192.168.1.18:3000`), so also accept an
 * `Origin` whose host equals the request's `Host` header — which a cross-site
 * page cannot forge.
 */
function originMatchesHost(origin: string, req: NextRequest): boolean {
  const host = req.headers.get('host');
  if (host === null) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/**
 * Rejects a request whose `Origin` is present and not this app's origin, or
 * whose `Sec-Fetch-Site` is `cross-site`. Missing `Origin` (same-origin GET)
 * is allowed through.
 */
export function assertSameOrigin(req: NextRequest): NextResponse | null {
  const origin = req.headers.get('origin');
  if (origin !== null && origin !== req.nextUrl.origin && !originMatchesHost(origin, req)) {
    return errorEnvelope('forbidden', 'Cross-origin request rejected.', 403);
  }
  if (req.headers.get('sec-fetch-site') === 'cross-site') {
    return errorEnvelope('forbidden', 'Cross-site request rejected.', 403);
  }
  return null;
}

/** Flat error envelope, matching the gateway's shape (`{ code, message, status, requestId }`). */
export function errorEnvelope(code: string, message: string, status: number): NextResponse {
  return NextResponse.json({ code, message, status, requestId: newRequestId() }, { status });
}

interface ForwardInit {
  readonly method: 'GET' | 'POST' | 'PATCH';
  readonly body?: unknown;
  readonly cookie?: string | null;
}

/**
 * Calls the gateway server-side. Never logs the body or cookie. Every POST
 * carries a freshly minted `Idempotency-Key` so a gateway-enforced retry
 * replays the command instead of double-executing.
 */
export async function forwardToGateway(path: string, init: ForwardInit): Promise<Response> {
  const headers: Record<string, string> = { accept: 'application/json' };
  if (init.body !== undefined) {
    headers['content-type'] = 'application/json';
  }
  const cookieHeader = withGatewaySessionCookieName(init.cookie);
  if (cookieHeader !== undefined && cookieHeader !== null && cookieHeader.length > 0) {
    headers['cookie'] = cookieHeader;
  }
  if (init.method === 'POST') {
    headers['idempotency-key'] = crypto.randomUUID();
  }

  return fetch(`${gatewayBaseUrl()}${path}`, {
    method: init.method,
    headers,
    ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
    redirect: 'manual',
    cache: 'no-store',
  });
}

function isFlatEnvelope(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as Record<string, unknown>)['code'] === 'string' &&
    typeof (value as Record<string, unknown>)['message'] === 'string'
  );
}

/**
 * Passes a gateway error through unchanged when it is already the flat
 * envelope; falls back to a generic envelope for a non-JSON error body.
 */
export function passThroughGatewayError(status: number, bodyText: string): NextResponse {
  let parsed: unknown;
  try {
    parsed = JSON.parse(bodyText) as unknown;
  } catch {
    parsed = undefined;
  }
  if (isFlatEnvelope(parsed)) {
    return NextResponse.json(parsed, { status });
  }
  return errorEnvelope('server', 'The support service is unavailable.', status);
}

/** Parses a gateway success body. Callers only reach this on `response.ok`. */
export function parseJson(bodyText: string): unknown {
  return JSON.parse(bodyText) as unknown;
}
