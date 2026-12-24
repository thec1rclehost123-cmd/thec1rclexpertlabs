import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { forwardToGateway } from '@/lib/bff/auth-proxy';

import { GET as callback, POST as formCallback } from './callback/route';
import { POST as start } from './route';

vi.mock('@/lib/bff/auth-proxy', async (original) => ({
  // eslint-disable-next-line @typescript-eslint/consistent-type-imports -- typed Vitest mock factory
  ...(await original<typeof import('@/lib/bff/auth-proxy')>()),
  forwardToGateway: vi.fn(),
}));
const forward = vi.mocked(forwardToGateway);
const origin = 'https://guest.example';
beforeEach(() => vi.resetAllMocks());

function begin(url: string, from = origin) {
  forward.mockResolvedValueOnce(Response.json({ url }));
  return start(
    new NextRequest(`${origin}/api/auth/apple`, {
      method: 'POST',
      headers: { origin: from },
      body: JSON.stringify({ next: '/tickets' }),
    }),
  );
}
function form(body: string) {
  return formCallback(
    new NextRequest(`${origin}/api/auth/apple/callback`, {
      method: 'POST',
      headers: {
        origin: 'https://appleid.apple.com',
        'sec-fetch-site': 'cross-site',
        'content-type': 'application/x-www-form-urlencoded',
      },
      body,
    }),
  );
}

describe('Guest Apple BFF', () => {
  it('starts only at Apple', async () => {
    const url = 'https://appleid.apple.com/auth/authorize?state=synthetic';
    const ok = await begin(url);
    expect(await ok.json()).toEqual({ url });
    expect(forward).toHaveBeenCalledWith('/api/v2/auth/apple', {
      method: 'POST',
      body: { next: '/tickets' },
      headers: { origin },
    });
    expect((await begin('https://accounts.google.com/')).status).toBe(502);
    expect((await begin('https://attacker.example/')).status).toBe(502);
    expect((await begin(url, 'https://attacker.example')).status).toBe(403);
  });

  it('turns the Apple form into a GET with only the known fields', async () => {
    const response = await form('code=c1&state=s1&id_token=secret&next=evil');
    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe(
      `${origin}/api/auth/apple/callback?code=c1&state=s1`,
    );
    expect(forward).not.toHaveBeenCalled();
  });

  it.each(['', 'code=c1', `state=s1&code=${'x'.repeat(17_000)}`])(
    'rejects an unusable Apple form',
    async (body) => {
      expect((await form(body)).headers.get('location')).toBe(`${origin}/login?reason=apple`);
    },
  );

  it('establishes the ordinary session and CSRF cookies', async () => {
    forward.mockResolvedValueOnce(
      new Response(null, {
        status: 302,
        headers: {
          location: `${origin}/tickets`,
          'set-cookie': '__Secure-better-auth.session_token=synthetic; HttpOnly; Path=/',
        },
      }),
    );
    const response = await callback(
      new NextRequest(`${origin}/api/auth/apple/callback?code=c1&state=s1`, {
        headers: { cookie: 'better-auth.state=synthetic' },
      }),
    );
    expect(forward.mock.calls[0]?.[0]).toBe('/api/v2/auth/callback/apple?code=c1&state=s1');
    expect(forward.mock.calls[0]?.[1].cookie).toContain('__Secure-better-auth.state=synthetic');
    expect(response.headers.get('location')).toBe(`${origin}/auth/continue?next=%2Ftickets`);
    expect(response.headers.get('set-cookie')).toContain('better-auth.session_token=synthetic');
    expect(response.headers.get('set-cookie')).toContain('guest.c1rcle.csrf=');
  });

  it('returns to sign-in when the guest cancels', async () => {
    forward.mockResolvedValueOnce(
      new Response(null, {
        status: 302,
        headers: { location: `${origin}/login?reason=apple&error=user_cancelled_authorize` },
      }),
    );
    const response = await callback(
      new NextRequest(`${origin}/api/auth/apple/callback?error=user_cancelled_authorize&state=s1`),
    );
    expect(response.headers.get('location')).toBe(`${origin}/login?reason=apple`);
    expect(response.headers.get('set-cookie')).toBeNull();
  });
});
