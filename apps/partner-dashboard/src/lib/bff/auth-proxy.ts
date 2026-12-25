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

import {
  SESSION_COOKIE_NAME,
  withGatewaySessionCookieName,
} from '@c1rcle/auth/gateway-session-cookie';
import { getClientEnv } from '@c1rcle/config';

import { describeUnreadableFailure, SERVER_UNREACHABLE_MESSAGE } from '@/lib/api/gateway-failure';

import type { NextRequest } from 'next/server';

/**
 * Non-httpOnly double-submit token cookie. Readable by `@c1rcle/auth` so it
 * can echo the header. Namespaced by `NEXT_PUBLIC_APP_ID` (must match
 * `@c1rcle/auth`'s `csrfCookieName()`) so this doesn't collide with
 * admin-console's/guest-portal's own CSRF cookie on shared-host dev ports.
 * Resolved lazily (a function, not a module-level const) so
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

/**
 * Name the frontend uses for the Better-Auth session cookie (proxy + BFF).
 * Re-exported from the shared module that also owns the `__Secure-` twin rule,
 * so there is exactly one definition of both.
 */
export { SESSION_COOKIE_NAME };

function isProduction(): boolean {
  return getClientEnv().NEXT_PUBLIC_ENVIRONMENT === 'production';
}

function newRequestId(): string {
  return crypto.randomUUID();
}

/**
 * Auth material to forward from a browser request to the gateway: the session
 * cookie plus, when the client supplied one, the in-memory Better-Auth bearer
 * token — the app's standard in-memory auth (`getToken`). The gateway's
 * `getSession` accepts either. Authorization is relayed verbatim and never
 * read or logged.
 */
export function gatewayAuthInit(req: NextRequest): {
  readonly cookie: string | null;
  readonly headers?: Readonly<Record<string, string>>;
} {
  const authorization = req.headers.get('authorization');
  return {
    cookie: req.headers.get('cookie'),
    ...(authorization !== null && authorization.length > 0
      ? { headers: { Authorization: authorization } }
      : {}),
  };
}

/**
 * Extracts an `If-Match` version header off the browser request for forwarding
 * to the gateway, mirroring the client-side optimistic-locking contract
 * (`versionHeaderSchema`: a positive integer). Malformed or absent headers are
 * dropped — the gateway owns the version check and the 409 on mismatch.
 */
