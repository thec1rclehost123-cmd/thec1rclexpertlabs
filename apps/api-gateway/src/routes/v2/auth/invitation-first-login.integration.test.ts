import { randomUUID } from 'node:crypto';

import { OrganizationService, type ActorContext, type ServiceDeps } from '@c1rcle/core/application';
import {
  FirestoreInvitationRepository,
  FirestoreOrganizationRepository,
  FirestoreStaffRotationStore,
  FirestoreUserAccountRepository,
  FirestoreUserDirectory,
} from '@c1rcle/core/infrastructure/firestore';
import Fastify from 'fastify';
import { Firestore } from 'firebase-admin/firestore';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { EmailSender, StaffInvitationEmail } from '@c1rcle/core/domain';

import { getGatewayConfig } from '../../../config/index.js';
import { buildPanelAuth } from '../../../lib/auth/panel-auth.js';
import { BetterAuthStaffCredentialProvisioner } from '../../../lib/auth/staff-credential-provisioner.js';
import rateLimitPlugin from '../../../plugins/rate-limit.js';
import validateV2Plugin from '../../../plugins/validate-v2.js';

import authRoutes from './index.js';

const EMULATOR = process.env.FIRESTORE_EMULATOR_HOST;
const NEW_PASSWORD = 'Synthetic-chosen-password-16';

/**
 * The path a brand-new teammate walks: invite email → sign in with the emailed
 * temporary password → choose a password → accept. Every step is the real
 * service, Better Auth and Firestore, because the break this covers sat between
 * them: each piece passed its own tests while nobody new could join a team.
 */
describe.runIf(EMULATOR)('invited teammate first login (local emulator)', () => {
  let db: Firestore;
  const quiet = { info: () => {}, warn: () => {}, error: () => {}, debug: () => {} };

  beforeAll(() => {
    if (!EMULATOR || !/^(127\.0\.0\.1|localhost):\d+$/.test(EMULATOR)) {
      throw new Error('Invitation login tests require a loopback Firestore emulator');
    }
    db = new Firestore({ projectId: 'c1rcle-v2', host: EMULATOR, ssl: false });
  });
  afterAll(async () => {
    await db.terminate();
  });

  async function fixture() {
    const sent: StaffInvitationEmail[] = [];
    const sender = {
      name: 'capture-only',
      sendStaffInvitationEmail: async (email: StaffInvitationEmail) => {
        sent.push(email);
      },
    } as unknown as EmailSender;
    const auth = buildPanelAuth(
      getGatewayConfig({
        NODE_ENV: 'test',
        BETTER_AUTH_SECRET: 'local-emulator-invitation-login-at-least-32',
        BETTER_AUTH_URL: 'http://localhost:8080',
      }),
      db,
      sender,
    );
    const userDirectory = new FirestoreUserDirectory(db);
    const rotationStore = new FirestoreStaffRotationStore(db);
    const users = new FirestoreUserAccountRepository(db);
    const organizations = new OrganizationService({
      repositories: {
        organizations: new FirestoreOrganizationRepository(db),
        invitations: new FirestoreInvitationRepository(db),
      },
      credentialProvisioner: new BetterAuthStaffCredentialProvisioner(auth, userDirectory, quiet),
      rotationStore,
      userDirectory,
      emailSender: sender,
      outbox: { append: async () => {} },
      logger: quiet,
      config: { clock: { now: () => new Date() }, ids: () => randomUUID() },
    } as unknown as ServiceDeps);
    const app = Fastify({ logger: false });
    await app.register(validateV2Plugin);
    await app.register(rateLimitPlugin, { enabled: false });
    await app.register(
      async (instance) => authRoutes(instance, { auth, rotationStore, organizations }),
      { prefix: '/api/v2/auth' },
    );

    const owner: ActorContext = {
      userId: `owner-${randomUUID()}`,
      organizationId: '',
      role: 'owner',
      capabilities: ['venue'],
    };
    const org = await organizations.create(owner, {
      name: 'Synthetic Venue',
      slug: `synthetic-${randomUUID()}`,
    });
    const email = `invitee-${randomUUID()}@example.invalid`;
    const invite = () =>
      organizations.createInvitation(
        { ...owner, organizationId: org.id },
        { organizationId: org.id, email, role: 'gate_staff', capabilities: ['venue'] },
      );
    const accept = (invitationId: string, userId: string) =>
      organizations.acceptInvitation(
        { userId, organizationId: '', role: 'member', capabilities: [] },
        { invitationId, userId },
      );
    const post = (path: string, payload: object, token?: string) =>
      app.inject({
        method: 'POST',
        url: `/api/v2/auth${path}`,
        payload,
        ...(token ? { headers: { authorization: `Bearer ${token}` } } : {}),
      });
    return { app, sent, users, rotationStore, email, invite, accept, post };
  }

  it('lets a new teammate join after replacing the emailed temporary password', async () => {
    const f = await fixture();
    const invitation = await f.invite();
    const temporaryPassword = f.sent[0]?.temporaryPassword;
    if (!temporaryPassword) throw new Error('Expected an emailed temporary password');

    const login = await f.post('/login', { email: f.email, password: temporaryPassword });
    expect(login.statusCode).toBe(200);
    const userId: string = login.json().user.id;
    expect(login.json().user).toMatchObject({ mustChangePassword: true, emailVerified: false });

    const changed = await f.post(
      '/change-password',
      { currentPassword: temporaryPassword, newPassword: NEW_PASSWORD },
      login.json().accessToken,
    );
    expect(changed.statusCode).toBe(200);
    expect(changed.json().user).toMatchObject({ mustChangePassword: false, emailVerified: true });
    expect(await f.users.getById(userId)).toMatchObject({ emailVerified: true });

    const org = await f.accept(invitation.id, userId);
    expect(org.members).toContainEqual(expect.objectContaining({ userId, role: 'gate_staff' }));
    await f.app.close();
  }, 60_000);

  it('does not verify an account that signed itself up before being invited', async () => {
    const f = await fixture();
    const signup = await f.post('/partner/signup', {
      email: f.email,
      password: 'Synthetic-original-password-16',
      displayName: 'Synthetic',
    });
    const userId: string = signup.json().user.id;
    const invitation = await f.invite();
    expect(f.sent[0]?.temporaryPassword).toBeUndefined();

    const changed = await f.post(
      '/change-password',
      { currentPassword: 'Synthetic-original-password-16', newPassword: NEW_PASSWORD },
      signup.json().accessToken,
    );
    expect(changed.statusCode).toBe(200);
    expect(changed.json().user.emailVerified).toBe(false);
    await expect(f.accept(invitation.id, userId)).rejects.toThrow('verify your email');
    await f.app.close();
  }, 60_000);
});
