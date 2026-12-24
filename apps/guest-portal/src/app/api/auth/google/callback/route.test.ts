import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { POST as startGoogle } from '../route';

import { GET } from './route';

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

function start(next: string, origin = ORIGIN) {
  return startGoogle(
    new NextRequest(`${ORIGIN}/api/auth/google`, {
      method: 'POST',
      headers: { origin, 'content-type': 'application/json' },
      body: JSON.stringify({ next }),
    }),
  );
}

describe('POST /api/auth/google', () => {
  it('asks the gateway for Google with a safe next path and returns the Google URL', async () => {
    fetchMock.mockResolvedValue(
      Response.json(
        { url: 'https://accounts.google.com/o/oauth2/v2/auth?x=1' },
        { headers: { 'set-cookie': 'better-auth.state=s1; Path=/; HttpOnly' } },
      ),
    );
    const res = await start('https://evil.example');

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ url: 'https://accounts.google.com/o/oauth2/v2/auth?x=1' });
    expect(res.headers.get('set-cookie')).toMatch(/better-auth\.state=s1/);
    expect(res.headers.get('cache-control')).toBe('no-store');
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe(`${GATEWAY}/api/v2/auth/google`);
    expect(JSON.parse(init?.body as string)).toEqual({ next: '/profile' });
  });

  it('keeps a safe relative next path', async () => {
    fetchMock.mockResolvedValue(
      Response.json({ url: 'https://accounts.google.com/o/oauth2/v2/auth?x=1' }),
    );
    await start('/tickets');
    const [, init] = fetchMock.mock.calls[0] ?? [];
    expect(JSON.parse(init?.body as string)).toEqual({ next: '/tickets' });
  });

  it('refuses a provider URL that is not Google', async () => {
    fetchMock.mockResolvedValue(Response.json({ url: 'https://evil.example/auth' }));
    const res = await start('/explore');
    expect(res.status).toBe(502);
  });

  it('reports unavailable when Google is not configured on the gateway', async () => {
    fetchMock.mockResolvedValue(Response.json({ message: 'not configured' }, { status: 404 }));
    const res = await start('/explore');
    expect(res.status).toBe(502);
  });

  it('rejects a cross-origin start', async () => {
    const res = await start('/explore', 'https://evil.example');
    expect(res.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('GET /api/auth/google/callback', () => {
  function googleGet(query = '?code=abc&state=xyz') {
    return new NextRequest(`${ORIGIN}/api/auth/google/callback${query}`, {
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
    const res = await GET(googleGet());

    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe(`${ORIGIN}/tickets`);
    expect(res.headers.get('cache-control')).toBe('no-store');
    const cookies = res.headers.getSetCookie().join('\n');
    expect(cookies).toMatch(/^better-auth\.session_token=tok/m);
    expect(cookies).not.toMatch(/Domain=/i);
    expect(cookies).toMatch(/guest\.c1rcle\.csrf=/);

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe(`${GATEWAY}/api/v2/auth/callback/google?code=abc&state=xyz`);
    const cookie = new Headers(init?.headers).get('cookie') ?? '';
    expect(cookie).toContain('better-auth.state=s1');
    expect(cookie).toContain('__Secure-better-auth.state=s1');
  });

  it('turns a provider error into /login?reason=google', async () => {
    fetchMock.mockResolvedValue(redirect(`${ORIGIN}/login?error=access_denied`));
    const res = await GET(googleGet('?error=access_denied'));
    expect(res.headers.get('location')).toBe(`${ORIGIN}/login?reason=google`);
    expect(res.headers.getSetCookie()).toEqual([]);
  });

  it('refuses a cross-origin redirect from the gateway', async () => {
    fetchMock.mockResolvedValue(redirect('https://evil.example/'));
    const res = await GET(googleGet());
    expect(res.headers.get('location')).toBe(`${ORIGIN}/login?reason=google`);
  });

  it('fails to /login?reason=google when the gateway is unreachable', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));
    const res = await GET(googleGet());
    expect(res.headers.get('location')).toBe(`${ORIGIN}/login?reason=google`);
  });
});
