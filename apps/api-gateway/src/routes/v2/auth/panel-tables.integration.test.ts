import { randomUUID } from 'node:crypto';

import { createOrganization, MemoryStaffRotationStore } from '@c1rcle/core/domain';
import {
  FirestoreOrganizationRepository,
  FirestorePlatformAdminRepository,
  FirestoreUserBanRepository,
  migratePanelUsers,
} from '@c1rcle/core/infrastructure/firestore';
import Fastify from 'fastify';
import { Firestore } from 'firebase-admin/firestore';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { OrganizationService } from '@c1rcle/core/application';
import type { EmailSender } from '@c1rcle/core/domain';

import { getGatewayConfig } from '../../../config/index.js';
import { buildPanelAuth } from '../../../lib/auth/panel-auth.js';
import authContextPlugin from '../../../plugins/auth.js';
import rateLimitPlugin from '../../../plugins/rate-limit.js';
import validateV2Plugin from '../../../plugins/validate-v2.js';

import authRoutes from './index.js';

import type { FastifyInstance } from 'fastify';

const EMULATOR = process.env.FIRESTORE_EMULATOR_HOST;
const PASSWORD = 'Synthetic-panel-password-16';
const CHANGED = 'Synthetic-changed-password-16';
const host = (panel: string) => `${panel}-api.example.test`;

