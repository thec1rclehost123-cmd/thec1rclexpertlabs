import { OrganizationService, type ServiceDeps } from '@c1rcle/core/application';
import { MemoryStaffRotationStore } from '@c1rcle/core/domain';
import { MemoryInvitationRepository } from '@c1rcle/core/infrastructure';
import Fastify from 'fastify';
import { describe, expect, it, vi } from 'vitest';

import type { VerificationRequest } from '@c1rcle/core/domain';

import rateLimitPlugin from '../../../plugins/rate-limit.js';
import validateV2Plugin from '../../../plugins/validate-v2.js';
import { panelAuthOf } from '../../../test-utils/panel-auth.js';

import authRoutes from './index.js';

import type { BetterAuthInstance } from '../../../plugins/auth.js';

/**
 * Guest-panel passwordless registration (`/auth/guest/signup*`). Better Auth
 * is faked down to the slice the routes use: its verification table, user
 * lookups/creation, and the phone endpoint that opens the session. The phone
 * verifier stands in for Identity Platform: `proof:<number>` proves that number.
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

function harness(options: { users?: FakeUser[]; withAuth?: boolean } = {}) {
  const rows = new Map<string, { value: string; expiresAt: Date }>();
  const users: FakeUser[] = [...(options.users ?? [])];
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
  const phoneVerifier = {
    name: 'fake-phone',
    verify: vi.fn(async (request: VerificationRequest) => ({
      passed: request.proofToken === `proof:${request.documentNumber}`,
      provider: 'fake-phone',
      reason: 'fake',
    })),
  };

  async function build() {
    const app = Fastify({ logger: false });
    await app.register(validateV2Plugin);
    await app.register(rateLimitPlugin, { enabled: false });
    await app.register(
      async (instance) =>
        authRoutes(instance, {
          auth: options.withAuth === false ? null : panelAuthOf(auth, ['guest']),
          rotationStore: new MemoryStaffRotationStore(),
          organizations: new OrganizationService({
            repositories: { invitations: new MemoryInvitationRepository() },
          } as unknown as ServiceDeps),
          guestProfile: { recordVerifiedPhone },
          phoneVerifier,
        }),
      { prefix: '/api/v2/auth' },
    );
    return app;
  }

  return {
    build,
    rows,
    users,
    createUser,
    verifyPhoneNumber,
    recordVerifiedPhone,
    phoneVerifier,
  };
}

const CHECK = '/api/v2/auth/guest/signup/check';
const SIGNUP = '/api/v2/auth/guest/signup';

const contact = { email: 'new.guest@example.com', phoneNumber: '+919876543210' };
const signup = {
  ...contact,
  displayName: 'New Guest',
  proofToken: `proof:${contact.phoneNumber}`,
};

/** One request against a fresh app over `h`. */
async function post(h: ReturnType<typeof harness>, url: string, payload: object) {
  const app = await h.build();
  try {
    return await app.inject({ method: 'POST', url, payload });
  } finally {
    await app.close();
  }
}

describe('guest registration details check', () => {
  it('accepts an email and phone number that are both free', async () => {
    const h = harness();
    const response = await post(h, CHECK, contact);
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ message: 'Details available.' });
    expect(h.createUser).not.toHaveBeenCalled();
  });

  it.each([
    { email: contact.email },
    { phoneNumber: contact.phoneNumber },
    { ...contact, email: 'nope' },
    { ...contact, phoneNumber: '9876543210' },
    { ...contact, method: 'email' },
  ])('rejects anything but two valid contacts (%o)', async (payload) => {
    expect((await post(harness(), CHECK, payload)).statusCode).toBe(422);
  });

  it('is unavailable (503) without Better Auth', async () => {
    const h = harness({ withAuth: false });
    expect((await post(h, CHECK, contact)).statusCode).toBe(503);
    expect((await post(h, SIGNUP, signup)).statusCode).toBe(503);
  });
});

