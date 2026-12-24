import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { GET as getTicket } from './[ticketId]/route';
import { GET, POST } from './route';

const URL_BASE = 'http://localhost:3000/api/help/tickets';

function stubGateway() {
  const cookies: (string | null)[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn((_url: string, init?: RequestInit) => {
      cookies.push(new Headers(init?.headers).get('cookie'));
      return Promise.resolve(Response.json({}));
    }),
  );
  return cookies;
}

describe('Help ticket routes', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends the session under both the development and production cookie names', async () => {
    const cookies = stubGateway();
    const headers = { cookie: 'better-auth.session_token=signed.value' };

    await GET(new NextRequest(URL_BASE, { headers }));
    await POST(new NextRequest(URL_BASE, { method: 'POST', headers, body: '{}' }));
    await getTicket(new NextRequest(`${URL_BASE}/t1`, { headers }), {
      params: Promise.resolve({ ticketId: 't1' }),
    });

    const expected =
      'better-auth.session_token=signed.value; __Secure-better-auth.session_token=signed.value';
    expect(cookies).toEqual([expected, expected, expected]);
  });

  it('sends no cookie for a signed-out visitor', async () => {
    const cookies = stubGateway();
    await GET(new NextRequest(URL_BASE));
    expect(cookies).toEqual([null]);
  });
});
