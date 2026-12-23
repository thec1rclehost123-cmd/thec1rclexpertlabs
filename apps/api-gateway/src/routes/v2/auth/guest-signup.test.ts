import { OrganizationService, type ServiceDeps } from '@c1rcle/core/application';
import { MemoryStaffRotationStore, ServiceUnavailableError } from '@c1rcle/core/domain';
import { MemoryInvitationRepository } from '@c1rcle/core/infrastructure';
import Fastify from 'fastify';
import { describe, expect, it, vi } from 'vitest';

import rateLimitPlugin from '../../../plugins/rate-limit.js';
import validateV2Plugin from '../../../plugins/validate-v2.js';

import authRoutes from './index.js';

import type { BetterAuthInstance } from '../../../plugins/auth.js';

/**
 * Guest-panel passwordless registration (`/auth/guest/signup/*`). Better Auth
 * is faked down to the slice the routes use: its verification table, user
 * lookups/creation, and the two sign-in endpoints that open the session.
 */

interface FakeUser {
  id: string;
  email: string;
  name: string;
  role?: string;
  emailVerified?: boolean;
  phoneNumber?: string;
  phoneNumberVerified?: boolean;
}

function harness(
  options: {
    users?: FakeUser[];
    smsFails?: Error;
    withSenders?: boolean;
  } = {},
) {
  const rows = new Map<string, { value: string; expiresAt: Date }>();
  const users: FakeUser[] = [...(options.users ?? [])];
  const emails: { to: string; code: string }[] = [];
  const texts: { to: string; code: string }[] = [];
  let sessionUserId: string | null = null;

  const createUser = vi.fn(async (input: Omit<FakeUser, 'id'>) => {
    const user = { id: `user_${users.length + 1}`, ...input };
    users.push(user);
    return user;
  });
  const context = {
    secret: 'synthetic-secret-for-tests-only-32chars',
    internalAdapter: {
      createVerificationValue: async (row: {
        identifier: string;
        value: string;
        expiresAt: Date;
      }) => {
        rows.set(row.identifier, { value: row.value, expiresAt: row.expiresAt });
      },
      consumeVerificationValue: async (identifier: string) => {
        const row = rows.get(identifier) ?? null;
        rows.delete(identifier);
        return row;
      },
      deleteVerificationByIdentifier: async (identifier: string) => {
        rows.delete(identifier);
      },
      findUserByEmail: async (email: string) => {
        const user = users.find((candidate) => candidate.email === email);
        return user ? { user, accounts: [] } : null;
      },
      createUser,
    },
    adapter: {
      findOne: async ({ where }: { where: { value: string }[] }) =>
        users.find((candidate) => candidate.phoneNumber === where[0]?.value) ?? null,
    },
  };

  const sessionResponse = (userId: string) => {
    sessionUserId = userId;
    return new Response('{}', {
      status: 200,
      headers: {
        'set-cookie': `better-auth.session_token=${userId}; Path=/; HttpOnly`,
        'set-auth-token': `token_${userId}`,
      },
    });
  };
  const createVerificationOTP = vi.fn(async () => 'minted');
  const signInEmailOTP = vi.fn(async ({ body }: { body: { email: string; otp: string } }) => {
    const user = users.find((candidate) => candidate.email === body.email);
    if (!user || body.otp !== 'minted') return new Response('{}', { status: 400 });
    return sessionResponse(user.id);
  });
  const verifyPhoneNumber = vi.fn(
    async ({ body }: { body: { phoneNumber: string; code: string } }) => {
      const row = rows.get(body.phoneNumber);
      rows.delete(body.phoneNumber);
      const user = users.find((candidate) => candidate.phoneNumber === body.phoneNumber);
      if (!user || row?.value !== `${body.code}:0`) return new Response('{}', { status: 400 });
      return sessionResponse(user.id);
    },
  );
  const auth = {
    $context: Promise.resolve(context),
    api: {
      createVerificationOTP,
      signInEmailOTP,
      verifyPhoneNumber,
      getSession: async () => {
        const user = users.find((candidate) => candidate.id === sessionUserId);
        return user
          ? { user, session: { token: `token_${user.id}`, expiresAt: new Date('2027-01-01') } }
          : null;
      },
    },
  } as unknown as BetterAuthInstance;

  const recordVerifiedPhone = vi.fn(async (_userId: string, _phone: string) => ({}) as never);
  const senders = {
    emailSender: {
      sendOtpEmail: vi.fn(async (to: string, code: string) => {
        emails.push({ to, code });
      }),
    },
    smsSender: {
      sendOtpSms: vi.fn(async (to: string, code: string) => {
        if (options.smsFails) throw options.smsFails;
        texts.push({ to, code });
      }),
    },
  };

  async function build() {
    const app = Fastify({ logger: false });
    await app.register(validateV2Plugin);
    await app.register(rateLimitPlugin, { enabled: false });
    await app.register(
      async (instance) =>
        authRoutes(instance, {
          auth,
          rotationStore: new MemoryStaffRotationStore(),
          organizations: new OrganizationService({
            repositories: { invitations: new MemoryInvitationRepository() },
          } as unknown as ServiceDeps),
          guestProfile: { recordVerifiedPhone },
          ...(options.withSenders === false ? {} : { guestSignup: senders }),
        }),
      { prefix: '/api/v2/auth' },
    );
    return app;
  }

  return {
    build,
    rows,
    users,
    emails,
    texts,
    createUser,
    signInEmailOTP,
    verifyPhoneNumber,
    recordVerifiedPhone,
    senders,
  };
}

