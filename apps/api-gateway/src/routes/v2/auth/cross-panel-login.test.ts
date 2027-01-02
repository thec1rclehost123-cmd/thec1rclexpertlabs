import { OrganizationService, type ServiceDeps } from '@c1rcle/core/application';
import { MemoryStaffRotationStore, USER_PANELS } from '@c1rcle/core/domain';
import { MemoryInvitationRepository, MemoryUserBanRepository } from '@c1rcle/core/infrastructure';
import { betterAuth } from 'better-auth';
import { memoryAdapter } from 'better-auth/adapters/memory';
import { bearer, emailOTP, phoneNumber } from 'better-auth/plugins';
import Fastify from 'fastify';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { OrganizationRepository, UserPanel } from '@c1rcle/core/domain';

import { createPanelAuth, type PanelAuth } from '../../../lib/auth/panel-auth.js';
import authContextPlugin from '../../../plugins/auth.js';
import rateLimitPlugin from '../../../plugins/rate-limit.js';
import validateV2Plugin from '../../../plugins/validate-v2.js';

import authRoutes from './index.js';

import type { BetterAuthInstance } from '../../../plugins/auth.js';
import type { FastifyInstance } from 'fastify';

/**
 * One email is one account per panel. These run the real Better Auth, one
 * instance per panel as in production, each on its own in-memory store. How the
 * panels share Firestore tables is covered by `panel-tables.integration.test.ts`.
 */

const EMAIL = 'amit@example.com';
const PASSWORD = 'Synthetic@123';
const OTHER_PASSWORD = 'Different@456';
const SHARED = 'api.example.test';
const HOSTS = new Map<string, UserPanel>(
  USER_PANELS.map((panel) => [`${panel}-api.example.test`, panel]),
);

let app: FastifyInstance;
let auth: PanelAuth;
let resetToken: string;

const post = (path: string, payload: object, host = SHARED, token?: string) =>
  app.inject({
    method: 'POST',
    url: `/api/v2/auth${path}`,
    payload,
    headers: { host, ...(token ? { authorization: `Bearer ${token}` } : {}) },
  });
const get = (url: string, token: string, host = SHARED) =>
  app.inject({ url, headers: { host, authorization: `Bearer ${token}` } });
const signUp = (path: string, password = PASSWORD, host = SHARED) =>
  post(path, { email: EMAIL, password, displayName: 'Amit' }, host);
const login = (password = PASSWORD, host = SHARED) =>
  post('/login', { email: EMAIL, password }, host);
/** Admin and scanner accounts are created by other people, never by signing up. */
const createAccount = async (panel: UserPanel, password = PASSWORD) =>
  (await auth.for(panel).api.signUpEmail({ body: { email: EMAIL, password, name: 'Amit' } })).user;

beforeEach(async () => {
  resetToken = '';
  const instance = () =>
    betterAuth({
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
      plugins: [
        bearer(),
        phoneNumber({ sendOTP: () => Promise.resolve() }),
        emailOTP({ sendVerificationOTP: () => Promise.resolve() }),
      ],
    }) as unknown as BetterAuthInstance;
  auth = createPanelAuth(
    { guest: instance(), partner: instance(), scanner: instance(), admin: instance() },
    { hosts: HOSTS },
  );

  app = Fastify({ logger: false });
  await app.register(validateV2Plugin);
  await app.register(rateLimitPlugin, { enabled: false });
  await app.register(authContextPlugin, {
    auth,
    organizations: {
      getById: () =>
        Promise.resolve({
          status: 'active',
          members: [{ userId: 'nobody', role: 'owner', capabilities: ['venue'] }],
        }),
    } as unknown as OrganizationRepository,
    rotationStore: new MemoryStaffRotationStore(),
    userBans: new MemoryUserBanRepository(),
  });
  await app.register(
    async (routes) =>
      authRoutes(routes, {
        auth,
        rotationStore: new MemoryStaffRotationStore(),
        organizations: new OrganizationService({
          repositories: { invitations: new MemoryInvitationRepository() },
        } as unknown as ServiceDeps),
      }),
    { prefix: '/api/v2/auth' },
  );
  app.get('/api/v2/admin/probe', (request) => ({ userId: request.actor?.userId ?? null }));
});

afterEach(() => app.close());

describe('one email, one account per panel', () => {
  it('lets the same email join the Guest and Partner panels as two accounts', async () => {
    const guest = await signUp('/signup');
    const partner = await signUp('/partner/signup', OTHER_PASSWORD);
    expect([guest.statusCode, partner.statusCode]).toEqual([201, 201]);
    expect(guest.json().user).toMatchObject({ email: EMAIL, role: 'guest' });
    expect(partner.json().user).toMatchObject({ email: EMAIL, role: 'partner' });
    expect(partner.json().user.id).not.toBe(guest.json().user.id);
  });

  it.each(['/signup', '/partner/signup'])('refuses the same email twice at %s', async (path) => {
    expect((await signUp(path)).statusCode).toBe(201);
    const again = await signUp(path, OTHER_PASSWORD);
    expect(again.statusCode).toBe(409);
    // The refused attempt must not have changed the account's password.
    expect((await login(OTHER_PASSWORD)).statusCode).toBe(401);
    expect((await login()).statusCode).toBe(200);
  });
});

