/* eslint-disable no-restricted-globals, no-restricted-syntax --
 * This module is the sanctioned auth BFF proxy. The frontend architecture
 * README allows `app/api` routes only as approved BFFs, and this is the one
 * module permitted to call the gateway with a raw `fetch`: it must read the
 * raw `Set-Cookie` header off the gateway response to re-scope the Better
 * Auth session cookie to the frontend origin, which `@c1rcle/api-client`
 * (which only ever hands back parsed, validated JSON) structurally cannot do.
 * Configuration still comes only from `@c1rcle/config`, never the raw
 * environment.
 */
import { NextResponse } from 'next/server';

import { getClientEnv } from '@c1rcle/config';

import type { NextRequest } from 'next/server';

/**
 * Non-httpOnly double-submit token cookie. Readable by `@c1rcle/auth` so it
 * can echo the header. Namespaced by `NEXT_PUBLIC_APP_ID` (must match
 * `@c1rcle/auth`'s `csrfCookieName()`) so this doesn't collide with
 * partner-dashboard's/guest-portal's own CSRF cookie on shared-host dev
 * ports. Resolved lazily (a function, not a module-level const) so
 * `getClientEnv()`'s validation runs at first call, not at import time —
 * important for tests that stub env vars in `beforeEach`.
 */
export function csrfCookieName(): string {
  return `${getClientEnv().NEXT_PUBLIC_APP_ID}.c1rcle.csrf`;
}
export const CSRF_HEADER = 'x-csrf-token';

function gatewayBaseUrl(): string {
  return getClientEnv().NEXT_PUBLIC_API_BASE_URL.replace(/\/$/, '');
}

function isProduction(): boolean {
  return getClientEnv().NEXT_PUBLIC_ENVIRONMENT === 'production';
}

function newRequestId(): string {
  return crypto.randomUUID();
}

/** Name the frontend uses for the Better-Auth session cookie (see `rescopeSessionCookies`). */
const SESSION_COOKIE_NAME = 'better-auth.session_token';

/**
 * A production gateway (`useSecureCookies`) reads ONLY the `__Secure-`
 * prefixed session cookie name — it has no unprefixed fallback. This app
 * always stores the unprefixed name in the browser (`rescopeSessionCookies`
 * strips the prefix so Chrome will accept the cookie on non-production
 * deployments), so any raw browser `Cookie` header forwarded to the gateway
 * needs the `__Secure-` twin added back, or the gateway reports "No active
 * session" for an otherwise perfectly valid, unexpired session — this was
 * silently breaking every `/api/auth/refresh` and `/api/auth/logout` call in
 * production. `getServerSession`'s own `withGatewayCookieName` in
 * `@c1rcle/auth` already does this for the SSR bootstrap path, which is why
 * only login itself ever appeared to work.
 */