const SEND = '/api/v2/auth/guest/signup/otp/send';
const SIGNUP = '/api/v2/auth/guest/signup';

describe('guest registration with an email code', () => {
  it('emails a code, then creates a verified guest with no password and opens a session', async () => {
    const h = harness();
    const app = await h.build();
    try {
      const sent = await app.inject({
        method: 'POST',
        url: SEND,
        payload: { method: 'email', email: 'New.Guest@Example.com' },
      });
      expect(sent.statusCode).toBe(200);
      expect(sent.json()).toEqual({ message: 'Code sent.' });
      expect(h.emails).toHaveLength(1);
      expect(h.emails[0]?.to).toBe('new.guest@example.com');
      // Never stored in plain text.
      expect([...h.rows.values()][0]?.value).not.toContain(h.emails[0]?.code);

      const created = await app.inject({
        method: 'POST',
        url: SIGNUP,
        payload: {
          method: 'email',
          email: 'new.guest@example.com',
          displayName: 'New Guest',
          code: h.emails[0]?.code,
        },
      });
      expect(created.statusCode).toBe(201);
      expect(h.createUser).toHaveBeenCalledWith(
        {
          email: 'new.guest@example.com',
          name: 'New Guest',
          role: 'guest',
          emailVerified: true,
        },
        { method: 'email-otp' },
      );
      expect(h.signInEmailOTP).toHaveBeenCalledTimes(1);
      expect(h.verifyPhoneNumber).not.toHaveBeenCalled();
      const body = created.json();
      expect(body.user).toMatchObject({
        email: 'new.guest@example.com',
        displayName: 'New Guest',
        role: 'guest',
        emailVerified: true,
        phoneVerified: false,
      });
      expect(body.accessToken).toBe('token_user_1');
      expect(created.headers['set-cookie']).toContain('better-auth.session_token=user_1');
    } finally {
      await app.close();
    }
  });

  it('answers 409 for an address that already has an account, and sends nothing', async () => {
    const h = harness({
      users: [{ id: 'existing', email: 'taken@example.com', name: 'Taken', role: 'partner' }],
    });
    const app = await h.build();
    try {
      const response = await app.inject({
        method: 'POST',
        url: SEND,
        payload: { method: 'email', email: 'taken@example.com' },
      });
      expect(response.statusCode).toBe(409);
      expect(response.json()).toMatchObject({
        code: 'conflict',
        message: 'Email already registered.',
      });
      expect(h.emails).toHaveLength(0);
    } finally {
      await app.close();
    }
  });
});

describe('guest registration with a phone code', () => {
  it('texts a code, then creates a guest with a verified phone and no collected email', async () => {
    const h = harness();
    const app = await h.build();
    try {
      const sent = await app.inject({
        method: 'POST',
        url: SEND,
        payload: { method: 'phone', phoneNumber: '+919876543210' },
      });
      expect(sent.statusCode).toBe(200);
      expect(h.texts).toEqual([{ to: '+919876543210', code: expect.stringMatching(/^\d{6}$/) }]);

      const created = await app.inject({
        method: 'POST',
        url: SIGNUP,
        payload: {
          method: 'phone',
          phoneNumber: '+919876543210',
          displayName: 'Phone Guest',
          code: h.texts[0]?.code,
        },
      });
      expect(created.statusCode).toBe(201);
      expect(h.createUser).toHaveBeenCalledWith(
        {
          email: '919876543210@phone.thec1rcle.invalid',
          name: 'Phone Guest',
          role: 'guest',
          emailVerified: false,
          phoneNumber: '+919876543210',
          phoneNumberVerified: true,
        },
        { method: 'phone-number' },
      );
      expect(h.verifyPhoneNumber).toHaveBeenCalledTimes(1);
      expect(h.signInEmailOTP).not.toHaveBeenCalled();
      expect(created.json().user).toMatchObject({
        role: 'guest',
        emailVerified: false,
        phoneNumber: '+919876543210',
        phoneVerified: true,
      });
      // Checkout/onboarding read the verified phone from the guest profile.
      expect(h.recordVerifiedPhone).toHaveBeenCalledWith('user_1', '+919876543210');
    } finally {
      await app.close();
    }
  });

  it('answers 409 for a number already on an account', async () => {
    const h = harness({
      users: [
        {
          id: 'existing',
          email: 'a@example.com',
          name: 'A',
          role: 'guest',
          phoneNumber: '+919876543210',
          phoneNumberVerified: true,
        },
      ],
    });
    const app = await h.build();
    try {
      const response = await app.inject({
        method: 'POST',
        url: SEND,
        payload: { method: 'phone', phoneNumber: '+919876543210' },
      });
      expect(response.statusCode).toBe(409);
      expect(h.texts).toHaveLength(0);
    } finally {
      await app.close();
    }
  });

  it('rejects a phone signup that also sends an email', async () => {
    const h = harness();
    const app = await h.build();
    try {
      await app.inject({
        method: 'POST',
        url: SEND,
        payload: { method: 'phone', phoneNumber: '+919876543210' },
      });
      const response = await app.inject({
        method: 'POST',
        url: SIGNUP,
        payload: {
          method: 'phone',
          phoneNumber: '+919876543210',
          email: 'both@example.com',
          displayName: 'Both',
          code: h.texts[0]?.code,
        },
      });
      expect(response.statusCode).toBe(422);
      expect(h.createUser).not.toHaveBeenCalled();
    } finally {
      await app.close();
    }
  });

  it('reports 503 and keeps no code when SMS delivery is unavailable', async () => {
    const h = harness({
      smsFails: new ServiceUnavailableError('Phone verification is not available yet.'),
    });
    const app = await h.build();
    try {
      const response = await app.inject({
        method: 'POST',
        url: SEND,
        payload: { method: 'phone', phoneNumber: '+919876543210' },
      });
      expect(response.statusCode).toBe(503);
      expect(response.json().message).toBe('Phone verification is not available yet.');
      expect(h.rows.size).toBe(0);
    } finally {
      await app.close();
    }
  });
});