export function ifMatchHeader(req: NextRequest): Record<string, string> {
  const ifMatch = req.headers.get('if-match');
  return ifMatch !== null && ifMatch.length > 0 && /^[1-9][0-9]*$/.test(ifMatch)
    ? { 'If-Match': ifMatch }
    : {};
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

/**
 * A dynamic `[id]` segment is URL-decoded by Next before it reaches the
 * handler, so `..%2F..%2Fx` would otherwise be spliced into the gateway path.
 * Gateway ids are opaque `[A-Za-z0-9_-]` tokens; anything else is rejected.
 */
export function assertPathId(id: string): NextResponse | null {
  return /^[A-Za-z0-9_-]{1,128}$/.test(id)
    ? null
    : errorEnvelope('validation', 'Invalid identifier.', 400);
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

/**
 * A fresh `Idempotency-Key` for a gateway command (e.g. the document-confirm
 * step). Uniqueness is what protects the gateway's dedup: the same key on a
 * retried confirmation returns the already-recorded document instead of
 * creating a duplicate record. UUIDs satisfy the gateway's format contract
 * (`^[A-Za-z0-9_-]+$`, ≤ 128 chars).
 */
export function mintIdempotencyKey(): string {
  return crypto.randomUUID();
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

/**
 * Upper bound for interactive auth calls (login, signup). Kept well under the
 * browser client's 60s timeout so a stalled gateway surfaces as a clear
 * "server not reachable" error rather than a long spinner.
 */
export const GATEWAY_AUTH_TIMEOUT_MS = 20_000;

export interface ForwardInit {
  readonly method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  readonly body?: unknown;
  readonly cookie?: string | null;
  /** Extra headers to forward verbatim (e.g. `Idempotency-Key`). */
  readonly headers?: Readonly<Record<string, string>>;
  /** Optional abort so a fossilised gateway cannot stall the BFF forever. */
  readonly signal?: AbortSignal;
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
  if (init.cookie !== undefined && init.cookie !== null && init.cookie.length > 0) {
    headers['cookie'] = withGatewaySessionCookieName(init.cookie);
  }
  for (const [key, value] of Object.entries(init.headers ?? {})) {
    headers[key] = value;
  }

  return fetch(`${gatewayBaseUrl()}${path}`, {
    method: init.method,
    headers,
    ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
    redirect: 'manual',
    cache: 'no-store',
    ...(init.signal !== undefined ? { signal: init.signal } : {}),
  });
}

/**
 * Server-side `PUT` of an uploaded file to the pre-signed object-storage URL
 * the gateway issued. This is the other sanctioned raw-fetch call: the signed
 * PUT must go to an arbitrary storage host (Google Storage / a `memory://`
 * dev stub), which `@c1rcle/api-client` structurally cannot represent. It runs
 * inside the BFF so the browser never sees the storage origin (CSP-clean).
 *
 * `memory://` URLs are produced by the backend's memory storage driver (local
 * dev): there is nothing to PUT, so the upload is a no-op and the caller keeps
 * going as if it succeeded.
 */
export async function putToStorage(
  uploadUrl: string,
  headers: Readonly<Record<string, string>>,
  body: ArrayBuffer,
): Promise<boolean> {
  if (uploadUrl.startsWith('memory://')) {
    return true;
  }

  const response = await fetch(uploadUrl, {
    method: 'PUT',
    headers: { ...headers, 'content-length': String(body.byteLength) },
    body,
    redirect: 'manual',
  });

  return response.ok;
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

  const rawValue = pair.slice(eq + 1).trim();
  // The gateway's `Set-Cookie` value is already percent-encoded (Better Auth's
  // session token contains raw `/`/`=` from base64). `res.cookies.set()` below
  // percent-encodes whatever value it's given, so passing this through as-is
  // double-encodes it — the browser then stores and replays a token that never
  // matches the original, and every `/refresh` 401s. Decode once here so the
  // round trip nets out to exactly one layer of encoding.
  let value: string;
  try {
    value = decodeURIComponent(rawValue);
  } catch {
    value = rawValue;
  }

  return { name: pair.slice(0, eq).trim(), value, path, maxAge, expires };
}

/**
 * Re-emits every `Set-Cookie` the gateway returned, scoped to the frontend
 * origin: `Domain` dropped (host-only), `HttpOnly` + `SameSite=Lax` +
 * `Secure` (prod) re-imposed regardless of what the gateway sent. Returns the
 * cookie names, so logout can also actively expire them.
 */
export function rescopeSessionCookies(gatewayResponse: Response, res: NextResponse): string[] {
  const names: string[] = [];
  for (const raw of gatewayResponse.headers.getSetCookie()) {
    const parsed = parseSetCookie(raw);
    if (parsed === null) {
      continue;
    }
    /*
     * Normalize to the frontend's fixed, unprefixed cookie name. A production
     * gateway (useSecureCookies) emits `__Secure-better-auth.session_token` —
     * the browser only accepts names with that prefix over HTTPS AND with the
     * `Secure` attribute, so on an http://localhost dev origin the cookie is
     * silently rejected and the edge's presence check would redirect every
     * `/onboard` request to `/login`. Stripping the prefix makes it store on
     * any origin; `Secure` is still imposed in production where the frontend
     * origin is HTTPS. `forwardToGateway` re-adds the prefixed twin for the
     * gateway, which may expect it.
     */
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
export function passThroughGatewayError(
  status: number,
  bodyText: string,
  retryAfter?: string | null,
): NextResponse {
  let parsed: unknown;
  try {
    parsed = JSON.parse(bodyText) as unknown;
  } catch {
    parsed = undefined;
  }
  let res: NextResponse;
  if (isFlatEnvelope(parsed)) {
    res = NextResponse.json(parsed, { status });
  } else {
    const failure = describeUnreadableFailure(status);
    res = errorEnvelope(failure.code, failure.message, failure.status);
  }
  if (status === 429 && retryAfter !== undefined && retryAfter !== null) {
    res.headers.set('Retry-After', retryAfter);
  }
  return res;
}

/** Generic 502 for a gateway that could not be reached (never echoes the cause). */
export function gatewayUnreachable(): NextResponse {
  return errorEnvelope('server', SERVER_UNREACHABLE_MESSAGE, 502);
}

/** Parses a gateway success body. Callers only reach this on `response.ok`. */
export function parseJson(bodyText: string): unknown {
  return JSON.parse(bodyText) as unknown;
}