describe("signing in at a panel's own API address", () => {
  it('opens that panel even when every account has the same email and password', async () => {
    const ids: Partial<Record<UserPanel, string>> = {};
    for (const panel of USER_PANELS) ids[panel] = (await createAccount(panel)).id;
    expect(new Set(Object.values(ids)).size).toBe(4);
    for (const [host, panel] of HOSTS) {
      const response = await login(PASSWORD, host);
      expect(response.statusCode).toBe(200);
      expect(response.json().user.id).toBe(ids[panel]);
    }
  });

  it("refuses another panel's password", async () => {
    await createAccount('guest');
    expect((await login(PASSWORD, 'partner-api.example.test')).statusCode).toBe(401);
    expect((await login(PASSWORD, 'admin-api.example.test')).statusCode).toBe(401);
  });

  it("refuses another panel's session", async () => {
    const token = (await signUp('/partner/signup')).json().accessToken as string;
    const session = '/api/v2/auth/session';
    expect((await get(session, token, 'partner-api.example.test')).statusCode).toBe(200);
    expect((await get(session, token, 'admin-api.example.test')).statusCode).toBe(401);
    expect((await get(session, token, 'guest-api.example.test')).statusCode).toBe(401);
  });

  it('lets partners use the scanner, and door staff use the dashboard', async () => {
    const partner = await createAccount('partner', PASSWORD);
    const scanner = await createAccount('scanner', OTHER_PASSWORD);
    const signedIn = async (password: string, host: string) =>
      (await login(password, host)).json().user;
    expect((await signedIn(PASSWORD, 'scanner-api.example.test')).id).toBe(partner.id);
    // The frontends know three roles; door staff are partner staff to them.
    expect(await signedIn(OTHER_PASSWORD, 'partner-api.example.test')).toMatchObject({
      id: scanner.id,
      role: 'partner',
    });
  });
});

describe('signing in at the shared address', () => {
  it('finds the account whose password matches', async () => {
    const partner = await createAccount('partner', PASSWORD);
    const admin = await createAccount('admin', OTHER_PASSWORD);
    expect((await login(PASSWORD)).json().user.id).toBe(partner.id);
    expect((await login(OTHER_PASSWORD)).json().user.id).toBe(admin.id);
  });

  it('answers an unknown email and a wrong password identically', async () => {
    await createAccount('partner');
    const wrong = await login('Wrong@password1');
    const unknown = await post('/login', { email: 'nobody@example.com', password: PASSWORD });
    expect(wrong.statusCode).toBe(401);
    const { requestId: _a, ...wrongBody } = wrong.json();
    const { requestId: _b, ...unknownBody } = unknown.json();
    expect(unknownBody).toEqual(wrongBody);
  });
});

describe('admin routes', () => {
  it('accept only a session signed in to the Admin panel', async () => {
    const probe = '/api/v2/admin/probe';
    const admin = await createAccount('admin');
    const partnerToken = (await signUp('/partner/signup', OTHER_PASSWORD)).json().accessToken;
    const adminToken = (await login(PASSWORD, 'admin-api.example.test')).json().accessToken;
    expect((await get(probe, partnerToken)).statusCode).toBe(401);
    expect((await get(probe, adminToken)).json()).toEqual({ userId: admin.id });
  });
});

describe('passwords belong to one panel', () => {
  it("resets only the calling panel's password", async () => {
    await createAccount('guest');
    await createAccount('partner');
    const host = 'partner-api.example.test';
    expect((await post('/forgot-password', { email: EMAIL }, host)).statusCode).toBe(200);
    expect(resetToken).not.toBe('');
    const reset = { token: resetToken, newPassword: OTHER_PASSWORD };
    expect((await post('/reset-password', reset, host)).statusCode).toBe(200);
    expect((await login(OTHER_PASSWORD, host)).statusCode).toBe(200);
    expect((await login(PASSWORD, host)).statusCode).toBe(401);
    expect((await login(PASSWORD, 'guest-api.example.test')).statusCode).toBe(200);
  });

  it('changes only the signed-in account, and keeps the other panel signed in', async () => {
    const guestToken = (await signUp('/signup')).json().accessToken as string;
    const partnerToken = (await signUp('/partner/signup')).json().accessToken as string;
    const changed = await post(
      '/change-password',
      { currentPassword: PASSWORD, newPassword: OTHER_PASSWORD },
      SHARED,
      partnerToken,
    );
    expect(changed.statusCode).toBe(200);
    expect((await get('/api/v2/auth/session', partnerToken)).statusCode).toBe(401);
    expect((await get('/api/v2/auth/session', guestToken)).statusCode).toBe(200);
    expect((await login(PASSWORD, 'guest-api.example.test')).statusCode).toBe(200);
  });
});