describe('guest registration codes', () => {
  const signup = (code: string) => ({
    method: 'email',
    email: 'guest@example.com',
    displayName: 'Guest',
    code,
  });

  it('rejects a wrong code without creating an account', async () => {
    const h = harness();
    const app = await h.build();
    try {
      await app.inject({
        method: 'POST',
        url: SEND,
        payload: { method: 'email', email: 'guest@example.com' },
      });
      const wrong = h.emails[0]?.code === '000000' ? '111111' : '000000';
      const response = await app.inject({ method: 'POST', url: SIGNUP, payload: signup(wrong) });
      expect(response.statusCode).toBe(400);
      expect(response.json().message).toBe('Invalid or expired code.');
      expect(h.createUser).not.toHaveBeenCalled();
    } finally {
      await app.close();
    }
  });

  it('burns the code after 5 wrong attempts', async () => {
    const h = harness();
    const app = await h.build();
    try {
      await app.inject({
        method: 'POST',
        url: SEND,
        payload: { method: 'email', email: 'guest@example.com' },
      });
      const right = h.emails[0]?.code ?? '';
      const wrong = right === '000000' ? '111111' : '000000';
      for (let i = 0; i < 5; i += 1) {
        expect(
          (await app.inject({ method: 'POST', url: SIGNUP, payload: signup(wrong) })).statusCode,
        ).toBe(400);
      }
      const late = await app.inject({ method: 'POST', url: SIGNUP, payload: signup(right) });
      expect(late.statusCode).toBe(400);
      expect(h.createUser).not.toHaveBeenCalled();
    } finally {
      await app.close();
    }
  });

  it('is single-use', async () => {
    const h = harness();
    const app = await h.build();
    try {
      await app.inject({
        method: 'POST',
        url: SEND,
        payload: { method: 'email', email: 'guest@example.com' },
      });
      const code = h.emails[0]?.code ?? '';
      expect(
        (await app.inject({ method: 'POST', url: SIGNUP, payload: signup(code) })).statusCode,
      ).toBe(201);
      expect(
        (await app.inject({ method: 'POST', url: SIGNUP, payload: signup(code) })).statusCode,
      ).toBe(400);
      expect(h.createUser).toHaveBeenCalledTimes(1);
    } finally {
      await app.close();
    }
  });

  it.each([
    { method: 'email', email: 'g@example.com', displayName: 'G', code: '123456', role: 'admin' },
    { method: 'email', email: 'g@example.com', displayName: 'G', code: '123456', password: 'x' },
    { method: 'phone', email: 'g@example.com', displayName: 'G', code: '123456' },
    { method: 'email', email: 'g@example.com', code: '123456' },
    { email: 'g@example.com', displayName: 'G', code: '123456' },
  ])('rejects malformed or role-carrying bodies before any work (%o)', async (payload) => {
    const h = harness();
    const app = await h.build();
    try {
      expect((await app.inject({ method: 'POST', url: SIGNUP, payload })).statusCode).toBe(422);
      expect(h.createUser).not.toHaveBeenCalled();
    } finally {
      await app.close();
    }
  });

  it('is unavailable (503) when code delivery is not configured', async () => {
    const h = harness({ withSenders: false });
    const app = await h.build();
    try {
      const response = await app.inject({
        method: 'POST',
        url: SEND,
        payload: { method: 'email', email: 'guest@example.com' },
      });
      expect(response.statusCode).toBe(503);
    } finally {
      await app.close();
    }
  });
});