/** The real login code over the real tables, before and after the accounts are moved. */
describe.runIf(EMULATOR)('accounts in one table per panel (local emulator)', () => {
  let db: Firestore;
  let app: FastifyInstance;
  let emailedCode = '';

  beforeEach(async () => {
    if (!EMULATOR || !/^(127\.0\.0\.1|localhost):\d+$/.test(EMULATOR))
      throw new Error('Requires loopback Firestore Emulator');
    db = new Firestore({ projectId: `demo-panel-${randomUUID()}`, host: EMULATOR, ssl: false });
    const auth = buildPanelAuth(
      getGatewayConfig({
        NODE_ENV: 'test',
        BETTER_AUTH_SECRET: 'local-emulator-panel-tables-at-least-32',
        BETTER_AUTH_URL: 'http://localhost:8080',
        PANEL_API_HOSTS: ['guest', 'partner', 'scanner', 'admin']
          .map((panel) => `${panel}=${host(panel)}`)
          .join(','),
      }),
      db,
      {
        name: 'capture-only',
        sendOtpEmail: async (_email: string, code: string) => {
          emailedCode = code;
        },
      } as EmailSender,
    );
    const rotationStore = new MemoryStaffRotationStore();
    app = Fastify({ logger: false });
    await app.register(validateV2Plugin);
    await app.register(rateLimitPlugin, { enabled: false });
    await app.register(authContextPlugin, {
      auth,
      organizations: new FirestoreOrganizationRepository(db),
      rotationStore,
      userBans: new FirestoreUserBanRepository(db),
    });
    await app.register(
      async (routes) =>
        authRoutes(routes, { auth, rotationStore, organizations: {} as OrganizationService }),
      { prefix: '/api/v2/auth' },
    );
    app.get('/api/v2/admin/probe', (request, reply) =>
      request.actor ? { ok: true } : reply.status(401).send({}),
    );
  });
  afterEach(async () => {
    await app.close();
    await db.terminate();
  });

  const post = (path: string, payload: object, at: string, token?: string) =>
    app.inject({
      method: 'POST',
      url: `/api/v2/auth${path}`,
      payload,
      headers: { host: host(at), ...(token ? { authorization: `Bearer ${token}` } : {}) },
    });
  const signUp = async (path: string, email: string, at: string) => {
    const response = await post(path, { email, password: PASSWORD, displayName: 'Amit' }, at);
    expect(response.statusCode).toBe(201);
    return { id: response.json().user.id as string, token: response.json().accessToken as string };
  };
  const login = (email: string, at: string, password = PASSWORD) =>
    post('/login', { email, password }, at);
  const session = async (token: string, at: string, url = '/api/v2/auth/session') =>
    (await app.inject({ url, headers: { host: host(at), authorization: `Bearer ${token}` } }))
      .statusCode;
  const rows = async (table: string) => (await db.collection(table).get()).docs;

  it('writes each account to its own table and names the panel on logins and sessions', async () => {
    const email = 'amit@example.invalid';
    const guest = await signUp('/signup', email, 'guest');
    const partner = await signUp('/partner/signup', email, 'partner');
    expect((await rows('guest_users')).map((doc) => doc.id)).toEqual([guest.id]);
    expect((await rows('partner_users')).map((doc) => doc.id)).toEqual([partner.id]);
    expect(await rows('v2_auth_users')).toHaveLength(0);
    for (const table of ['v2_auth_accounts', 'v2_auth_sessions'])
      expect((await rows(table)).map((doc) => [doc.get('userId'), doc.get('panel')])).toEqual(
        expect.arrayContaining([
          [guest.id, 'guest'],
          [partner.id, 'partner'],
        ]),
      );
    const repeat = await post(
      '/partner/signup',
      { email, password: CHANGED, displayName: 'Again' },
      'partner',
    );
    expect(repeat.statusCode).toBe(409);
    expect(await session(guest.token, 'guest')).toBe(200);
    expect(await session(guest.token, 'partner')).toBe(401);
  }, 60_000);

  describe('after moving accounts from the old single table', () => {
    /** Puts an account back the way the old code stored it. */
    async function makeOld(id: string, from: string, role: string) {
      const ref = db.collection(from).doc(id);
      const data = (await ref.get()).data();
      if (!data) throw new Error('Expected an account');
      await db
        .collection('v2_auth_users')
        .doc(id)
        .set({ ...data, role });
      await ref.delete();
      for (const table of ['v2_auth_accounts', 'v2_auth_sessions'])
        for (const doc of (await rows(table)).filter((row) => row.get('userId') === id)) {
          const { panel: _panel, ...old } = doc.data();
          await doc.ref.set(old);
        }
    }

    it('keeps ids and passwords, and keeps the panels of one person apart', async () => {
      const guest = await signUp('/signup', 'guest@example.invalid', 'guest');
      const owner = await signUp('/partner/signup', 'owner@example.invalid', 'partner');
      const door = await signUp('/partner/signup', 'door@example.invalid', 'partner');
      await makeOld(guest.id, 'guest_users', 'guest');
      await makeOld(owner.id, 'partner_users', 'partner');
      await makeOld(door.id, 'partner_users', 'partner');
      const org = createOrganization({
        id: 'org-1',
        name: 'Synthetic',
        slug: 'synthetic',
        ownerId: owner.id,
        capabilities: ['venue'],
      });
      await new FirestoreOrganizationRepository(db).save({
        ...org,
        members: [
          ...org.members,
          { userId: door.id, role: 'gate_staff', capabilities: [], joinedAt: org.createdAt },
        ],
      });
      // The workspace owner is also a super admin: one person, two panels.
      const now = new Date().toISOString();
      await db.collection('v2_admins').doc(owner.id).set({
        id: owner.id,
        email: 'owner@example.invalid',
        role: 'super',
        isActive: true,
        version: 1,
        createdAt: now,
        updatedAt: now,
      });
      await db.collection('v2_admins').doc('ghost').set({ email: 'ghost@example.invalid' });

      const check = await migratePanelUsers(db, { apply: false });
      expect(check.toCopy).toEqual({ guest: 1, partner: 1, scanner: 1, admin: 1 });
      expect(await rows('guest_users')).toHaveLength(0);

      const report = await migratePanelUsers(db, { apply: true });
      expect(report).toEqual(check);
      expect(report).toMatchObject({
        users: 3,
        inSeveralPanels: 1,
        panelCombinations: { 'partner + admin': 1 },
        loginsTagged: 3,
        loginsCopied: 1,
        sessionsKept: 2,
        sessionsEnded: 1,
        problems: ['ghost: admin record without an account, not copied'],
      });
      expect((await db.collection('partner_users').doc(owner.id).get()).data()).toMatchObject({
        email: 'owner@example.invalid',
        types: ['venue'],
      });
      const adminRow = (await db.collection('admin_users').doc(owner.id).get()).data();
      expect(adminRow).toMatchObject({ is_owner: true, isActive: true });
      expect(await new FirestorePlatformAdminRepository(db).getById(owner.id)).toMatchObject({
        role: 'super',
      });

      // Single-panel people are still signed in; nobody has to reset a password.
      expect(await session(guest.token, 'guest')).toBe(200);
      expect(await session(door.token, 'scanner')).toBe(200);
      expect(await session(owner.token, 'partner')).toBe(401);
      expect((await login('door@example.invalid', 'scanner')).json().user.id).toBe(door.id);
      const partnerLogin = (await login('owner@example.invalid', 'partner')).json();
      const adminLogin = (await login('owner@example.invalid', 'admin')).json();
      expect(partnerLogin.user).toMatchObject({ id: owner.id, role: 'partner' });
      expect(adminLogin.user).toMatchObject({ id: owner.id, role: 'admin' });

      // Same id in both panels, but the sessions and passwords don't mix.
      const probe = '/api/v2/admin/probe';
      expect(await session(partnerLogin.accessToken, 'partner', probe)).toBe(401);
      expect(await session(partnerLogin.accessToken, 'admin', probe)).toBe(401);
      expect(await session(adminLogin.accessToken, 'admin', probe)).toBe(200);
      const changed = await post(
        '/change-password',
        { currentPassword: PASSWORD, newPassword: CHANGED },
        'partner',
        partnerLogin.accessToken,
      );
      expect(changed.statusCode).toBe(200);
      expect((await login('owner@example.invalid', 'partner', CHANGED)).statusCode).toBe(200);
      expect((await login('owner@example.invalid', 'partner')).statusCode).toBe(401);
      expect((await login('owner@example.invalid', 'admin', CHANGED)).statusCode).toBe(401);
      expect((await login('owner@example.invalid', 'admin')).statusCode).toBe(200);
      expect(await session(adminLogin.accessToken, 'admin', probe)).toBe(200);

      // The old tables are untouched, and a second run has nothing to do.
      expect(await rows('v2_auth_users')).toHaveLength(3);
      const again = await migratePanelUsers(db, { apply: true });
      expect(again.toCopy).toEqual({ guest: 0, partner: 0, scanner: 0, admin: 0 });
      expect(again).toMatchObject({ loginsTagged: 0, loginsCopied: 0, sessionsKept: 0 });
      expect((await login('owner@example.invalid', 'partner', CHANGED)).statusCode).toBe(200);
    }, 90_000);

    it('works with one API address for all panels', async () => {
      const email = 'guest-and-admin@example.invalid';
      const at = 'shared'; // Not in PANEL_API_HOSTS: nothing says which panel is calling.
      const person = await signUp('/signup', email, at);
      const door = await signUp('/partner/signup', 'door@example.invalid', at);
      await makeOld(person.id, 'guest_users', 'guest');
      await makeOld(door.id, 'partner_users', 'partner');
      const now = new Date().toISOString();
      const admin = { id: person.id, email, role: 'super', isActive: true, version: 1 };
      await db
        .collection('v2_admins')
        .doc(person.id)
        .set({ ...admin, createdAt: now, updatedAt: now });
      const org = createOrganization({ id: 'org-1', name: 'S', slug: 's', ownerId: 'someone' });
      await new FirestoreOrganizationRepository(db).save({
        ...org,
        members: [
          ...org.members,
          { userId: door.id, role: 'gate_staff', capabilities: [], joinedAt: org.createdAt },
        ],
      });
      const report = await migratePanelUsers(db, { apply: true });
      expect(report.panelCombinations).toEqual({ 'guest + admin': 1 });
      const probe = '/api/v2/admin/probe';

      // Admin panel: a password opens the admin account, not the guest one.
      const adminLogin = (await login(email, at)).json();
      expect(adminLogin.user).toMatchObject({ id: person.id, role: 'admin' });
      expect(await session(adminLogin.accessToken, at, probe)).toBe(200);

      // Guest panel: an email code opens the guest account.
      expect((await post('/email-otp/send', { email }, at)).statusCode).toBe(200);
      const guestLogin = await post('/email-otp/sign-in', { email, code: emailedCode }, at);
      expect(guestLogin.json().user).toMatchObject({ id: person.id, role: 'guest' });
      expect(await session(guestLogin.json().accessToken, at)).toBe(200);
      expect(await session(guestLogin.json().accessToken, at, probe)).toBe(401);

      // Scanner app: door staff keep their login.
      expect((await login('door@example.invalid', at)).json().user.id).toBe(door.id);

      // Partner panel: the same email can join, once, with its own password.
      const partner = { email, password: CHANGED, displayName: 'Amit' };
      expect((await post('/partner/signup', partner, at)).statusCode).toBe(201);
      expect((await post('/partner/signup', partner, at)).statusCode).toBe(409);
      expect((await login(email, at, CHANGED)).json().user.role).toBe('partner');
      expect((await login(email, at)).json().user.role).toBe('admin');
    }, 90_000);

    it('copies partner phone numbers, and keeps a shared one with whoever verified it first', async () => {
      const ids: string[] = [];
      for (const name of ['late', 'early', 'alone', 'unverified']) {
        const { id } = await signUp('/partner/signup', `${name}@example.invalid`, 'partner');
        await makeOld(id, 'partner_users', 'partner');
        ids.push(id);
      }
      const [late = '', early = '', alone = '', unverified = ''] = ids;
      const profile = (id: string, phoneNumber: string, phoneVerifiedAt?: string) =>
        db
          .collection('v2_guest_profiles')
          .doc(id)
          .set({ userId: id, phoneNumber, ...(phoneVerifiedAt ? { phoneVerifiedAt } : {}) });
      await profile(late, '+919000000001', '2026-12-02T00:00:00.000Z');
      await profile(early, '+919000000001', '2026-12-01T00:00:00.000Z');
      await profile(alone, '+919000000002', '2026-12-03T00:00:00.000Z');
      await profile(unverified, '+919000000003');

      const report = await migratePanelUsers(db, { apply: true });
      expect(report.toCopy.partner).toBe(4);
      expect(report.partnerPhones).toBe(2);
      expect(report.problems).toEqual([
        `${late}: copied to partner_users without its phone number, which ${early} already has`,
      ]);
      const phones = Object.fromEntries(
        (await rows('partner_users')).map((doc) => [doc.id, doc.get('phoneNumber') as unknown]),
      );
      expect(phones).toEqual({
        [late]: undefined,
        [early]: '+919000000001',
        [alone]: '+919000000002',
        [unverified]: undefined,
      });
      expect((await login('late@example.invalid', 'partner')).statusCode).toBe(200);
    }, 90_000);

    it('reports, and does not overwrite, an account that joined the new table first', async () => {
      const old = await signUp('/signup', 'same@example.invalid', 'guest');
      await makeOld(old.id, 'guest_users', 'guest');
      const newer = await signUp('/signup', 'same@example.invalid', 'guest');
      const report = await migratePanelUsers(db, { apply: true });
      expect(report.toCopy.guest).toBe(0);
      expect(report.problems).toEqual([
        `${old.id}: not copied to guest_users, its email is already used there by ${newer.id}`,
      ]);
      expect((await rows('guest_users')).map((doc) => doc.id)).toEqual([newer.id]);
    }, 60_000);
  });
});