function withGatewaySessionCookieName(
  cookieHeader: string | null | undefined,
): string | null | undefined {
  if (cookieHeader === undefined || cookieHeader === null || cookieHeader.length === 0) {
    return cookieHeader;
  }
  if (cookieHeader.includes(`__Secure-${SESSION_COOKIE_NAME}=`)) {
    return cookieHeader;
  }
  const match = new RegExp(`(?:^|;)\\s*${SESSION_COOKIE_NAME.replace(/\./g, '\\.')}=([^;]+)`).exec(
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

/** Flat error envelope, matching the gateway's shape (`{ code, message, status, requestId }`). */
export function errorEnvelope(code: string, message: string, status: number): NextResponse {
  return NextResponse.json({ code, message, status, requestId: newRequestId() }, { status });
}

/**
 * Rejects a request whose `Origin` is present and not this app's origin, or
 * whose `Sec-Fetch-Site` is `cross-site`. A missing `Origin` (same-origin GET,
 * server-to-server) is allowed through — the CSRF token check is the second
 * line for state-changing routes.
 */
export function assertSameOrigin(req: NextRequest): NextResponse | null {
  const origin = req.headers.get('origin');
  if (origin !== null && origin !== req.nextUrl.origin) {
    return errorEnvelope('forbidden', 'Cross-origin request rejected.', 403);
  }
  if (req.headers.get('sec-fetch-site') === 'cross-site') {
    return errorEnvelope('forbidden', 'Cross-site request rejected.', 403);
  }
  return null;
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length || a.length === 0) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/** Double-submit: the `c1rcle.csrf` cookie must equal the `x-csrf-token` header. */
export function assertCsrf(req: NextRequest): NextResponse | null {
  const cookie = req.cookies.get(csrfCookieName())?.value ?? '';
  const header = req.headers.get(CSRF_HEADER) ?? '';
  if (!timingSafeEqual(cookie, header)) {
    return errorEnvelope('forbidden', 'CSRF check failed.', 403);
  }
  return null;
}

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Returns a structural copy of a parsed JSON value with any `__proto__` /
 * `constructor` / `prototype` own-keys removed at every depth. Non-mutating:
 * builds fresh objects so a polluting key is never re-assigned.
 */
export function stripProtoKeys<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((entry: unknown) => stripProtoKeys(entry)) as T;
  }
  if (value !== null && typeof value === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      if (!DANGEROUS_KEYS.has(key)) {
        clean[key] = stripProtoKeys(entry);
      }
    }
    return clean as T;
  }
  return value;
}

/** 32 random bytes, base64url, no padding. */
export function mintCsrfToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function setCsrfCookie(res: NextResponse, token: string): void {
  res.cookies.set(csrfCookieName(), token, {
    httpOnly: false,
    sameSite: 'strict',
    secure: isProduction(),
    path: '/',
  });
}

/**
 * Actively expires the frontend-scoped session cookie. Logout must not depend
 * on the gateway: if its revoke call fails (or its response carries no
 * `Set-Cookie`), the browser would otherwise keep a live session cookie.
 */
export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProduction(),
    path: '/',
    maxAge: 0,
  });
}

export function clearCsrfCookie(res: NextResponse): void {
  res.cookies.set(csrfCookieName(), '', { path: '/', maxAge: 0 });
}

/** Upper bound on a gateway auth call, so a hung upstream fails fast as a 503. */
const GATEWAY_TIMEOUT_MS = 15_000;

interface ForwardInit {
  readonly method: 'GET' | 'POST';
  readonly body?: unknown;
  readonly cookie?: string | null;
}

/**
 * Calls the gateway server-side. Never logs the body, token, or cookie.
 * `redirect: 'manual'` + no ambient credentials — the only auth material is
 * whatever is explicitly passed in `init.cookie`.
 */
export async function forwardToGateway(path: string, init: ForwardInit): Promise<Response> {
  const headers: Record<string, string> = { accept: 'application/json' };
  if (init.body !== undefined) {
    headers['content-type'] = 'application/json';
  }
  const cookie = withGatewaySessionCookieName(init.cookie);
  if (cookie !== undefined && cookie !== null && cookie.length > 0) {
    headers['cookie'] = cookie;
  }

  try {
    return await fetch(`${gatewayBaseUrl()}${path}`, {
      method: init.method,
      headers,
      ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
      redirect: 'manual',
      cache: 'no-store',
      signal: AbortSignal.timeout(GATEWAY_TIMEOUT_MS),
    });
  } catch {
    // Network-level failure (gateway down, DNS, connection refused, or no
    // response within GATEWAY_TIMEOUT_MS — e.g. a stalled tunnel). Without
    // this the route handler throws and Next answers a bare, body-less 500.
    // Synthesise a 503 in the gateway's flat envelope so every caller's
    // existing `!response.ok` → `passThroughGatewayError` path reports it.
    return new Response(
      JSON.stringify({
        code: 'unavailable',
        message: 'The authentication service is unavailable.',
        status: 503,
        requestId: newRequestId(),
      }),
      { status: 503, headers: { 'content-type': 'application/json' } },
    );
  }
}

interface ParsedSetCookie {
  readonly name: string;
  readonly value: string;
  readonly path: string | undefined;
  readonly maxAge: number | undefined;
  readonly expires: Date | undefined;
}

