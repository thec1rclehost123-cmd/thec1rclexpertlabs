import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { POST as startApple } from '../route';

import { GET, POST } from './route';

const ORIGIN = 'http://localhost:3000';
const GATEWAY = 'https://api.c1rcle.test';
const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function redirect(location: string, setCookie?: string): Response {
  const headers = new Headers({ location });
  if (setCookie) headers.append('set-cookie', setCookie);
  return new Response(null, { status: 302, headers });
}

describe('POST /api/auth/apple', () => {
  it('asks the gateway for Apple with a safe next path and returns the Apple URL', async () => {
    fetchMock.mockResolvedValue(
      Response.json(
        { url: 'https://appleid.apple.com/auth/authorize?x=1' },
        { headers: { 'set-cookie': 'better-auth.state=s1; Path=/; HttpOnly' } },
      ),
    );
    const res = await startApple(
      new NextRequest(`${ORIGIN}/api/auth/apple`, {
        method: 'POST',
        headers: { origin: ORIGIN, 'content-type': 'application/json' },
        body: JSON.stringify({ next: 'https://evil.example' }),
      }),
    );

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ url: 'https://appleid.apple.com/auth/authorize?x=1' });
    expect(res.headers.get('set-cookie')).toMatch(/better-auth\.state=s1/);
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe(`${GATEWAY}/api/v2/auth/apple`);
    expect(JSON.parse(init?.body as string)).toEqual({ next: '/profile' });
  });

  it('refuses a provider URL that is not Apple', async () => {
    fetchMock.mockResolvedValue(Response.json({ url: 'https://evil.example/auth' }));
    const res = await startApple(
      new NextRequest(`${ORIGIN}/api/auth/apple`, {
        method: 'POST',
        headers: { origin: ORIGIN },
        body: JSON.stringify({ next: '/explore' }),
      }),
    );
    expect(res.status).toBe(502);
  });

  it('rejects a cross-origin start', async () => {
    const res = await startApple(
      new NextRequest(`${ORIGIN}/api/auth/apple`, {
        method: 'POST',
        headers: { origin: 'https://evil.example' },
        body: JSON.stringify({ next: '/explore' }),
      }),
    );
    expect(res.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('POST /api/auth/apple/callback (Apple form_post)', () => {
  const form = 'code=abc&state=xyz';

  function applePost(body = form, contentType = 'application/x-www-form-urlencoded') {
    return new NextRequest(`${ORIGIN}/api/auth/apple/callback`, {
      method: 'POST',
      headers: { 'content-type': contentType, origin: 'https://appleid.apple.com' },
      body,
    });
  }

  it('forwards the raw form and passes the gateway 302 straight through', async () => {
    fetchMock.mockResolvedValue(redirect(`${ORIGIN}/api/auth/apple/callback?code=abc&state=xyz`));
    const res = await POST(applePost());

    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe(
      `${ORIGIN}/api/auth/apple/callback?code=abc&state=xyz`,
    );
    expect(res.headers.get('cache-control')).toBe('no-store');
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe(`${GATEWAY}/api/v2/auth/callback/apple`);
    expect(init?.method).toBe('POST');
    expect(init?.body).toBe(form);
    expect(init?.redirect).toBe('manual');
    expect(new Headers(init?.headers).get('content-type')).toBe(
      'application/x-www-form-urlencoded',
    );
  });

  it('fails to /login?reason=apple when the gateway does not redirect back here', async () => {
    fetchMock.mockResolvedValue(redirect('https://evil.example/steal'));
    const res = await POST(applePost());
    expect(res.status).toBe(303);
    expect(res.headers.get('location')).toBe(`${ORIGIN}/login?reason=apple`);
  });

  it('fails without calling the gateway for a non-form body', async () => {
    const res = await POST(applePost('{}', 'application/json'));
    expect(res.headers.get('location')).toBe(`${ORIGIN}/login?reason=apple`);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('fails when the gateway is unreachable', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));
    const res = await POST(applePost());
    expect(res.headers.get('location')).toBe(`${ORIGIN}/login?reason=apple`);
  });
});

describe('GET /api/auth/apple/callback', () => {
  function appleGet(query = '?code=abc&state=xyz') {
    return new NextRequest(`${ORIGIN}/api/auth/apple/callback${query}`, {
      headers: { cookie: 'better-auth.state=s1' },
    });
  }

  it('proxies with cookies, re-scopes the session and redirects to the next path', async () => {
    fetchMock.mockResolvedValue(
      redirect(
        `${ORIGIN}/tickets`,
        '__Secure-better-auth.session_token=tok; Domain=api.c1rcle.test; Path=/; HttpOnly; Secure',
      ),
    );
    const res = await GET(appleGet());

    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe(`${ORIGIN}/tickets`);
    expect(res.headers.get('cache-control')).toBe('no-store');
    const cookies = res.headers.getSetCookie().join('\n');
    expect(cookies).toMatch(/^better-auth\.session_token=tok/m);
    expect(cookies).not.toMatch(/Domain=/i);
    expect(cookies).toMatch(/guest\.c1rcle\.csrf=/);

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe(`${GATEWAY}/api/v2/auth/callback/apple?code=abc&state=xyz`);
    const cookie = new Headers(init?.headers).get('cookie') ?? '';
    expect(cookie).toContain('better-auth.state=s1');
    expect(cookie).toContain('__Secure-better-auth.state=s1');
  });

  it('turns a provider error into /login?reason=apple', async () => {
    fetchMock.mockResolvedValue(redirect(`${ORIGIN}/login?reason=apple&error=access_denied`));
    const res = await GET(appleGet('?error=user_cancelled_authorize'));
    expect(res.headers.get('location')).toBe(`${ORIGIN}/login?reason=apple`);
    expect(res.headers.getSetCookie()).toEqual([]);
  });

  it('refuses a cross-origin redirect from the gateway', async () => {
    fetchMock.mockResolvedValue(redirect('https://evil.example/'));
    const res = await GET(appleGet());
    expect(res.headers.get('location')).toBe(`${ORIGIN}/login?reason=apple`);
  });
});