describe('guest registration with email, phone number and a phone proof', () => {
  it('creates a guest with a verified phone and an unverified email', async () => {
    const h = harness();
    const created = await post(h, SIGNUP, { ...signup, email: 'New.Guest@Example.com' });
    expect(created.statusCode).toBe(201);
    expect(h.phoneVerifier.verify).toHaveBeenCalledExactlyOnceWith({
      documentType: 'phone',
      documentNumber: contact.phoneNumber,
      proofToken: signup.proofToken,
    });
    expect(h.createUser).toHaveBeenCalledWith(
      {
        email: 'new.guest@example.com',
        name: 'New Guest',
        emailVerified: false,
        phoneNumber: '+919876543210',
        phoneNumberVerified: true,
      },
      { method: 'phone-number' },
    );
    expect(h.verifyPhoneNumber).toHaveBeenCalledTimes(1);
    const body = created.json();
    expect(body.user).toMatchObject({
      email: 'new.guest@example.com',
      displayName: 'New Guest',
      role: 'guest',
      emailVerified: false,
      phoneNumber: '+919876543210',
      phoneVerified: true,
    });
    expect(body.accessToken).toBe('token_user_1');
    expect(created.headers['set-cookie']).toContain('better-auth.session_token=user_1');
    // Checkout/onboarding read the verified phone from the guest profile.
    expect(h.recordVerifiedPhone).toHaveBeenCalledWith('user_1', '+919876543210');
  });

  it.each(['forged', 'proof:+919000000001'])(
    'creates no account when the proof is not for this number (%s)',
    async (proofToken) => {
      const h = harness();
      const response = await post(h, SIGNUP, { ...signup, proofToken });
      expect(response.statusCode).toBe(400);
      expect(response.json().message).toBe(
        "We couldn't verify your phone number. Please request a new code and try again.",
      );
      expect(h.createUser).not.toHaveBeenCalled();
      expect(h.verifyPhoneNumber).not.toHaveBeenCalled();
    },
  );

  it('cannot reuse a proof for a second account', async () => {
    const h = harness();
    expect((await post(h, SIGNUP, signup)).statusCode).toBe(201);
    const again = await post(h, SIGNUP, { ...signup, email: 'second@example.com' });
    expect(again.statusCode).toBe(409);
    expect(h.createUser).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['email', { email: 'New.Guest@example.com', phoneNumber: '+919000000001' }],
    ['phoneNumber', { email: 'other@example.com', phoneNumber: '+919876543210' }],
  ])('answers 409 naming a taken %s on both steps', async (field, taken) => {
    const h = harness({
      users: [
        { id: 'existing', name: 'Taken', role: 'guest', ...contact, phoneNumberVerified: true },
      ],
    });
    const proofToken = `proof:${taken.phoneNumber}`;
    for (const response of [
      await post(h, CHECK, taken),
      await post(h, SIGNUP, { ...signup, ...taken, proofToken }),
    ]) {
      expect(response.statusCode).toBe(409);
      expect(response.json().code).toBe('conflict');
      expect(Object.keys(response.json().fieldErrors)).toEqual([field]);
    }
    expect(h.createUser).not.toHaveBeenCalled();
  });

  it.each([
    { ...signup, role: 'admin' },
    { ...signup, password: 'x' },
    { ...signup, code: '123456' },
    { ...signup, email: undefined },
    { ...signup, phoneNumber: undefined },
    { ...signup, displayName: undefined },
    { ...signup, proofToken: undefined },
    { ...signup, proofToken: '' },
  ])('rejects malformed or role-carrying bodies before any work (%o)', async (payload) => {
    const h = harness();
    expect((await post(h, SIGNUP, payload)).statusCode).toBe(422);
    expect(h.phoneVerifier.verify).not.toHaveBeenCalled();
    expect(h.createUser).not.toHaveBeenCalled();
  });
});
