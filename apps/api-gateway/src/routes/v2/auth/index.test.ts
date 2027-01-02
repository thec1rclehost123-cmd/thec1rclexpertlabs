import { OrganizationService, type ServiceDeps } from '@c1rcle/core/application';
import {
  MemoryStaffRotationStore,
  createInvitation as makeDomainInvitation,
} from '@c1rcle/core/domain';
import { MemoryInvitationRepository } from '@c1rcle/core/infrastructure';
import Fastify from 'fastify';
import { describe, expect, it, vi } from 'vitest';

import type { UserPanel } from '@c1rcle/core/domain';

import {
  TEMPORARY_PASSWORD_EXPIRED_MESSAGE,
  guestOnlyEmailOtpSender,
} from '../../../plugins/auth.js';
import rateLimitPlugin from '../../../plugins/rate-limit.js';
import validateV2Plugin from '../../../plugins/validate-v2.js';
import { panelAuthOf } from '../../../test-utils/panel-auth.js';

import authRoutes from './index.js';

import type { BetterAuthInstance } from '../../../plugins/auth.js';
import type { FastifyInstance } from 'fastify';

/**
 * The auth routes only build a real Better Auth instance on
 * `STORAGE_DRIVER=firestore`, so these tests inject a fake `auth` whose
 * `api.signInEmail` / `api.signUpEmail` return the failure `Response` Better
 * Auth would. The point of interest is `forwardAuthErrorResponse`: on the
 * `login` path every 4xx must collapse to one constant body (no
 * account-existence oracle — spec §11.7 / D-024).
 */

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function fakeAuth(overrides: {
  signInEmail?: () => Promise<Response>;
  signUpEmail?: () => Promise<Response>;
  getSession?: (options?: { headers?: Headers }) => Promise<{
    user: { id: string; email: string; name: string; role?: string };
    session: { token: string };
  } | null>;
  changePassword?: () => Promise<unknown>;
  requestPasswordReset?: (input: {
    body: { email: string; redirectTo?: string };
  }) => Promise<{ status: true; message: string }>;
  resetPassword?: () => Promise<{ status: true }>;
  updateUser?: (userId: string, data: object) => Promise<unknown>;
}): BetterAuthInstance {
  return {
    $context: Promise.resolve({
      internalAdapter: {
        updateUser: overrides.updateUser ?? (() => Promise.resolve(null)),
        findUserByEmail: () => Promise.resolve(null),
        findVerificationValue: () => Promise.resolve(null),
      },
    }),
    api: {
      signInEmail: overrides.signInEmail ?? (() => Promise.resolve(jsonResponse(401, {}))),
      signUpEmail: overrides.signUpEmail ?? (() => Promise.resolve(jsonResponse(400, {}))),
      getSession: overrides.getSession ?? (() => Promise.resolve(null)),
      changePassword: overrides.changePassword ?? (() => Promise.resolve({ status: true })),
      requestPasswordReset:
        overrides.requestPasswordReset ??
        (() => Promise.resolve({ status: true, message: 'If this email exists in our system' })),
      resetPassword: overrides.resetPassword ?? (() => Promise.resolve({ status: true })),
    },
  } as unknown as BetterAuthInstance;
}

function sessionFor(userId: string, role = 'partner') {
  return {
    user: { id: userId, email: 'staff@example.com', name: 'Staff', role },
    session: { token: 'sess_tok', expiresAt: new Date('2026-02-01T00:00:00.000Z') },
  };
}

/** Fresh invitation store + service per app — `listMyInvitations` only reads. */
function testOrganizations(): {
  organizations: OrganizationService;
  invitations: MemoryInvitationRepository;
} {
  const invitations = new MemoryInvitationRepository();
  const organizations = new OrganizationService({
    repositories: { invitations },
  } as unknown as ServiceDeps);
  return { organizations, invitations };
}

async function buildTestApp(
  auth: BetterAuthInstance,
  rateLimitEnabled = false,
  rotationStore = new MemoryStaffRotationStore(),
  signInPanels?: readonly UserPanel[],
): Promise<FastifyInstance> {
  // Fixed request id so two failure responses are byte-comparable.
  const app = Fastify({ genReqId: () => 'req_test', logger: false });
  await app.register(validateV2Plugin);
  await app.register(rateLimitPlugin, { enabled: rateLimitEnabled });
  await app.register(
    async (instance) =>
      authRoutes(instance, {
        auth: panelAuthOf(auth, signInPanels),
        rotationStore,
        organizations: testOrganizations().organizations,
      }),
    {
      prefix: '/api/v2/auth',
    },
  );
  return app;
}

describe('signup classification is controlled by the server', () => {
  it('returns no session credentials when the rotation flag cannot be read', async () => {
    const rotation = new MemoryStaffRotationStore();
    vi.spyOn(rotation, 'isRequired').mockRejectedValue(new Error('private rotation details'));
    const auth = fakeAuth({
      signInEmail: async () =>
        new Response('{}', {
          status: 200,
          headers: {
            'set-cookie': 'better-auth.session_token=synthetic; HttpOnly',
            'set-auth-token': 'synthetic',
          },
        }),
      getSession: async () => sessionFor('staff'),
    });
    const app = await buildTestApp(auth, false, rotation);
    const response = await app.inject({
      method: 'POST',
      url: '/api/v2/auth/login',
      payload: { email: 'staff@example.invalid', password: 'Synthetic-password-16' },
    });
    expect(response.statusCode).toBe(503);
    expect(response.headers['set-cookie']).toBeUndefined();
    expect(response.json()).not.toHaveProperty('accessToken');
    expect(response.body).not.toContain('private rotation details');
    await app.close();
  });

  const body = { email: 'signup@example.com', password: 'password123', displayName: 'Signup' };

  it.each([
    ['/signup', 'guest'],
    ['/partner/signup', 'partner'],
  ] as const)('%s creates only its intended account classification', async (path, role) => {
    const create = vi.fn(() => Promise.resolve(jsonResponse(201, {})));
    const app = await buildTestApp(
      fakeAuth({
        signUpEmail: create,
        getSession: () => Promise.resolve(sessionFor('user_signup', role)),
      }),
    );
    try {
      const response = await app.inject({
        method: 'POST',
        url: `/api/v2/auth${path}`,
        payload: body,
      });
      expect(response.statusCode).toBe(201);
      expect(create).toHaveBeenCalledWith(
        expect.objectContaining({
          body: { email: body.email, password: body.password, name: body.displayName },
        }),
      );
      expect(response.json().user.role).toBe(role);
    } finally {
      await app.close();
    }
  });

  it.each(['/signup', '/partner/signup'])(
    '%s rejects client-supplied roles before account creation',
    async (path) => {
      const create = vi.fn(() => Promise.resolve(jsonResponse(201, {})));
      const app = await buildTestApp(fakeAuth({ signUpEmail: create }));
      try {
        for (const fields of [
          { role: 'admin' },
          { role: 'partner' },
          { platformRole: 'admin' },
          { organizationRole: 'owner' },
        ]) {
          const response = await app.inject({
            method: 'POST',
            url: `/api/v2/auth${path}`,
            payload: { ...body, ...fields },
          });
          expect(response.statusCode).toBe(422);
        }
        expect(create).not.toHaveBeenCalled();
      } finally {
        await app.close();
      }
    },
  );

  it('shares the anonymous signup budget across both registration paths', async () => {
    const app = await buildTestApp(
      fakeAuth({
        signUpEmail: () => Promise.resolve(jsonResponse(201, {})),
        getSession: () => Promise.resolve(sessionFor('user_signup', 'guest')),
      }),
      true,
    );
    try {
      for (let i = 0; i < 10; i += 1) {
        const path = i % 2 === 0 ? '/signup' : '/partner/signup';
        expect(
          (
            await app.inject({
              method: 'POST',
              url: `/api/v2/auth${path}`,
              payload: body,
              headers: { 'x-organization-id': `unverified-${i}` },
            })
          ).statusCode,
        ).toBe(201);
      }
      expect(
        (await app.inject({ method: 'POST', url: '/api/v2/auth/partner/signup', payload: body }))
          .statusCode,
      ).toBe(429);
    } finally {
      await app.close();
    }
  });
});

