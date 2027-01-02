import { randomUUID } from 'node:crypto';

import { Firestore } from 'firebase-admin/firestore';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  createPlatformAdmin,
  updatePlatformAdminRole,
} from '../../domain/models/admin-authority.js';

import { FirestorePlatformAdminRepository } from './firestore-onboarding-repository.js';
import { FirestoreUserAccountRepository } from './firestore-user-account-repository.js';
import { FirestoreUserDirectory } from './firestore-user-directory.js';

import type { UserPanel } from '../../domain/models/user-panel.js';

const EMULATOR = process.env.FIRESTORE_EMULATOR_HOST;

describe.runIf(EMULATOR)('one accounts table per panel (Firestore emulator)', () => {
  let db: Firestore;
  let users: FirestoreUserAccountRepository;

  beforeAll(() => {
    if (!EMULATOR || !/^(127\.0\.0\.1|localhost):\d+$/.test(EMULATOR))
      throw new Error('Requires loopback Firestore Emulator');
    // Its own project: this suite counts whole tables.
    db = new Firestore({ projectId: `demo-panels-${randomUUID()}`, host: EMULATOR, ssl: false });
    users = new FirestoreUserAccountRepository(db);
  });
  afterAll(async () => {
    await db.terminate();
  });

  const add = async (panel: UserPanel, email: string, id = `${panel}-${randomUUID()}`) => {
    const now = new Date();
    await db
      .collection(`${panel}_users`)
      .doc(id)
      .set({ email, name: `A ${panel}`, emailVerified: true, createdAt: now, updatedAt: now });
    return id;
  };

  it('keeps accounts with one email apart, and names the panel each belongs to', async () => {
    const email = `${randomUUID()}@example.invalid`;
    const guest = await add('guest', email);
    const partner = await add('partner', email);
    expect(await users.getByEmail(email, ['guest'])).toMatchObject({ id: guest, role: 'guest' });
    expect(await users.getByEmail(email, ['partner'])).toMatchObject({
      id: partner,
      role: 'partner',
    });
    expect(await users.getByEmail(email, ['admin'])).toBeNull();
    expect(await users.getById(partner, ['guest'])).toBeNull();
    // Staff lookups never land on the guest account.
    expect(await new FirestoreUserDirectory(db).findUserIdByEmail(email.toUpperCase())).toBe(
      partner,
    );
  });

  it('pages through every table as one list, without gaps or repeats', async () => {
    for (const panel of ['guest', 'guest', 'scanner', 'admin'] as const)
      await add(panel, `${randomUUID()}@example.invalid`);
    const seen: string[] = [];
    let cursor: string | null = null;
    let total = 0;
    do {
      const page: Awaited<ReturnType<typeof users.listAll>> = await users.listAll({
        limit: 2,
        cursor,
      });
      seen.push(...page.items.map((user) => user.id));
      total = page.total;
      cursor = page.nextCursor;
    } while (cursor);
    expect(seen).toHaveLength(total);
    expect(new Set(seen).size).toBe(total);
  });

  describe('one phone number per partner account', () => {
    const number = () => `+91${String(Math.floor(Math.random() * 1e10)).padStart(10, '0')}`;
    const partner = () => add('partner', `${randomUUID()}@example.invalid`);
    const stored = async (id: string) =>
      (await db.collection('partner_users').doc(id).get()).get('phoneNumber') as unknown;

    it('gives a number to one partner only, and frees it when they change it', async () => {
      const [first, second] = [await partner(), await partner()];
      const [shared, other] = [number(), number()];
      expect(await users.claimPartnerPhone(first, shared)).toBe(true);
      expect(await users.claimPartnerPhone(first, shared)).toBe(true);
      expect(await users.claimPartnerPhone(second, shared)).toBe(false);
      expect(await stored(second)).toBeUndefined();
      expect(await users.claimPartnerPhone(first, other)).toBe(true);
      expect(await users.claimPartnerPhone(second, shared)).toBe(true);
      expect([await stored(first), await stored(second)]).toEqual([other, shared]);
    });

    it('lets only one of several partners take a number at the same moment', async () => {
      for (let round = 0; round < 5; round += 1) {
        const ids = await Promise.all([partner(), partner(), partner()]);
        const shared = number();
        const results = await Promise.all(ids.map((id) => users.claimPartnerPhone(id, shared)));
        expect(results.filter(Boolean)).toHaveLength(1);
        const holders = await db
          .collection('partner_users')
          .where('phoneNumber', '==', shared)
          .get();
        expect(holders.docs.map((doc) => doc.id)).toEqual([ids[results.indexOf(true)]]);
      }
    }, 60_000);

    it('ignores guests, who can have the same number in their own panel', async () => {
      const shared = number();
      const guest = await add('guest', `${randomUUID()}@example.invalid`);
      await db.collection('guest_users').doc(guest).update({ phoneNumber: shared });
      expect(await users.claimPartnerPhone(await partner(), shared)).toBe(true);
      // No partner account: nothing to refuse, and nothing is created.
      expect(await users.claimPartnerPhone(guest, shared)).toBe(true);
      expect((await db.collection('partner_users').doc(guest).get()).exists).toBe(false);
    });
  });

  describe('admin_users', () => {
    const admins = () => new FirestorePlatformAdminRepository(db);
    const row = async (id: string) => (await db.collection('admin_users').doc(id).get()).data();

    it('stores a super admin as is_owner, and reads is_owner back as super', async () => {
      const id = await add('partner', `${randomUUID()}@example.invalid`);
      const email = String((await db.collection('partner_users').doc(id).get()).get('email'));
      await admins().save(createPlatformAdmin({ id, email, role: 'super' }));
      expect(await row(id)).toMatchObject({ is_owner: true, role: 'admin', isActive: true });
      expect(await admins().getById(id)).toMatchObject({ role: 'super', isActive: true });
      // Changing the column by hand is enough to take the authority away.
      await db.collection('admin_users').doc(id).update({ is_owner: false });
      expect(await admins().getById(id)).toMatchObject({ role: 'admin' });
    });

    it('gives a new admin the login of the account they were chosen by', async () => {
      const email = `${randomUUID()}@example.invalid`;
      const id = await add('partner', email);
      await db.collection('v2_auth_accounts').add({
        userId: id,
        panel: 'partner',
        providerId: 'credential',
        password: 'synthetic-hash',
      });
      await admins().save(createPlatformAdmin({ id, email, role: 'ops' }));
      const copied = await db
        .collection('v2_auth_accounts')
        .where('userId', '==', id)
        .where('panel', '==', 'admin')
        .get();
      expect(copied.docs.map((doc) => doc.get('password'))).toEqual(['synthetic-hash']);
      expect(await row(id)).toMatchObject({ email, emailVerified: true, is_owner: false });
    });

    it('changes authority without touching the login, and refuses a stale write', async () => {
      const email = `${randomUUID()}@example.invalid`;
      const id = await add('partner', email);
      await admins().save(createPlatformAdmin({ id, email, role: 'ops' }));
      await db.collection('admin_users').doc(id).update({ name: 'Renamed at login' });
      const first = await admins().getById(id);
      if (!first) throw new Error('Expected an admin');
      const promoted = updatePlatformAdminRole(first, 'super', new Date());
      await admins().save(promoted);
      expect(await row(id)).toMatchObject({ name: 'Renamed at login', is_owner: true, version: 2 });
      await expect(admins().save(promoted)).rejects.toThrow();
    });

    it('refuses a second admin with the same email, and an email that is not theirs', async () => {
      const email = `${randomUUID()}@example.invalid`;
      const guest = await add('guest', email);
      const partner = await add('partner', email);
      await admins().save(createPlatformAdmin({ id: guest, email, role: 'ops' }));
      await expect(
        admins().save(createPlatformAdmin({ id: partner, email, role: 'ops' })),
      ).rejects.toThrow('already belongs to another admin');
      await expect(
        admins().save(
          createPlatformAdmin({ id: partner, email: 'someone@else.invalid', role: 'ops' }),
        ),
      ).rejects.toThrow("doesn't match");
    });
  });
});
