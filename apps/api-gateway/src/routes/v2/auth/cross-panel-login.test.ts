import { OrganizationService, type ServiceDeps } from '@c1rcle/core/application';
import { MemoryStaffRotationStore } from '@c1rcle/core/domain';
import { MemoryInvitationRepository } from '@c1rcle/core/infrastructure';
import { betterAuth } from 'better-auth';
import { memoryAdapter } from 'better-auth/adapters/memory';
import { bearer, emailOTP, phoneNumber } from 'better-auth/plugins';
import Fastify from 'fastify';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import rateLimitPlugin from '../../../plugins/rate-limit.js';
import validateV2Plugin from '../../../plugins/validate-v2.js';

import authRoutes from './index.js';

import type { BetterAuthInstance } from '../../../plugins/auth.js';
import type { FastifyInstance } from 'fastify';

/**
 * One email is one account across every panel. These run the real Better Auth
 * on an in-memory store, because the point is what it does with an account
 * that has no password.
 */

const EMAIL = 'guest@example.com';
const PASSWORD = 'Synthetic@123';
const PHONE = '+919876543210';
const PHONE_PROOF = 'synthetic-phone-proof';

let app: FastifyInstance;
let resetToken: string;

const post = (path: string, payload: object) =>
  app.inject({ method: 'POST', url: `/api/v2/auth${path}`, payload });

beforeEach(async () => {
  resetToken = '';
  const auth = betterAuth({
    secret: 'synthetic-secret-for-tests-only-32chars',
    baseURL: 'http://localhost:8080',
    basePath: '/api/v2/auth',
    database: memoryAdapter({ user: [], session: [], account: [], verification: [] }),
    emailAndPassword: {
      enabled: true,
      sendResetPassword: ({ token }) => {
        resetToken = token;
        return Promise.resolve();
      },
    },
    user: { additionalFields: { role: { type: 'string' } } },
    plugins: [
      bearer(),
      phoneNumber({ sendOTP: () => Promise.resolve() }),
      emailOTP({ sendVerificationOTP: () => Promise.resolve() }),
    ],
  });

  app = Fastify({ logger: false });
  await app.register(validateV2Plugin);
  await app.register(rateLimitPlugin, { enabled: false });
  await app.register(
    async (instance) =>
      authRoutes(instance, {
        auth: auth as unknown as BetterAuthInstance,
        rotationStore: new MemoryStaffRotationStore(),
        organizations: new OrganizationService({
          repositories: { invitations: new MemoryInvitationRepository() },
        } as unknown as ServiceDeps),
        guestProfile: { recordVerifiedPhone: () => Promise.resolve({} as never) },
        phoneVerifier: {
          name: 'fake-phone',
          verify: (request) =>
            Promise.resolve({
              passed: request.documentNumber === PHONE && request.proofToken === PHONE_PROOF,
              provider: 'fake-phone',
              reason: 'fake',
            }),
        },
      }),
    { prefix: '/api/v2/auth' },
  );
});

afterEach(() => app.close());

describe('using a guest email in the Partner panel', () => {
  it('asks for a different email when a guest account has a password', async () => {
    const signup = { email: EMAIL, password: PASSWORD, displayName: 'Guest' };
    expect((await post('/signup', signup)).statusCode).toBe(201);

    const duplicate = await post('/partner/signup', signup);
    expect(duplicate.statusCode).toBe(409);
    expect(duplicate.json().message).toMatch(/guest account, use a different email/i);

    expect((await post('/login', { email: EMAIL, password: PASSWORD })).statusCode).toBe(200);
  });

  it('asks for a different email when a guest has no password, and never attaches one', async () => {
    const guest = await post('/guest/signup', {
      email: EMAIL,
      phoneNumber: PHONE,
      displayName: 'Guest',
      proofToken: PHONE_PROOF,
    });
    expect(guest.statusCode).toBe(201);

    // Signing up again must not attach a password: that would hand the account
    // to anyone who knows the address.
    const takeover = { email: EMAIL, password: PASSWORD, displayName: 'Someone else' };
    const duplicate = await post('/partner/signup', takeover);
    expect(duplicate.statusCode).toBe(409);
    expect(duplicate.json().message).toMatch(/guest account, use a different email/i);
    expect((await post('/login', { email: EMAIL, password: PASSWORD })).statusCode).toBe(401);

    expect((await post('/forgot-password', { email: EMAIL })).statusCode).toBe(200);
    expect(resetToken).not.toBe('');
    const reset = await post('/reset-password', { token: resetToken, newPassword: PASSWORD });
    expect(reset.statusCode).toBe(200);

    const login = await post('/login', { email: EMAIL, password: PASSWORD });
    expect(login.statusCode).toBe(200);
    // The same account, not a second one.
    expect(login.json().user.id).toBe(guest.json().user.id);
  });
});
