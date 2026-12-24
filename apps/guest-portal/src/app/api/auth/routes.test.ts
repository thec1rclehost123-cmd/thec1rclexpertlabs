import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { forwardToGateway } from '@/lib/bff/auth-proxy';

import { POST as changePassword } from './change-password/route';
import { POST as sendEmailCode } from './email-otp/send/route';
import { POST as emailCodeSignIn } from './email-otp/sign-in/route';
import { POST as forgotPassword } from './forgot-password/route';
import { POST as checkSignup } from './guest-signup/check/route';
import { POST as createGuest } from './guest-signup/verify/route';
import { POST as login } from './login/route';
import { POST as logout } from './logout/route';
import { POST as refresh } from './refresh/route';
import { POST as resetPassword } from './reset-password/route';
import { GET as session } from './session/route';
import { POST as signup } from './signup/route';

vi.mock('@/lib/bff/auth-proxy', async (importOriginal) => {
  // eslint-disable-next-line @typescript-eslint/consistent-type-imports -- vitest's documented mock-factory pattern
  const actual = await importOriginal<typeof import('@/lib/bff/auth-proxy')>();
  return { ...actual, forwardToGateway: vi.fn() };
});

const ORIGIN = 'http://localhost:3000';
const CSRF = 'guest.c1rcle.csrf';
const mockForward = vi.mocked(forwardToGateway);

function gw(body: unknown, init: { status?: number; headers?: Record<string, string> } = {}) {
  const headers = new Headers({ 'content-type': 'application/json' });
  for (const [k, v] of Object.entries(init.headers ?? {})) headers.append(k, v);
  return new Response(body === null ? null : JSON.stringify(body), {
    status: init.status ?? 200,
    headers,
  });
}

