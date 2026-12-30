import { MemoryStaffRotationStore } from '@c1rcle/core/domain';
import { betterAuth } from 'better-auth';
import { memoryAdapter } from 'better-auth/adapters/memory';
import { bearer } from 'better-auth/plugins';
import Fastify from 'fastify';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { OrganizationService } from '@c1rcle/core/application';

import { GUEST_SESSION_COOKIE_MAX_AGE_SECONDS } from '../../../lib/auth/guest-session-cookie.js';
import rateLimitPlugin from '../../../plugins/rate-limit.js';
import validateV2Plugin from '../../../plugins/validate-v2.js';

import { registerNativeCallbacks } from './native-callbacks.js';

import authRoutes from './index.js';

import type { BetterAuthInstance } from '../../../plugins/auth.js';

const DAY = 24 * 60 * 60 * 1000;
const password = 'Synthetic-password-16';

/** The real Better Auth session engine, on an in-memory database. */
async function harness() {
  const auth = betterAuth({
    secret: 'synthetic-secret-for-tests-only-32chars',
    baseURL: 'http://localhost:8080',
    basePath: '/api/v2/auth',
    database: memoryAdapter({ user: [], session: [], account: [], verification: [] }),
    emailAndPassword: { enabled: true },
    user: { additionalFields: { role: { type: 'string' } } },
    plugins: [bearer()],
  }) as unknown as BetterAuthInstance;
  const app = Fastify();
  await app.register(validateV2Plugin);
  await app.register(rateLimitPlugin, { enabled: false });
  await app.register(
    async (instance) =>
      authRoutes(instance, {
        auth,
        rotationStore: new MemoryStaffRotationStore(),
        organizations: {} as OrganizationService,
      }),
    { prefix: '/api/v2/auth' },
  );
  const signUp = async (path: string) => {
    const response = await app.inject({
      method: 'POST',
      url: `/api/v2/auth${path}`,
      payload: { email: 'someone@example.test', password, displayName: 'Synthetic' },
    });
    expect(response.statusCode).toBe(201);
    return String(response.headers['set-cookie']);
  };
  const call = (method: 'GET' | 'POST', path: string, setCookie: string) =>
    app.inject({
      method,
      url: `/api/v2/auth${path}`,
      headers: { cookie: setCookie.split(';')[0] ?? '' },
    });
  return { app, auth, signUp, call };
}

describe('guest session cookie lifetime', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('keeps an active guest signed in past 7 days, and still expires an idle one', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const start = Date.now();
    const { app, signUp, call } = await harness();
    const cookie = await signUp('/signup');
    expect(cookie).toContain(`Max-Age=${GUEST_SESSION_COOKIE_MAX_AGE_SECONDS};`);
    expect(cookie).toContain('HttpOnly');
    for (const day of [3, 6, 9, 12]) {
      vi.setSystemTime(start + day * DAY);
      expect((await call('GET', '/session', cookie)).statusCode).toBe(200);
    }
    vi.setSystemTime(start + 20 * DAY);
    expect((await call('GET', '/session', cookie)).statusCode).toBe(401);
    await app.close();
  });

  it('still clears the cookie and revokes the session on logout', async () => {
    const { app, signUp, call } = await harness();
    const cookie = await signUp('/signup');
    const logout = await call('POST', '/logout', cookie);
    expect(logout.statusCode).toBe(204);
    expect(String(logout.headers['set-cookie'])).toContain('Max-Age=0');
    expect((await call('GET', '/session', cookie)).statusCode).toBe(401);
    await app.close();
  });

  it('leaves the partner cookie at 7 days', async () => {
    const { app, signUp } = await harness();
    expect(await signUp('/partner/signup')).toContain('Max-Age=604800;');
    await app.close();
  });

  it.each([
    {
      role: 'guest',
      location: 'http://localhost:3000/explore',
      session: [
        `__Secure-better-auth.session_token=t.s; Max-Age=${GUEST_SESSION_COOKIE_MAX_AGE_SECONDS}; Path=/`,
      ],
      signOuts: 0,
    },
    {
      role: 'partner',
      location: 'http://localhost:3000/login?error=partner_email',
      session: [],
      signOuts: 1,
    },
  ])('social callback for a $role account', async ({ role, location, session, signOuts }) => {
    const signOut = vi.fn(async () => ({ success: true }));
    const auth = {
      handler: async () =>
        new Response(null, {
          status: 302,
          headers: [
            ['location', 'http://localhost:3000/explore'],
            ['set-cookie', 'better-auth.state=; Max-Age=0; Path=/'],
            ['set-cookie', '__Secure-better-auth.session_token=t.s; Max-Age=604800; Path=/'],
          ],
        }),
      api: { getSession: async () => ({ user: { id: 'u', role } }), signOut },
    } as unknown as BetterAuthInstance;
    const app = Fastify();
    await app.register(rateLimitPlugin, { enabled: false });
    await app.register(async (instance) => registerNativeCallbacks(instance, auth));
    const response = await app.inject('/callback/google?code=x&state=y');
    expect([response.headers['set-cookie']].flat()).toEqual([
      'better-auth.state=; Max-Age=0; Path=/',
      ...session,
    ]);
    expect(response.headers.location).toBe(location);
    expect(signOut).toHaveBeenCalledTimes(signOuts);
    await app.close();
  });
});
