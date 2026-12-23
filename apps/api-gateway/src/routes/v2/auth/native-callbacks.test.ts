import Fastify from 'fastify';
import { describe, expect, it, vi } from 'vitest';

import rateLimit from '../../../plugins/rate-limit.js';

import { registerNativeCallbacks } from './native-callbacks.js';

import type { BetterAuthInstance } from '../../../plugins/auth.js';

describe('native callback HTTP bridge', () => {
  it('preserves the callback query and separate cookies without exposing other native APIs', async () => {
    const handler = vi.fn(
      async (_request: Request) =>
        new Response(null, {
          status: 302,
          headers: [
            ['location', 'http://localhost:3000/reset-password?token=synthetic'],
            ['set-cookie', 'one=1; HttpOnly'],
            ['set-cookie', 'two=2; HttpOnly'],
          ],
        }),
    );
    const app = Fastify();
    await app.register(rateLimit, { enabled: true });
    await app.register(
      async (instance) =>
        registerNativeCallbacks(instance, { handler } as unknown as BetterAuthInstance),
      { prefix: '/api/v2/auth' },
    );
    const result = await app.inject(
      '/api/v2/auth/reset-password/synthetic?callbackURL=http%3A%2F%2Flocalhost%3A3000',
    );
    expect(result.statusCode).toBe(302);
    expect(handler.mock.calls[0]?.[0].url).toContain(
      '/api/v2/auth/reset-password/synthetic?callbackURL=',
    );
    expect(result.headers['set-cookie']).toHaveLength(2);
    expect(result.headers['cache-control']).toBe('no-store');
    expect((await app.inject('/api/v2/auth/delete-user')).statusCode).toBe(404);
    await app.close();
  });

  it("turns Apple's form POST into a GET on the configured frontend callback, keeping only callback fields", async () => {
    vi.stubEnv('APPLE_CLIENT_ID', 'com.example.guest.web');
    vi.stubEnv('APPLE_CLIENT_SECRET', 'synthetic-secret-jwt');
    vi.stubEnv('APPLE_REDIRECT_URI', 'https://guest.example/api/auth/apple/callback');
    const handler = vi.fn();
    const app = Fastify();
    await app.register(rateLimit, { enabled: true });
    await app.register(
      async (instance) =>
        registerNativeCallbacks(instance, { handler } as unknown as BetterAuthInstance),
      { prefix: '/api/v2/auth' },
    );
    try {
      const result = await app.inject({
        method: 'POST',
        url: '/api/v2/auth/callback/apple',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        payload: 'code=synthetic-code&state=synthetic-state&user=%7B%7D&injected=evil',
      });
      expect(result.statusCode).toBe(302);
      const location = new URL(String(result.headers.location));
      expect(location.origin + location.pathname).toBe(
        'https://guest.example/api/auth/apple/callback',
      );
      expect(Object.fromEntries(location.searchParams)).toEqual({
        code: 'synthetic-code',
        state: 'synthetic-state',
        user: '{}',
      });
      expect(result.headers['cache-control']).toBe('no-store');
      expect(handler).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllEnvs();
      await app.close();
    }
  });

  it('does not accept the Apple form POST when Apple is not configured', async () => {
    vi.stubEnv('APPLE_CLIENT_ID', undefined);
    vi.stubEnv('APPLE_CLIENT_SECRET', undefined);
    vi.stubEnv('APPLE_REDIRECT_URI', undefined);
    const app = Fastify();
    await app.register(rateLimit, { enabled: true });
    await app.register(
      async (instance) =>
        registerNativeCallbacks(instance, { handler: vi.fn() } as unknown as BetterAuthInstance),
      { prefix: '/api/v2/auth' },
    );
    try {
      const result = await app.inject({
        method: 'POST',
        url: '/api/v2/auth/callback/apple',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        payload: 'code=x&state=y',
      });
      expect(result.statusCode).toBe(404);
    } finally {
      vi.unstubAllEnvs();
      await app.close();
    }
  });
});