function req(
  method: 'GET' | 'POST',
  path: string,
  headers: Record<string, string> = {},
  body?: unknown,
): NextRequest {
  return new NextRequest(`${ORIGIN}${path}`, {
    method,
    headers: { 'content-type': 'application/json', origin: ORIGIN, ...headers },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

const csrfHeaders = {
  cookie: `${CSRF}=tok; better-auth.session_token=sess`,
  'x-csrf-token': 'tok',
};

const SESSION_SET_COOKIE =
  'better-auth.session_token=sess_abc; Path=/; HttpOnly; Domain=api.c1rcle.test; Max-Age=604800; SameSite=None; Secure';
const AUTH_BODY = {
  user: { id: 'u1', email: 'g@x.com', displayName: 'G', role: 'guest', avatarUrl: null },
  accessToken: 'tok_abc',
  expiresAt: 1_900_000_000_000,
};

beforeEach(() => {
  mockForward.mockReset();
});

describe('POST /api/auth/signup', () => {
  it('uses Guest registration and preserves the Guest session and cookies', async () => {
    mockForward.mockResolvedValue(
      gw(AUTH_BODY, { status: 201, headers: { 'set-cookie': SESSION_SET_COOKIE } }),
    );
    const body = { email: 'g@x.com', password: 'password123', displayName: 'Guest' };
    const response = await signup(req('POST', '/api/auth/signup', {}, body));
    expect(response.status).toBe(201);
    expect(mockForward).toHaveBeenCalledWith('/api/v2/auth/signup', { method: 'POST', body });
    const responseBody: unknown = await response.json();
    expect(responseBody).toMatchObject({ user: { role: 'guest' } });
    expect(responseBody).not.toHaveProperty('accessToken');
    expect(response.headers.get('set-cookie')).toContain('better-auth.session_token=sess_abc');
    expect(response.headers.get('set-cookie')).toContain('guest.c1rcle.csrf=');
  });
});

describe('POST /api/auth/change-password', () => {
  const passwordBody = { currentPassword: 'old-password', newPassword: 'new-password' };

  it('requires a signed-in session and CSRF before forwarding', async () => {
    const unsigned = await changePassword(
      req('POST', '/api/auth/change-password', {}, passwordBody),
    );
    expect(unsigned.status).toBe(401);

    const noCsrf = await changePassword(
      req(
        'POST',
        '/api/auth/change-password',
        { cookie: 'better-auth.session_token=sess' },
        passwordBody,
      ),
    );
    expect(noCsrf.status).toBe(403);
    expect(mockForward).not.toHaveBeenCalled();
  });

  it('forwards validated credentials and re-scopes the refreshed session cookie', async () => {
    mockForward.mockResolvedValue(gw(AUTH_BODY, { headers: { 'set-cookie': SESSION_SET_COOKIE } }));
    const response = await changePassword(
      req('POST', '/api/auth/change-password', csrfHeaders, passwordBody),
    );

    expect(response.status).toBe(200);
    expect(await response.clone().json()).not.toHaveProperty('accessToken');
    expect(mockForward).toHaveBeenCalledWith('/api/v2/auth/change-password', {
      method: 'POST',
      body: passwordBody,
      cookie: csrfHeaders.cookie,
    });
    expect(response.headers.get('set-cookie')).toContain('better-auth.session_token=sess_abc');
    expect(response.headers.get('set-cookie')?.toLowerCase()).not.toContain('domain=');
    expect(response.headers.get('cache-control')).toBe('private, no-store');
  });

  it('does not forward invalid or cross-origin requests', async () => {
    const invalid = await changePassword(
      req('POST', '/api/auth/change-password', csrfHeaders, {
        currentPassword: 'same-password',
        newPassword: 'same-password',
      }),
    );
    expect(invalid.status).toBe(422);

    const crossOrigin = await changePassword(
      req(
        'POST',
        '/api/auth/change-password',
        { ...csrfHeaders, origin: 'http://evil.example' },
        passwordBody,
      ),
    );
    expect(crossOrigin.status).toBe(403);
    expect(mockForward).not.toHaveBeenCalled();
  });
});

describe('POST /api/auth/login', () => {
  it('re-scopes the session cookie host-only/HttpOnly/Lax and mints the CSRF cookie', async () => {
    mockForward.mockResolvedValue(gw(AUTH_BODY, { headers: { 'set-cookie': SESSION_SET_COOKIE } }));
    const res = await login(
      req('POST', '/api/auth/login', {}, { email: 'g@x.com', password: 'pw' }),
    );

    expect(res.status).toBe(200);
    expect(await res.clone().json()).not.toHaveProperty('accessToken');
    const cookies = res.headers.get('set-cookie') ?? '';
    expect(cookies).toContain('better-auth.session_token=sess_abc');
    expect(cookies).toContain(`${CSRF}=`);
    expect(cookies.toLowerCase()).not.toContain('domain=');
    expect(cookies.toLowerCase()).toContain('httponly');
    expect(cookies.toLowerCase()).toContain('samesite=lax');
    expect(cookies.toLowerCase()).not.toContain('samesite=none');
  });

  it('strips the __Secure- prefix a production gateway emits', async () => {
    mockForward.mockResolvedValue(
      gw(AUTH_BODY, {
        headers: {
          'set-cookie': SESSION_SET_COOKIE.replace('better-auth', '__Secure-better-auth'),
        },
      }),
    );
    const res = await login(
      req('POST', '/api/auth/login', {}, { email: 'g@x.com', password: 'pw' }),
    );

    expect(res.headers.get('set-cookie') ?? '').not.toContain('__Secure-');
  });

  it('accepts the address the browser requested when the server reports localhost', async () => {
    mockForward.mockResolvedValue(gw(AUTH_BODY));
    const headers = { origin: 'http://192.168.1.10:3000', host: '192.168.1.10:3000' };
    const res = await login(
      req('POST', '/api/auth/login', headers, { email: 'g@x.com', password: 'password123' }),
    );
    expect(res.status).toBe(200);
  });

  it.each([
    { origin: 'http://evil.example', host: '192.168.1.10:3000' },
    { origin: 'http://192.168.1.10:4000', host: '192.168.1.10:3000' },
    { origin: 'https://192.168.1.10:3000', host: '192.168.1.10:3000' },
    { origin: 'http://evil.example', host: 'localhost:3000', 'x-forwarded-host': 'evil.example' },
    { origin: 'null', host: '192.168.1.10:3000' },
  ])('still rejects foreign origin $origin for host $host', async (headers) => {
    const res = await login(req('POST', '/api/auth/login', headers, { email: 'a' }));
    expect(res.status).toBe(403);
    expect(mockForward).not.toHaveBeenCalled();
  });

  it('rejects cross-origin without touching the gateway', async () => {
    const res = await login(
      req('POST', '/api/auth/login', { origin: 'http://evil.example' }, { email: 'a' }),
    );
    expect(res.status).toBe(403);
    expect(mockForward).not.toHaveBeenCalled();
  });

  it('passes a generic 401 envelope through, whitelisting fields only', async () => {
    mockForward.mockResolvedValue(
      gw(
        {
          code: 'unauthorized',
          message: 'Invalid credentials.',
          status: 401,
          requestId: 'r1',
          stack: 'at secret.internal.host:5432',
        },
        { status: 401 },
      ),
    );
    const res = await login(
      req('POST', '/api/auth/login', {}, { email: 'g@x.com', password: 'x' }),
    );

    expect(res.status).toBe(401);
    const json = (await res.json()) as Record<string, unknown>;
    expect(json).toEqual({
      code: 'unauthorized',
      message: 'Invalid credentials.',
      status: 401,
      requestId: 'r1',
    });
    expect(res.headers.get('set-cookie')).toBeNull();
  });

  it('relays Retry-After on a 429', async () => {
    mockForward.mockResolvedValue(
      gw(
        { code: 'rate_limited', message: 'Slow down', status: 429, requestId: 'r' },
        { status: 429, headers: { 'retry-after': '30' } },
      ),
    );
    const res = await login(
      req('POST', '/api/auth/login', {}, { email: 'g@x.com', password: 'x' }),
    );
    expect(res.status).toBe(429);
    expect(res.headers.get('retry-after')).toBe('30');
  });

  it('collapses a non-envelope upstream failure and never leaks the host', async () => {
    mockForward.mockResolvedValue(
      new Response('<html>502 from api.c1rcle.test</html>', { status: 502 }),
    );
    const res = await login(
      req('POST', '/api/auth/login', {}, { email: 'g@x.com', password: 'x' }),
    );
    expect(res.status).toBe(502);
    expect(JSON.stringify(await res.json())).not.toContain('c1rcle.test');
  });

  it('returns a generic 502 when the gateway is unreachable', async () => {
    mockForward.mockRejectedValue(new Error('connect ECONNREFUSED 10.0.0.1:443'));
    const res = await login(
      req('POST', '/api/auth/login', {}, { email: 'g@x.com', password: 'x' }),
    );
    expect(res.status).toBe(502);
    expect(JSON.stringify(await res.json())).not.toContain('ECONNREFUSED');
  });

  it('strips prototype-pollution keys before forwarding', async () => {
    mockForward.mockResolvedValue(gw(AUTH_BODY));
    await login(
      new NextRequest(`${ORIGIN}/api/auth/login`, {
        method: 'POST',
        headers: { origin: ORIGIN, 'content-type': 'application/json' },
        body: '{"email":"g@x.com","password":"p","__proto__":{"x":1}}',
      }),
    );
    const forwarded = (mockForward.mock.calls[0]?.[1].body ?? {}) as Record<string, unknown>;
    expect(Object.prototype.hasOwnProperty.call(forwarded, '__proto__')).toBe(false);
  });
});

describe('email code sign-in', () => {
  const evil = { origin: 'http://evil.example' };

  it('requests a code without needing a session', async () => {
    mockForward.mockResolvedValue(gw({ message: 'If valid, a code has been sent.' }));
    const res = await sendEmailCode(
      req('POST', '/api/auth/email-otp/send', {}, { email: 'g@x.com' }),
    );
    expect(res.status).toBe(200);
    expect(mockForward).toHaveBeenCalledWith('/api/v2/auth/email-otp/send', {
      method: 'POST',
      body: { email: 'g@x.com' },
    });
  });

  it('exchanges the code for the ordinary guest session', async () => {
    mockForward.mockResolvedValue(gw(AUTH_BODY, { headers: { 'set-cookie': SESSION_SET_COOKIE } }));
    const body = { email: 'g@x.com', code: '123456' };
    const res = await emailCodeSignIn(req('POST', '/api/auth/email-otp/sign-in', {}, body));
    expect(res.status).toBe(200);
    expect(mockForward).toHaveBeenCalledWith('/api/v2/auth/email-otp/sign-in', {
      method: 'POST',
      body,
    });
    expect(await res.clone().json()).not.toHaveProperty('accessToken');
    const cookies = res.headers.get('set-cookie') ?? '';
    expect(cookies).toContain('better-auth.session_token=sess_abc');
    expect(cookies).toContain(`${CSRF}=`);
    expect(cookies.toLowerCase()).not.toContain('domain=');
  });

  it.each([
    ['send', sendEmailCode],
    ['sign-in', emailCodeSignIn],
  ])('guards and reports failures on %s', async (path, route) => {
    const call = (headers = {}) =>
      route(req('POST', `/api/auth/email-otp/${path}`, headers, { email: 'g@x.com' }));
    expect((await call(evil)).status).toBe(403);
    expect(mockForward).not.toHaveBeenCalled();

    mockForward.mockResolvedValueOnce(
      gw(
        { code: 'rate_limited', message: 'Slow', status: 429, requestId: 'r' },
        { status: 429, headers: { 'retry-after': '30' } },
      ),
    );
    const limited = await call();
    expect(limited.status).toBe(429);
    expect(limited.headers.get('retry-after')).toBe('30');
    expect(limited.headers.get('set-cookie')).toBeNull();

    mockForward.mockRejectedValueOnce(new Error('ECONNREFUSED'));
    expect((await call()).status).toBe(502);
  });
});

describe('guest signup by one-time code', () => {
  const contact = { email: 'g@x.com', phoneNumber: '+919876543210' };

  it('asks the gateway whether both contacts are free', async () => {
    mockForward.mockResolvedValue(gw({ message: 'Details available.' }));
    const res = await checkSignup(req('POST', '/api/auth/guest-signup/check', {}, contact));
    expect(res.status).toBe(200);
    expect(mockForward).toHaveBeenCalledWith('/api/v2/auth/guest/signup/check', {
      method: 'POST',
      body: contact,
    });
  });

  it('creates the account and opens the ordinary guest session', async () => {
    mockForward.mockResolvedValue(
      gw(AUTH_BODY, { status: 201, headers: { 'set-cookie': SESSION_SET_COOKIE } }),
    );
    const body = { ...contact, displayName: 'G', proofToken: 'proof' };
    const res = await createGuest(req('POST', '/api/auth/guest-signup/verify', {}, body));
    expect(res.status).toBe(201);
    expect(mockForward).toHaveBeenCalledWith('/api/v2/auth/guest/signup', {
      method: 'POST',
      body,
    });
    expect(await res.clone().json()).not.toHaveProperty('accessToken');
    const cookies = res.headers.get('set-cookie') ?? '';
    expect(cookies).toContain('better-auth.session_token=sess_abc');
    expect(cookies).toContain(`${CSRF}=`);
  });

  it.each([
    ['check', checkSignup],
    ['verify', createGuest],
  ])('guards and reports failures on %s', async (path, route) => {
    const call = (headers = {}) =>
      route(req('POST', `/api/auth/guest-signup/${path}`, headers, contact));
    expect((await call({ origin: 'https://evil.example' })).status).toBe(403);
    expect(mockForward).not.toHaveBeenCalled();

    mockForward.mockResolvedValueOnce(
      gw(
        {
          code: 'conflict',
          message: 'Taken',
          status: 409,
          requestId: 'r',
          fieldErrors: { email: ['Taken'] },
        },
        { status: 409 },
      ),
    );
    const taken = await call();
    expect(taken.status).toBe(409);
    expect(taken.headers.get('set-cookie')).toBeNull();
    // The form names the contact that is taken.
    expect(await taken.json()).toMatchObject({ fieldErrors: { email: ['Taken'] } });

    mockForward.mockRejectedValueOnce(new Error('ECONNREFUSED'));
    expect((await call()).status).toBe(502);
  });
});

describe('POST /api/auth/logout', () => {
  it('requires CSRF', async () => {
    const res = await logout(req('POST', '/api/auth/logout'));
    expect(res.status).toBe(403);
    expect(mockForward).not.toHaveBeenCalled();
  });

  it('revokes via the gateway and expires both cookies', async () => {
    mockForward.mockResolvedValue(gw(null, { status: 204 }));
    const res = await logout(req('POST', '/api/auth/logout', csrfHeaders));

    expect(res.status).toBe(204);
    expect(mockForward).toHaveBeenCalledWith(
      '/api/v2/auth/logout',
      expect.objectContaining({ method: 'POST' }),
    );
    const cookies = (res.headers.get('set-cookie') ?? '').toLowerCase();
    expect(cookies).toContain('better-auth.session_token=;');
    expect(cookies).toContain('max-age=0');
    expect(cookies).toContain(`${CSRF}=;`);
  });

  it('still expires the cookie when the gateway call fails', async () => {
    mockForward.mockRejectedValue(new Error('down'));
    const res = await logout(req('POST', '/api/auth/logout', csrfHeaders));

    expect(res.status).toBe(204);
    const cookies = (res.headers.get('set-cookie') ?? '').toLowerCase();
    expect(cookies).toContain('better-auth.session_token=;');
    expect(cookies).toContain('httponly');
    expect(cookies).toContain('max-age=0');
  });

  it('still expires the cookie when the gateway answers 500', async () => {
    mockForward.mockResolvedValue(
      gw({ code: 'server', message: 'x', status: 500 }, { status: 500 }),
    );
    const res = await logout(req('POST', '/api/auth/logout', csrfHeaders));
    expect(res.status).toBe(204);
    expect((res.headers.get('set-cookie') ?? '').toLowerCase()).toContain('max-age=0');
  });
});

describe('POST /api/auth/refresh', () => {
  it('re-scopes the refreshed cookie', async () => {
    mockForward.mockResolvedValue(gw(AUTH_BODY, { headers: { 'set-cookie': SESSION_SET_COOKIE } }));
    const res = await refresh(req('POST', '/api/auth/refresh', csrfHeaders));
    expect(res.status).toBe(200);
    expect(await res.clone().json()).not.toHaveProperty('accessToken');
    expect(res.headers.get('set-cookie') ?? '').toContain('sess_abc');
  });

  it('marks the refreshed session Secure on HTTPS and prevents caching', async () => {
    mockForward.mockResolvedValue(gw(AUTH_BODY, { headers: { 'set-cookie': SESSION_SET_COOKIE } }));
    const secureRequest = new NextRequest('https://guest.example/api/auth/refresh', {
      method: 'POST',
      headers: {
        origin: 'https://guest.example',
        cookie: `${CSRF}=tok; better-auth.session_token=sess`,
        'x-csrf-token': 'tok',
      },
    });

    const res = await refresh(secureRequest);
    expect(res.headers.get('cache-control')).toBe('private, no-store');
    expect(res.headers.get('set-cookie') ?? '').toContain('Secure');
  });

  it('clears the dead cookies on a 401', async () => {
    mockForward.mockResolvedValue(
      gw(
        { code: 'unauthorized', message: 'expired', status: 401, requestId: 'r' },
        { status: 401 },
      ),
    );
    const res = await refresh(req('POST', '/api/auth/refresh', csrfHeaders));
    expect(res.status).toBe(401);
    expect((res.headers.get('set-cookie') ?? '').toLowerCase()).toContain('max-age=0');
  });

  it('requires CSRF', async () => {
    expect((await refresh(req('POST', '/api/auth/refresh'))).status).toBe(403);
  });
});

describe('GET /api/auth/session', () => {
  it('returns the session with no-store', async () => {
    mockForward.mockResolvedValue(gw({ user: AUTH_BODY.user, expiresAt: 1_900_000_000_000 }));
    const res = await session(
      req('GET', '/api/auth/session', { cookie: 'better-auth.session_token=s' }),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('private, no-store');
  });

  it('maps a gateway 401 to unauthorized and expires the cookies', async () => {
    mockForward.mockResolvedValue(
      gw({ code: 'unauthorized', message: 'x', status: 401 }, { status: 401 }),
    );
    const res = await session(req('GET', '/api/auth/session'));
    expect(res.status).toBe(401);
    await expect(res.json()).resolves.toMatchObject({ code: 'unauthorized' });
    expect((res.headers.get('set-cookie') ?? '').toLowerCase()).toContain('max-age=0');
  });
});

describe('POST /api/auth/forgot-password', () => {
  it('returns the same constant ack whatever the upstream says', async () => {
    mockForward.mockResolvedValueOnce(gw({ status: true, message: 'A' }));
    const a = await forgotPassword(
      req('POST', '/api/auth/forgot-password', {}, { email: 'known@x.com' }),
    );
    mockForward.mockResolvedValueOnce(gw({ status: true, message: 'B different' }));
    const b = await forgotPassword(
      req('POST', '/api/auth/forgot-password', {}, { email: 'ghost@x.com' }),
    );

    expect(a.status).toBe(200);
    expect(b.status).toBe(200);
    expect(await a.json()).toEqual(await b.json());
    expect(mockForward).toHaveBeenCalledWith('/api/v2/auth/forgot-password', {
      method: 'POST',
      body: { email: 'known@x.com' },
      headers: { origin: ORIGIN },
    });
  });

  it('hides account-dependent upstream failures behind a generic 502', async () => {
    mockForward.mockResolvedValue(
      gw(
        { code: 'not_found', message: 'No such user', status: 404, requestId: 'r' },
        { status: 404 },
      ),
    );
    const res = await forgotPassword(
      req('POST', '/api/auth/forgot-password', {}, { email: 'ghost@x.com' }),
    );
    expect(res.status).toBe(502);
    expect(JSON.stringify(await res.json())).not.toContain('No such user');
  });

  it('passes validation and throttling errors through, with Retry-After', async () => {
    mockForward.mockResolvedValueOnce(
      gw(
        { code: 'validation', message: 'Bad email', status: 400, requestId: 'r' },
        { status: 400 },
      ),
    );
    expect(
      (await forgotPassword(req('POST', '/api/auth/forgot-password', {}, { email: 'x' }))).status,
    ).toBe(400);

    mockForward.mockResolvedValueOnce(
      gw(
        { code: 'rate_limited', message: 'Slow', status: 429, requestId: 'r' },
        { status: 429, headers: { 'retry-after': '60' } },
      ),
    );
    const limited = await forgotPassword(
      req('POST', '/api/auth/forgot-password', {}, { email: 'a@x.com' }),
    );
    expect(limited.status).toBe(429);
    expect(limited.headers.get('retry-after')).toBe('60');
  });

  it('rejects cross-origin', async () => {
    const res = await forgotPassword(
      req(
        'POST',
        '/api/auth/forgot-password',
        { origin: 'http://evil.example' },
        { email: 'a@x.com' },
      ),
    );
    expect(res.status).toBe(403);
    expect(mockForward).not.toHaveBeenCalled();
  });
});

describe('POST /api/auth/reset-password', () => {
  it('forwards token + password and acks without echoing the token', async () => {
    mockForward.mockResolvedValue(gw({ status: true }));
    const res = await resetPassword(
      req(
        'POST',
        '/api/auth/reset-password',
        {},
        { token: 'secret-tok', newPassword: 'newpassword1' },
      ),
    );
    expect(res.status).toBe(200);
    expect(JSON.stringify(await res.json())).not.toContain('secret-tok');
    expect(mockForward.mock.calls[0]?.[0]).toBe('/api/v2/auth/reset-password');
  });

  it('maps an invalid-token error through as the flat envelope', async () => {
    mockForward.mockResolvedValue(
      gw(
        { code: 'validation', message: 'Invalid token', status: 400, requestId: 'r' },
        { status: 400 },
      ),
    );
    const res = await resetPassword(
      req('POST', '/api/auth/reset-password', {}, { token: 't', newPassword: 'newpassword1' }),
    );
    expect(res.status).toBe(400);
    await expect(res.json()).resolves.toMatchObject({
      code: 'validation',
      message: 'Invalid token',
    });
  });

  it('never logs the token', async () => {
    const spies = [
      vi.spyOn(console, 'log').mockImplementation(() => undefined),
      vi.spyOn(console, 'error').mockImplementation(() => undefined),
    ];
    mockForward.mockResolvedValue(gw({ status: true }));
    await resetPassword(
      req(
        'POST',
        '/api/auth/reset-password',
        {},
        { token: 'secret-tok', newPassword: 'newpassword1' },
      ),
    );
    for (const spy of spies) {
      expect(JSON.stringify(spy.mock.calls)).not.toContain('secret-tok');
      spy.mockRestore();
    }
  });
});