describe('auth routes — lapsed temporary password', () => {
  it('tells a verified-but-expired new hire to ask for a resend, with a 403 the app can recognise', async () => {
    const app = await buildTestApp(
      fakeAuth({
        signInEmail: () =>
          Promise.resolve(jsonResponse(403, { message: TEMPORARY_PASSWORD_EXPIRED_MESSAGE })),
      }),
    );
    try {
      const res = await app.inject({
        method: 'POST',
        url: '/api/v2/auth/login',
        payload: { email: 'gate@example.com', password: 'Temp1234' },
      });
      expect(res.statusCode).toBe(403);
      expect(res.json()).toMatchObject({
        message: TEMPORARY_PASSWORD_EXPIRED_MESSAGE,
        details: { temporaryPasswordExpired: true },
      });
    } finally {
      await app.close();
    }
  });
});

describe('auth routes — login failure is not an account-existence oracle', () => {
  it('returns a byte-identical body for an unknown email and a wrong password', async () => {
    const unknownEmailApp = await buildTestApp(
      fakeAuth({
        signInEmail: () => Promise.resolve(jsonResponse(401, { message: 'User not found' })),
      }),
    );
    const wrongPasswordApp = await buildTestApp(
      fakeAuth({
        signInEmail: () => Promise.resolve(jsonResponse(401, { message: 'Invalid password' })),
      }),
    );

    const unknownEmail = await unknownEmailApp.inject({
      method: 'POST',
      url: '/api/v2/auth/login',
      payload: { email: 'nobody@example.com', password: 'whatever1' },
    });
    const wrongPassword = await wrongPasswordApp.inject({
      method: 'POST',
      url: '/api/v2/auth/login',
      payload: { email: 'partner@example.com', password: 'wrongpass1' },
    });

    // Better Auth answers a bad credential with 401; the gateway forwards that
    // status rather than collapsing it to 400, so a client can tell "wrong
    // password" from "malformed payload". The anti-oracle guarantee is carried
    // by the message/code, not by the status — see the next assertions.
    expect(unknownEmail.statusCode).toBe(401);
    expect(wrongPassword.statusCode).toBe(401);
    expect(unknownEmail.json().code).toBe('unauthorized');
    expect(wrongPassword.json().code).toBe('unauthorized');
    // The whole body, verbatim — message, code, status and requestId all match.
    expect(unknownEmail.body).toBe(wrongPassword.body);
    expect(unknownEmail.json().message).toBe(
      'The email or password is incorrect. Please check them and try again.',
    );
    expect(unknownEmail.json()).not.toHaveProperty('message', 'User not found');

    await unknownEmailApp.close();
    await wrongPasswordApp.close();
  });

  it('does not leak the provider message even when Better Auth returns a 400', async () => {
    const app = await buildTestApp(
      fakeAuth({
        signInEmail: () =>
          Promise.resolve(jsonResponse(400, { message: 'No account exists for this email' })),
      }),
    );
    const res = await app.inject({
      method: 'POST',
      url: '/api/v2/auth/login',
      payload: { email: 'nobody@example.com', password: 'whatever1' },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().message).toBe(
      'The email or password is incorrect. Please check them and try again.',
    );
    await app.close();
  });

  it('reports a database failure as 503, not as wrong credentials', async () => {
    const app = await buildTestApp(
      fakeAuth({
        signInEmail: () =>
          Promise.reject(
            Object.assign(new Error('8 RESOURCE_EXHAUSTED: Quota exceeded.'), { code: 8 }),
          ),
      }),
    );
    const res = await app.inject({
      method: 'POST',
      url: '/api/v2/auth/login',
      payload: { email: 'partner@example.com', password: 'correct-1' },
    });
    expect(res.statusCode).toBe(503);
    expect(res.json()).toMatchObject({
      code: 'server',
      message: 'Sign-in is temporarily unavailable. Please try again shortly.',
    });
    expect(res.body).not.toContain('Quota');
    await app.close();
  });

  it('still forwards the provider message on signup (the genericization is login-only)', async () => {
    const app = await buildTestApp(
      fakeAuth({
        signUpEmail: () =>
          Promise.resolve(jsonResponse(400, { message: 'Email already registered' })),
      }),
    );
    const res = await app.inject({
      method: 'POST',
      url: '/api/v2/auth/signup',
      payload: { email: 'taken@example.com', password: 'longenough1', displayName: 'Taken' },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().message).toBe('Email already registered');
    await app.close();
  });

  it.each([
    ['/signup', 'This email is already registered. Please sign in instead.'],
    [
      '/partner/signup',
      'This email already has a partner account. Please log in, or use Forgot password.',
    ],
  ])('answers a duplicate email on %s with 409 and what to do next', async (path, message) => {
    const app = await buildTestApp(
      fakeAuth({
        signUpEmail: () =>
          Promise.resolve(
            jsonResponse(422, {
              code: 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL',
              message: 'User already exists. Use another email.',
            }),
          ),
      }),
    );
    const res = await app.inject({
      method: 'POST',
      url: `/api/v2/auth${path}`,
      payload: { email: 'taken@example.com', password: 'longenough1', displayName: 'Taken' },
    });
    expect(res.statusCode).toBe(409);
    expect(res.json()).toMatchObject({ code: 'conflict', message });
    await app.close();
  });
});

describe('auth routes — first-login password rotation', () => {
  async function buildRotationApp(
    rotationStore: MemoryStaffRotationStore,
    auth: BetterAuthInstance,
  ): Promise<FastifyInstance> {
    const app = Fastify({ genReqId: () => 'req_test', logger: false });
    await app.register(validateV2Plugin);
    await app.register(rateLimitPlugin, { enabled: false });
    await app.register(
      async (instance) =>
        authRoutes(instance, {
          auth: panelAuthOf(auth),
          rotationStore,
          organizations: testOrganizations().organizations,
        }),
      {
        prefix: '/api/v2/auth',
      },
    );
    return app;
  }

  it('clears the rotation flag on a successful change and returns a fresh session', async () => {
    const rotationStore = new MemoryStaffRotationStore();
    await rotationStore.setRequired('user_staff', true);
    const app = await buildRotationApp(
      rotationStore,
      fakeAuth({
        getSession: () => Promise.resolve(sessionFor('user_staff')),
        changePassword: () => Promise.resolve({ status: true }),
        signInEmail: () =>
          Promise.resolve(
            new Response(JSON.stringify({ ok: true }), {
              status: 200,
              headers: { 'content-type': 'application/json', 'set-auth-token': 'tok_fresh' },
            }),
          ),
      }),
    );

    const res = await app.inject({
      method: 'POST',
      url: '/api/v2/auth/change-password',
      payload: { currentPassword: 'TempPass12345678', newPassword: 'brand-new-password-1' },
    });

    expect(res.statusCode).toBe(200);
    expect(res.json().user.mustChangePassword).toBe(false);
    // The old sessions were revoked by design — the client must get a fresh
    // token, never the dead one.
    expect(res.json().accessToken).toBe('tok_fresh');
    expect(await rotationStore.isRequired('user_staff')).toBe(false);
    await app.close();
  });

  async function changePasswordWith(options: {
    owed: boolean;
    updateUser: (userId: string, data: object) => Promise<unknown>;
  }) {
    const rotationStore = new MemoryStaffRotationStore();
    if (options.owed) await rotationStore.setRequired('user_staff', true);
    const app = await buildRotationApp(
      rotationStore,
      fakeAuth({
        getSession: () => Promise.resolve(sessionFor('user_staff')),
        signInEmail: () => Promise.resolve(jsonResponse(200, { ok: true })),
        updateUser: options.updateUser,
      }),
    );
    await app.inject({
      method: 'POST',
      url: '/api/v2/auth/change-password',
      payload: { currentPassword: 'TempPass12345678', newPassword: 'brand-new-password-1' },
    });
    await app.close();
    return rotationStore;
  }

  it('verifies the email when an invited teammate replaces the temporary password', async () => {
    const updateUser = vi.fn(async () => null);
    await changePasswordWith({ owed: true, updateUser });
    expect(updateUser).toHaveBeenCalledExactlyOnceWith('user_staff', { emailVerified: true });
  });

  it('never verifies the email on an ordinary password change', async () => {
    const updateUser = vi.fn(async () => null);
    await changePasswordWith({ owed: false, updateUser });
    expect(updateUser).not.toHaveBeenCalled();
  });

  it('keeps the rotation owed when the email could not be verified, so it is retried', async () => {
    const rotationStore = await changePasswordWith({
      owed: true,
      updateUser: () => Promise.reject(new Error('store unavailable')),
    });
    expect(await rotationStore.isRequired('user_staff')).toBe(true);
  });

  it('rejects a wrong current password without clearing the flag', async () => {
    const updateUser = vi.fn(async () => null);
    const rotationStore = new MemoryStaffRotationStore();
    await rotationStore.setRequired('user_staff', true);
    const app = await buildRotationApp(
      rotationStore,
      fakeAuth({
        updateUser,
        getSession: () => Promise.resolve(sessionFor('user_staff')),
        changePassword: () =>
          Promise.reject(Object.assign(new Error('Invalid password'), { status: 400 })),
      }),
    );

    const res = await app.inject({
      method: 'POST',
      url: '/api/v2/auth/change-password',
      payload: { currentPassword: 'wrong-password', newPassword: 'brand-new-password-1' },
    });

    expect(res.statusCode).toBe(400);
    expect(await rotationStore.isRequired('user_staff')).toBe(true);
    expect(updateUser).not.toHaveBeenCalled();
    await app.close();
  });

  it('rejects a new password identical to the current one at validation', async () => {
    const app = await buildTestApp(fakeAuth({}));
    const res = await app.inject({
      method: 'POST',
      url: '/api/v2/auth/change-password',
      payload: { currentPassword: 'same-password-1', newPassword: 'same-password-1' },
    });

    expect(res.statusCode).toBe(422);
    await app.close();
  });

  it('surfaces the rotation flag on the session read', async () => {
    const rotationStore = new MemoryStaffRotationStore();
    await rotationStore.setRequired('user_staff', true);
    const app = await buildRotationApp(
      rotationStore,
      fakeAuth({ getSession: () => Promise.resolve(sessionFor('user_staff')) }),
    );

    const res = await app.inject({ method: 'GET', url: '/api/v2/auth/session' });

    expect(res.statusCode).toBe(200);
    expect(res.json().user.mustChangePassword).toBe(true);
    await app.close();
  });
});

describe('auth routes — refusals', () => {
  it.each([
    ['GET', '/session', undefined, 401],
    ['POST', '/refresh', undefined, 401],
    ['POST', '/change-password', { currentPassword: 'old-pass-1', newPassword: 'new-pass-1' }, 401],
    ['POST', '/phone/otp/send', { phoneNumber: '+919876543210' }, 401],
    ['POST', '/reset-password', { newPassword: 'new-pass-1', token: 'bad' }, 400],
  ] as const)('%s %s answers once', async (method, path, payload, status) => {
    const app = await buildTestApp(
      fakeAuth({ resetPassword: () => Promise.reject(new Error('Invalid token')) }),
    );
    // Async like the cache plugin's: the reply is still open when the handler returns.
    const sends = vi.fn();
    app.addHook('onSend', async (_request, _reply, body) => {
      sends();
      await new Promise((resolve) => setImmediate(resolve));
      return body;
    });
    const res = await app.inject({
      method,
      url: `/api/v2/auth${path}`,
      ...(payload ? { payload } : {}),
    });
    await new Promise((resolve) => setImmediate(resolve));
    expect(res.statusCode).toBe(status);
    expect(sends).toHaveBeenCalledTimes(1);
    await app.close();
  });
});

describe('auth routes — an old bearer token on the request', () => {
  /** Like Better Auth's bearer plugin: an Authorization header beats the session cookie. */
  const bearerFirstAuth = (afterSignIn: () => ReturnType<typeof sessionFor> | null) => {
    let signedIn = false;
    return fakeAuth({
      getSession: (options) => {
        if (options?.headers?.has('authorization')) {
          return Promise.resolve(signedIn ? afterSignIn() : sessionFor('old_user'));
        }
        return Promise.resolve(
          options?.headers?.get('cookie')?.includes('fresh') ? sessionFor('new_user') : null,
        );
      },
      signInEmail: () => {
        signedIn = true;
        return Promise.resolve(
          new Response('{}', {
            status: 200,
            headers: {
              'set-cookie': 'better-auth.session_token=fresh; Path=/; HttpOnly',
              'set-auth-token': 'tok_fresh',
            },
          }),
        );
      },
    });
  };
  const headers = { authorization: 'Bearer old-token' };

  it('returns the account that just logged in, not the previous one', async () => {
    const app = await buildTestApp(bearerFirstAuth(() => sessionFor('old_user')));
    const res = await app.inject({
      method: 'POST',
      url: '/api/v2/auth/login',
      headers,
      payload: { email: 'staff@example.com', password: 'correct-1' },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().user.id).toBe('new_user');
    expect(res.json().accessToken).toBe('tok_fresh');
    await app.close();
  });

  it('reports a password change as successful after the old token is revoked', async () => {
    const app = await buildTestApp(bearerFirstAuth(() => null));
    const res = await app.inject({
      method: 'POST',
      url: '/api/v2/auth/change-password',
      headers,
      payload: { currentPassword: 'TempPass12345678', newPassword: 'brand-new-password-1' },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().accessToken).toBe('tok_fresh');
    await app.close();
  });
});

describe('auth routes — session role mapping', () => {
  it('preserves the stored Guest role in the authenticated session response', async () => {
    const app = await buildTestApp(
      fakeAuth({ getSession: () => Promise.resolve(sessionFor('user_guest', 'guest')) }),
    );

    const res = await app.inject({ method: 'GET', url: '/api/v2/auth/session' });

    expect(res.statusCode).toBe(200);
    expect(res.json().user.role).toBe('guest');
    await app.close();
  });
});

describe('auth routes — my invitations', () => {
  async function buildMineApp(): Promise<{
    app: FastifyInstance;
    invitations: MemoryInvitationRepository;
  }> {
    const { organizations, invitations } = testOrganizations();
    const app = Fastify({ genReqId: () => 'req_test', logger: false });
    await app.register(validateV2Plugin);
    await app.register(rateLimitPlugin, { enabled: false });
    await app.register(
      async (instance) =>
        authRoutes(instance, {
          auth: panelAuthOf(
            fakeAuth({ getSession: () => Promise.resolve(sessionFor('user_staff')) }),
          ),
          rotationStore: new MemoryStaffRotationStore(),
          organizations,
        }),
      { prefix: '/api/v2/auth' },
    );
    return { app, invitations };
  }

  function seedInvite(
    invitations: MemoryInvitationRepository,
    overrides: Partial<Parameters<typeof makeDomainInvitation>[0]>,
  ): Promise<void> {
    return invitations.save(
      makeDomainInvitation({
        id: `inv_${Math.random().toString(36).slice(2, 10)}`,
        organizationId: 'org_1',
        email: 'staff@example.com',
        role: 'member',
        invitedBy: 'user_owner',
        ...overrides,
      }),
    );
  }

  it("lists only the caller's own pending invitations", async () => {
    const { app, invitations } = await buildMineApp();
    await seedInvite(invitations, { id: 'inv_mine', email: 'staff@example.com' });
    await seedInvite(invitations, { id: 'inv_other', email: 'someone-else@example.com' });
    await seedInvite(invitations, {
      id: 'inv_expired',
      email: 'staff@example.com',
      now: new Date('2026-01-01T00:00:00.000Z'),
    });

    const res = await app.inject({ method: 'GET', url: '/api/v2/auth/invitations/mine' });

    expect(res.statusCode).toBe(200);
    expect(res.json().items.map((item: { id: string }) => item.id)).toEqual(['inv_mine']);
    await app.close();
  });

  it('returns an empty list when nothing is pending', async () => {
    const { app } = await buildMineApp();

    const res = await app.inject({ method: 'GET', url: '/api/v2/auth/invitations/mine' });

    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ items: [], pageInfo: { total: 0 } });
    await app.close();
  });
});

describe('auth routes — password reset', () => {
  it('rejects an untrusted recovery origin before creating or emailing a token', async () => {
    const requestReset = vi.fn(async () => ({ status: true as const, message: 'Accepted' }));
    const app = await buildTestApp(fakeAuth({ requestPasswordReset: requestReset }));
    const response = await app.inject({
      method: 'POST',
      url: '/api/v2/auth/forgot-password',
      headers: { origin: 'https://attacker.example' },
      payload: { email: 'partner@example.com' },
    });
    expect(response.statusCode).toBe(400);
    expect(requestReset).not.toHaveBeenCalled();
    await app.close();
  });

  it('binds the reset callback to the trusted requesting frontend', async () => {
    const requestReset = vi.fn(async () => ({ status: true as const, message: 'Accepted' }));
    const app = await buildTestApp(fakeAuth({ requestPasswordReset: requestReset }));
    const response = await app.inject({
      method: 'POST',
      url: '/api/v2/auth/forgot-password',
      headers: { origin: 'http://localhost:3001' },
      payload: { email: 'partner@example.com' },
    });
    expect(response.statusCode).toBe(200);
    expect(requestReset).toHaveBeenCalledWith(
      expect.objectContaining({
        body: { email: 'partner@example.com', redirectTo: 'http://localhost:3001/reset-password' },
      }),
    );
    await app.close();
  });

  it('POST /forgot-password returns the constant ack (no account-existence oracle)', async () => {
    let receivedEmail: string | undefined;
    const app = await buildTestApp(
      fakeAuth({
        requestPasswordReset: () => {
          receivedEmail = 'partner@example.com';
          return Promise.resolve({ status: true, message: 'If this email exists in our system' });
        },
      }),
    );

    const res = await app.inject({
      method: 'POST',
      url: '/api/v2/auth/forgot-password',
      payload: { email: 'partner@example.com' },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({
      status: true,
      message: 'If this email exists in our system',
    });
    expect(receivedEmail).toBe('partner@example.com');
    await app.close();
  });

  it('POST /forgot-password never shows the raw text of an unexpected error', async () => {
    const app = await buildTestApp(
      fakeAuth({
        requestPasswordReset: () =>
          Promise.reject(
            Object.assign(new Error('Reset password is not enabled'), { status: 400 }),
          ),
      }),
    );
    const res = await app.inject({
      method: 'POST',
      url: '/api/v2/auth/forgot-password',
      payload: { email: 'nobody@example.com' },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().message).toBe("We couldn't complete this request. Please try again.");
    await app.close();
  });

  it('POST /reset-password returns { status: true } on success', async () => {
    const app = await buildTestApp(
      fakeAuth({
        resetPassword: () => Promise.resolve({ status: true }),
      }),
    );
    const res = await app.inject({
      method: 'POST',
      url: '/api/v2/auth/reset-password',
      payload: { newPassword: 'newsecret1', token: 'tok123' },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: true });
    await app.close();
  });

  it('POST /reset-password explains a Better Auth INVALID_TOKEN error in plain words', async () => {
    const app = await buildTestApp(
      fakeAuth({
        resetPassword: () =>
          Promise.reject(
            Object.assign(new Error('Invalid token'), {
              status: 400,
              body: { code: 'INVALID_TOKEN', message: 'Invalid token' },
            }),
          ),
      }),
    );
    const res = await app.inject({
      method: 'POST',
      url: '/api/v2/auth/reset-password',
      payload: { newPassword: 'newsecret1', token: 'expired' },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().message).toBe(
      'This link is not valid or has expired. Please request a new one.',
    );
    await app.close();
  });

  it('rejects malformed payloads with 422 (min password length enforced by schema)', async () => {
    const app = await buildTestApp(fakeAuth({}));
    const res = await app.inject({
      method: 'POST',
      url: '/api/v2/auth/reset-password',
      payload: { newPassword: 'short', token: 'tok123' },
    });
    expect(res.statusCode).toBe(422);
    await app.close();
  });
});

describe('auth bridge — transaction retry cookies', () => {
  it('uses and forwards only the final cookie value for a retried session', async () => {
    const headers = new Headers({ 'content-type': 'application/json' });
    headers.append('set-cookie', 'better-auth.session_token=aborted; Path=/; HttpOnly');
    headers.append('set-cookie', 'better-auth.session_token=committed; Path=/; HttpOnly');
    const app = await buildTestApp(
      fakeAuth({
        signUpEmail: async () => new Response('{}', { status: 201, headers }),
        getSession: async (options) =>
          options?.headers?.get('cookie') === 'better-auth.session_token=committed'
            ? sessionFor('signup', 'guest')
            : null,
      }),
    );
    try {
      const response = await app.inject({
        method: 'POST',
        url: '/api/v2/auth/signup',
        payload: {
          email: 'synthetic@example.invalid',
          password: 'password123',
          displayName: 'Synthetic',
        },
      });
      expect(response.statusCode).toBe(201);
      expect(response.json().user.role).toBe('guest');
      expect(response.headers['set-cookie']).not.toContain('aborted');
      const cookies = response.headers['set-cookie'];
      expect(Array.isArray(cookies) ? cookies : [cookies]).toEqual([
        'better-auth.session_token=committed; Path=/; HttpOnly',
      ]);
    } finally {
      await app.close();
    }
  });
});

describe('auth routes — phone OTP (one-time verification)', () => {
  function withApi(
    base: BetterAuthInstance,
    extra: Record<string, (...args: never[]) => unknown>,
  ): BetterAuthInstance {
    return { api: { ...base.api, ...extra } } as unknown as BetterAuthInstance;
  }

  function guestSession(overrides: Record<string, unknown> = {}) {
    const base = sessionFor('user_guest', 'guest');
    return { ...base, user: { ...base.user, ...overrides } };
  }

  it('refuses to send an SMS without a session', async () => {
    const send = vi.fn();
    const app = await buildTestApp(withApi(fakeAuth({}), { sendPhoneNumberOTP: send }));
    const res = await app.inject({
      method: 'POST',
      url: '/api/v2/auth/phone/otp/send',
      payload: { phoneNumber: '+919876543210' },
    });
    expect(res.statusCode).toBe(401);
    expect(send).not.toHaveBeenCalled();
    await app.close();
  });

  it('rejects a number that is not in international format', async () => {
    const app = await buildTestApp(fakeAuth({ getSession: async () => guestSession() }));
    const res = await app.inject({
      method: 'POST',
      url: '/api/v2/auth/phone/otp/send',
      payload: { phoneNumber: '9876543210' },
    });
    expect(res.statusCode).toBe(422);
    await app.close();
  });

  it('sends a code to a signed-in guest', async () => {
    const send = vi.fn().mockResolvedValue({ message: 'code sent' });
    const app = await buildTestApp(
      withApi(fakeAuth({ getSession: async () => guestSession() }), { sendPhoneNumberOTP: send }),
    );
    const res = await app.inject({
      method: 'POST',
      url: '/api/v2/auth/phone/otp/send',
      payload: { phoneNumber: '+919876543210' },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ message: 'Code sent.' });
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({ body: { phoneNumber: '+919876543210' } }),
    );
    await app.close();
  });

  it('does not send a second SMS once the phone is verified', async () => {
    const send = vi.fn();
    const app = await buildTestApp(
      withApi(
        fakeAuth({
          getSession: async () =>
            guestSession({ phoneNumber: '+919876543210', phoneNumberVerified: true }),
        }),
        { sendPhoneNumberOTP: send },
      ),
    );
    const res = await app.inject({
      method: 'POST',
      url: '/api/v2/auth/phone/otp/send',
      payload: { phoneNumber: '+919876543210' },
    });
    expect(res.statusCode).toBe(409);
    expect(send).not.toHaveBeenCalled();
    await app.close();
  });

  it('reports 503 when no SMS provider can deliver the code', async () => {
    const app = await buildTestApp(
      withApi(fakeAuth({ getSession: async () => guestSession() }), {
        sendPhoneNumberOTP: () =>
          Promise.reject(Object.assign(new Error('x'), { code: 'service_unavailable' })),
      }),
    );
    const res = await app.inject({
      method: 'POST',
      url: '/api/v2/auth/phone/otp/send',
      payload: { phoneNumber: '+919876543210' },
    });
    expect(res.statusCode).toBe(503);
    await app.close();
  });

  it('attaches the number to the account and returns the updated session', async () => {
    let verified = false;
    const verify = vi.fn(async () => {
      verified = true;
      return { status: true };
    });
    const app = await buildTestApp(
      withApi(
        fakeAuth({
          getSession: async () =>
            verified
              ? guestSession({ phoneNumber: '+919876543210', phoneNumberVerified: true })
              : guestSession(),
        }),
        { verifyPhoneNumber: verify },
      ),
    );
    const res = await app.inject({
      method: 'POST',
      url: '/api/v2/auth/phone/otp/verify',
      payload: { phoneNumber: '+919876543210', code: '123456' },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().user).toMatchObject({
      phoneNumber: '+919876543210',
      phoneVerified: true,
    });
    expect(verify).toHaveBeenCalledWith(
      expect.objectContaining({
        body: expect.objectContaining({ updatePhoneNumber: true, disableSession: true }),
      }),
    );
    await app.close();
  });

  async function buildAppWithProfile(
    auth: BetterAuthInstance,
    recordVerifiedPhone: (userId: string, phone: string) => Promise<unknown>,
  ): Promise<FastifyInstance> {
    const app = Fastify({ genReqId: () => 'req_test', logger: false });
    await app.register(validateV2Plugin);
    await app.register(rateLimitPlugin, { enabled: false });
    await app.register(
      async (instance) =>
        authRoutes(instance, {
          auth: panelAuthOf(auth),
          rotationStore: new MemoryStaffRotationStore(),
          organizations: testOrganizations().organizations,
          guestProfile: {
            recordVerifiedPhone: recordVerifiedPhone as never,
          },
        }),
      { prefix: '/api/v2/auth' },
    );
    return app;
  }

  it('mirrors the verified number onto the guest profile', async () => {
    let verified = false;
    const record = vi.fn().mockResolvedValue({});
    const app = await buildAppWithProfile(
      withApi(
        fakeAuth({
          getSession: async () =>
            verified
              ? guestSession({ phoneNumber: '+919876543210', phoneNumberVerified: true })
              : guestSession(),
        }),
        {
          verifyPhoneNumber: async () => {
            verified = true;
            return { status: true };
          },
        },
      ),
      record,
    );
    const res = await app.inject({
      method: 'POST',
      url: '/api/v2/auth/phone/otp/verify',
      payload: { phoneNumber: '+919876543210', code: '123456' },
    });
    expect(res.statusCode).toBe(200);
    expect(record).toHaveBeenCalledWith('user_guest', '+919876543210');
    await app.close();
  });

  it('does not touch the profile when the code is wrong', async () => {
    const record = vi.fn();
    const app = await buildAppWithProfile(
      withApi(fakeAuth({ getSession: async () => guestSession() }), {
        verifyPhoneNumber: () =>
          Promise.reject(
            Object.assign(new Error('x'), { statusCode: 400, body: { code: 'INVALID_OTP' } }),
          ),
      }),
      record,
    );
    const res = await app.inject({
      method: 'POST',
      url: '/api/v2/auth/phone/otp/verify',
      payload: { phoneNumber: '+919876543210', code: '123456' },
    });
    expect(res.statusCode).toBe(400);
    expect(record).not.toHaveBeenCalled();
    await app.close();
  });

  it('self-heals the profile when an already-verified account retries', async () => {
    const record = vi.fn().mockResolvedValue({});
    const verify = vi.fn();
    const app = await buildAppWithProfile(
      withApi(
        fakeAuth({
          getSession: async () =>
            guestSession({ phoneNumber: '+919876543210', phoneNumberVerified: true }),
        }),
        { verifyPhoneNumber: verify },
      ),
      record,
    );
    const res = await app.inject({
      method: 'POST',
      url: '/api/v2/auth/phone/otp/verify',
      payload: { phoneNumber: '+919876543210', code: '123456' },
    });
    expect(res.statusCode).toBe(409);
    expect(record).toHaveBeenCalledWith('user_guest', '+919876543210');
    expect(verify).not.toHaveBeenCalled();
    await app.close();
  });

  it('reports 503 when the profile mirror cannot be written', async () => {
    let verified = false;
    const app = await buildAppWithProfile(
      withApi(
        fakeAuth({
          getSession: async () =>
            verified
              ? guestSession({ phoneNumber: '+919876543210', phoneNumberVerified: true })
              : guestSession(),
        }),
        {
          verifyPhoneNumber: async () => {
            verified = true;
            return { status: true };
          },
        },
      ),
      () => Promise.reject(new Error('firestore down')),
    );
    const res = await app.inject({
      method: 'POST',
      url: '/api/v2/auth/phone/otp/verify',
      payload: { phoneNumber: '+919876543210', code: '123456' },
    });
    expect(res.statusCode).toBe(503);
    await app.close();
  });

  it('collapses wrong, expired and locked codes into one message', async () => {
    const app = await buildTestApp(
      withApi(fakeAuth({ getSession: async () => guestSession() }), {
        verifyPhoneNumber: () =>
          Promise.reject(
            Object.assign(new Error('x'), { statusCode: 400, body: { code: 'TOO_MANY_ATTEMPTS' } }),
          ),
      }),
    );
    const res = await app.inject({
      method: 'POST',
      url: '/api/v2/auth/phone/otp/verify',
      payload: { phoneNumber: '+919876543210', code: '123456' },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().message).toBe(
      'This code is wrong or has expired. Please check it or request a new one.',
    );
    await app.close();
  });

  it('reports a number already on another account as a conflict', async () => {
    const app = await buildTestApp(
      withApi(fakeAuth({ getSession: async () => guestSession() }), {
        verifyPhoneNumber: () =>
          Promise.reject(
            Object.assign(new Error('x'), {
              statusCode: 400,
              body: { code: 'PHONE_NUMBER_EXIST' },
            }),
          ),
      }),
    );
    const res = await app.inject({
      method: 'POST',
      url: '/api/v2/auth/phone/otp/verify',
      payload: { phoneNumber: '+919876543210', code: '123456' },
    });
    expect(res.statusCode).toBe(409);
    await app.close();
  });

  it.each(['partner', 'admin'])(
    'refuses a %s session on both phone routes, with no SMS and no verify call',
    async (role) => {
      const send = vi.fn();
      const verify = vi.fn();
      const app = await buildTestApp(
        withApi(fakeAuth({ getSession: async () => sessionFor(`user_${role}`, role) }), {
          sendPhoneNumberOTP: send,
          verifyPhoneNumber: verify,
        }),
      );
      const sendRes = await app.inject({
        method: 'POST',
        url: '/api/v2/auth/phone/otp/send',
        payload: { phoneNumber: '+919876543210' },
      });
      const verifyRes = await app.inject({
        method: 'POST',
        url: '/api/v2/auth/phone/otp/verify',
        payload: { phoneNumber: '+919876543210', code: '123456' },
      });
      for (const res of [sendRes, verifyRes]) {
        expect(res.statusCode).toBe(403);
        expect(res.json()).toMatchObject({
          code: 'forbidden',
          message: 'Only guest accounts can verify a phone number here.',
        });
      }
      expect(send).not.toHaveBeenCalled();
      expect(verify).not.toHaveBeenCalled();
      await app.close();
    },
  );

  it('never reports an unverified number on the session', async () => {
    const app = await buildTestApp(
      fakeAuth({
        getSession: async () =>
          guestSession({ phoneNumber: '+919876543210', phoneNumberVerified: false }),
      }),
    );
    const res = await app.inject({ method: 'GET', url: '/api/v2/auth/session' });
    expect(res.json().user).toMatchObject({ phoneNumber: null, phoneVerified: false });
    await app.close();
  });
});

describe('auth routes — email OTP sign-in (guest only)', () => {
  /** The guest table. Partner and admin addresses are in other tables. */
  const GUEST_EMAILS = ['guest@example.com'];

  function fakeAdapter() {
    return {
      findUserByEmail: vi.fn(async (email: string) =>
        GUEST_EMAILS.includes(email) ? { user: { id: 'user_guest', email } } : null,
      ),
    };
  }

  function withApi(
    base: BetterAuthInstance,
    extra: Record<string, (...args: never[]) => unknown>,
    internalAdapter = fakeAdapter(),
  ): BetterAuthInstance {
    return {
      api: { ...base.api, ...extra },
      $context: Promise.resolve({ internalAdapter }),
    } as unknown as BetterAuthInstance;
  }

  function fakeEmailSender() {
    const sendOtpEmail = vi.fn(async () => undefined);
    return {
      sendOtpEmail,
      sender: { sendOtpEmail } as unknown as Parameters<typeof guestOnlyEmailOtpSender>[0],
    };
  }

  it('answers the same generic ack whether or not the address has an account', async () => {
    const send = vi
      .fn()
      .mockResolvedValueOnce({ success: true })
      .mockRejectedValueOnce({ statusCode: 400, body: { code: 'INVALID_EMAIL' } });
    const app = await buildTestApp(withApi(fakeAuth({}), { sendVerificationOTP: send }));
    const first = await app.inject({
      method: 'POST',
      url: '/api/v2/auth/email-otp/send',
      payload: { email: 'known@example.com' },
    });
    const second = await app.inject({
      method: 'POST',
      url: '/api/v2/auth/email-otp/send',
      payload: { email: 'unknown@example.com' },
    });
    expect(first.statusCode).toBe(200);
    expect(second.statusCode).toBe(200);
    expect(second.body).toBe(first.body);
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({ body: { email: 'known@example.com', type: 'sign-in' } }),
    );
    await app.close();
  });

  it('signs in with a valid code and forwards the session cookie', async () => {
    const app = await buildTestApp(
      withApi(
        fakeAuth({
          getSession: async (options) =>
            options?.headers?.get('cookie') === 'better-auth.session_token=otp'
              ? sessionFor('user_guest', 'guest')
              : null,
        }),
        {
          signInEmailOTP: async () =>
            new Response('{}', {
              status: 200,
              headers: { 'set-cookie': 'better-auth.session_token=otp; Path=/; HttpOnly' },
            }),
        },
      ),
    );
    const res = await app.inject({
      method: 'POST',
      url: '/api/v2/auth/email-otp/sign-in',
      payload: { email: 'guest@example.com', code: '123456' },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().user.id).toBe('user_guest');
    expect(res.headers['set-cookie']).toContain('better-auth.session_token=otp');
    await app.close();
  });

  it('returns one constant body for every rejected code', async () => {
    const app = await buildTestApp(
      withApi(fakeAuth({}), {
        signInEmailOTP: async () =>
          jsonResponse(400, { code: 'INVALID_OTP', message: 'Invalid OTP' }),
      }),
    );
    const res = await app.inject({
      method: 'POST',
      url: '/api/v2/auth/email-otp/sign-in',
      payload: { email: 'guest@example.com', code: '000000' },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().message).toBe(
      'This code is wrong or has expired. Please check it or request a new one.',
    );
    await app.close();
  });

  it.each(['partner@example.com', 'admin@example.com', 'nobody@example.com'])(
    'answers %s with the wrong-code body and never asks Better Auth for a session',
    async (email) => {
      const signIn = vi.fn(async () =>
        jsonResponse(400, { code: 'INVALID_OTP', message: 'Invalid OTP' }),
      );
      const app = await buildTestApp(withApi(fakeAuth({}), { signInEmailOTP: signIn }));
      const wrongCode = await app.inject({
        method: 'POST',
        url: '/api/v2/auth/email-otp/sign-in',
        payload: { email: 'guest@example.com', code: '000000' },
      });
      signIn.mockClear();
      const refused = await app.inject({
        method: 'POST',
        url: '/api/v2/auth/email-otp/sign-in',
        payload: { email, code: '123456' },
      });
      expect(refused.statusCode).toBe(400);
      expect(refused.json().message).toBe(
        'This code is wrong or has expired. Please check it or request a new one.',
      );
      expect(refused.body).toBe(wrongCode.body);
      expect(refused.headers['set-cookie']).toBeUndefined();
      expect(signIn).not.toHaveBeenCalled();
      await app.close();
    },
  );

  it('fails closed (500, no session) when the account lookup errors', async () => {
    const signIn = vi.fn();
    const app = await buildTestApp(
      withApi(
        fakeAuth({}),
        { signInEmailOTP: signIn },
        { findUserByEmail: vi.fn().mockRejectedValue(new Error('store down')) },
      ),
    );
    const res = await app.inject({
      method: 'POST',
      url: '/api/v2/auth/email-otp/sign-in',
      payload: { email: 'guest@example.com', code: '123456' },
    });
    expect(res.statusCode).toBe(500);
    expect(res.body).not.toContain('store down');
    expect(signIn).not.toHaveBeenCalled();
    await app.close();
  });

  it('gives a partner address the byte-identical ack and mails no code', async () => {
    // Drive the real plugin callback from the fake `sendVerificationOTP`, the
    // way Better Auth does, so the route and the callback are tested together.
    const email = fakeEmailSender();
    const internalAdapter = fakeAdapter();
    const callback = guestOnlyEmailOtpSender(email.sender);
    const send = vi.fn(async ({ body }: { body: { email: string; type: string } }) => {
      await callback(
        { email: body.email, otp: '424242', type: body.type },
        { context: { internalAdapter } },
      );
      return { success: true };
    });
    const app = await buildTestApp(
      withApi(fakeAuth({}), { sendVerificationOTP: send }, internalAdapter),
    );
    const ask = (address: string) =>
      app.inject({
        method: 'POST',
        url: '/api/v2/auth/email-otp/send',
        payload: { email: address },
      });
    const guest = await ask('guest@example.com');
    const partner = await ask('partner@example.com');
    const unknown = await ask('nobody@example.com');
    expect(guest.statusCode).toBe(200);
    expect(partner.body).toBe(guest.body);
    expect(unknown.body).toBe(guest.body);
    expect(email.sendOtpEmail).toHaveBeenCalledTimes(1);
    expect(email.sendOtpEmail).toHaveBeenCalledWith('guest@example.com', '424242');
    await app.close();
  });
});

describe('guestOnlyEmailOtpSender (emailOTP plugin callback)', () => {
  function adapterFor(hasGuestAccount: boolean) {
    return {
      context: {
        internalAdapter: {
          findUserByEmail: vi.fn(async () => (hasGuestAccount ? { user: {} } : null)),
        },
      },
    };
  }

  function sender() {
    const sendOtpEmail = vi.fn(async () => undefined);
    return {
      sendOtpEmail,
      callback: guestOnlyEmailOtpSender({ sendOtpEmail } as unknown as Parameters<
        typeof guestOnlyEmailOtpSender
      >[0]),
    };
  }

  it('mails a sign-in code to a guest', async () => {
    const { sendOtpEmail, callback } = sender();
    await callback({ email: 'g@example.com', otp: '111111', type: 'sign-in' }, adapterFor(true));
    expect(sendOtpEmail).toHaveBeenCalledWith('g@example.com', '111111');
  });

  it('silently skips a sign-in code for an address without a guest account', async () => {
    const { sendOtpEmail, callback } = sender();
    await expect(
      callback({ email: 'x@example.com', otp: '111111', type: 'sign-in' }, adapterFor(false)),
    ).resolves.toBeUndefined();
    expect(sendOtpEmail).not.toHaveBeenCalled();
  });

  it('fails closed for a sign-in code when no endpoint context is given', async () => {
    const { sendOtpEmail, callback } = sender();
    await callback({ email: 'g@example.com', otp: '111111', type: 'sign-in' });
    expect(sendOtpEmail).not.toHaveBeenCalled();
  });

  it('delivers an email-verification code without looking for a guest account', async () => {
    const { sendOtpEmail, callback } = sender();
    const ctx = adapterFor(false);
    await callback({ email: 'p@example.com', otp: '222222', type: 'email-verification' }, ctx);
    expect(sendOtpEmail).toHaveBeenCalledWith('p@example.com', '222222');
    expect(ctx.context.internalAdapter.findUserByEmail).not.toHaveBeenCalled();
  });
});

describe('auth routes — partner and admin are unchanged (regression)', () => {
  function signedIn(role: string) {
    return fakeAuth({
      signInEmail: async () =>
        new Response('{}', {
          status: 200,
          headers: {
            'set-cookie': `better-auth.session_token=${role}; Path=/; HttpOnly`,
            'set-auth-token': `tok_${role}`,
          },
        }),
      signUpEmail: async () =>
        new Response('{}', {
          status: 200,
          headers: {
            'set-cookie': `better-auth.session_token=${role}; Path=/; HttpOnly`,
            'set-auth-token': `tok_${role}`,
          },
        }),
      getSession: async () => sessionFor(`user_${role}`, role),
    });
  }

  it.each(['partner', 'admin'] as const)('%s password login still signs in', async (role) => {
    const app = await buildTestApp(signedIn(role), false, undefined, [role]);
    const res = await app.inject({
      method: 'POST',
      url: '/api/v2/auth/login',
      payload: { email: 'staff@example.com', password: 'Synthetic-password-16' },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ accessToken: `tok_${role}`, user: { role } });
    expect(res.headers['set-cookie']).toContain(`better-auth.session_token=${role}`);
    await app.close();
  });

  it('/partner/signup still creates a partner session with 201', async () => {
    const app = await buildTestApp(signedIn('partner'));
    const res = await app.inject({
      method: 'POST',
      url: '/api/v2/auth/partner/signup',
      payload: { email: 'new@example.com', password: 'longenough1', displayName: 'New' },
    });
    expect(res.statusCode).toBe(201);
    expect(res.json().user.role).toBe('partner');
    await app.close();
  });

  it.each(['partner', 'admin'])(
    '%s /session keeps its role and is never asked for a phone',
    async (role) => {
      const app = await buildTestApp(signedIn(role));
      const res = await app.inject({ method: 'GET', url: '/api/v2/auth/session' });
      expect(res.statusCode).toBe(200);
      expect(res.json().user).toMatchObject({
        role,
        phoneVerified: false,
        phoneNumber: null,
        mustChangePassword: false,
      });
      await app.close();
    },
  );
});