function parseSetCookie(raw: string): ParsedSetCookie | null {
  const segments = raw.split(';');
  const pair = segments[0]?.trim() ?? '';
  const eq = pair.indexOf('=');
  if (eq < 1) {
    return null;
  }

  let path: string | undefined;
  let maxAge: number | undefined;
  let expires: Date | undefined;

  for (const segment of segments.slice(1)) {
    const [rawKey, rawValue] = segment.split('=');
    const key = rawKey?.trim().toLowerCase();
    const attrValue = rawValue?.trim();
    if (key === 'path') {
      path = attrValue;
    } else if (key === 'max-age' && attrValue !== undefined) {
      const parsed = Number(attrValue);
      if (Number.isFinite(parsed)) {
        maxAge = parsed;
      }
    } else if (key === 'expires' && attrValue !== undefined) {
      const parsed = new Date(attrValue);
      if (!Number.isNaN(parsed.getTime())) {
        expires = parsed;
      }
    }
  }

  // The gateway's Set-Cookie value is already percent-encoded (Better Auth's
  // cookie serializer escapes it, same as every standard `cookie` package
  // default) — decode once here so `rescopeSessionCookies`'s `res.cookies.set`
  // (which encodes again on output) doesn't double-encode it. A
  // double-encoded cookie round-trips to the browser fine but the session
  // token the gateway reads back on the next request no longer matches any
  // stored session, so `getSession` silently returns null — surfaced as
  // "No active session" on the very first refresh after login.
  let value = pair.slice(eq + 1).trim();
  try {
    value = decodeURIComponent(value);
  } catch {
    // Malformed percent-encoding — fall back to the raw value rather than throw.
  }

  return {
    name: pair.slice(0, eq).trim(),
    value,
    path,
    maxAge,
    expires,
  };
}

/**
 * Re-emits every `Set-Cookie` the gateway returned, scoped to the frontend
 * origin: `Domain` dropped (host-only), `HttpOnly` + `SameSite=Lax` +
 * `Secure` (prod) re-imposed regardless of what the gateway sent. Returns the
 * cookie names, so logout can also actively expire them.
 *
 * Strips a `__Secure-` prefix off the name first: a cookie prefixed
 * `__Secure-` is spec-required (RFC 6265bis) to carry the `Secure` attribute,
 * which this app only sets when `isProduction()` — so on any non-production
 * deployment (a Vercel preview, `NEXT_PUBLIC_ENVIRONMENT` = "preview") the
 * browser silently refuses to store the cookie at all. It never errors, it
 * just never appears in the jar, and the very next request looks
 * unauthenticated — surfaced as an immediate bounce back to /login on every
 * preview after an otherwise-successful login. `getServerSession`'s
 * `withGatewayCookieName` already re-adds the `__Secure-` twin when calling
 * the gateway, so storing the unprefixed name here is the matching half.
 */
export function rescopeSessionCookies(gatewayResponse: Response, res: NextResponse): string[] {
  const names: string[] = [];
  for (const raw of gatewayResponse.headers.getSetCookie()) {
    const parsed = parseSetCookie(raw);
    if (parsed === null) {
      continue;
    }
    const name = parsed.name.replace(/^__Secure-/, '');
    names.push(name);
    res.cookies.set(name, parsed.value, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProduction(),
      path: parsed.path ?? '/',
      ...(parsed.maxAge !== undefined ? { maxAge: parsed.maxAge } : {}),
      ...(parsed.expires !== undefined ? { expires: parsed.expires } : {}),
    });
  }
  return names;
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
 * Passes a gateway error response through unchanged when it is already the
 * flat envelope (the gateway owns the messaging — including the login
 * account-existence-oracle suppression). Falls back to a generic envelope for
 * a non-JSON / malformed error body.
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
  return errorEnvelope('server', 'The authentication service is unavailable.', status);
}

/** Parses a gateway success body. Callers only reach this on `response.ok`. */
export function parseJson(bodyText: string): unknown {
  return JSON.parse(bodyText) as unknown;
}
