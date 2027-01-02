/* eslint-disable no-restricted-syntax, @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-non-null-assertion -- Dev-only seed for a local Firestore project (refuses c1rcle-v2 and NODE_ENV=production); reads untyped API JSON and marks seeded users verified directly. */
import { randomUUID } from 'node:crypto';

import { createGuestProfile, createPlatformAdmin } from '@c1rcle/core/domain';
import { USER_TABLES } from '@c1rcle/core/infrastructure/firestore';
import { getApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

import type { AdminRole } from '@c1rcle/core/domain';

import { buildApp } from '../app.js';
import { getGatewayConfig } from '../config/index.js';
import { createV2Services } from '../lib/v2-services.js';

import type { FastifyInstance } from 'fastify';

/**
 * ─── Dev panel seed: one working login per panel + sample data ────────────────
 *
 * DEV ONLY. Gives every panel developer a ready account on a fresh Firestore
 * project, by driving the real `/api/v2` routes in-process (no server needed):
 *
 *   admin console   super admin + a second (ops) admin for dual-control actions
 *   partner (host)  onboarded, KYC-approved host org with a venue and events
 *   partner (promo) promoter org, only when a promoter agreement is configured
 *   guest portal    two guests with verified email/phone, one holding an RSVP
 *   scanner app     a door code for the free event
 *
 * Three things real users prove through providers are written directly instead,
 * because no provider is configured locally: email verification, phone
 * verification (Firebase phone auth) and the first platform admins. KYC
 * documents are registered by storage path only; no file is uploaded.
 * Paid checkout is skipped: it needs Razorpay test keys.
 *
 * Usage (from the repo root):
 *   pnpm --filter api-gateway seed:dev-panels
 *
 * Safe to re-run: existing accounts log in instead of signing up, and an
 * already-approved host org is reused. Each run adds one more set of events.
 */

const PASSWORD = process.env.SEED_PASSWORD ?? 'C1rcleDev@2026';
const EMAIL_DOMAIN = process.env.SEED_EMAIL_DOMAIN ?? 'example.com';

interface SeedUser {
  key: string;
  email: string;
  displayName: string;
  kind: 'guest' | 'partner';
  phone: string;
  adminRole?: AdminRole;
}

const USERS: SeedUser[] = [
  {
    key: 'admin',
    displayName: 'Dev Super Admin',
    kind: 'guest',
    phone: '+919000000001',
    adminRole: 'super',
  },
  {
    key: 'ops',
    displayName: 'Dev Ops Admin',
    kind: 'guest',
    phone: '+919000000002',
    adminRole: 'ops',
  },
  { key: 'host', displayName: 'Dev Host Partner', kind: 'partner', phone: '+919000000003' },
  { key: 'venue', displayName: 'Dev Venue Partner', kind: 'partner', phone: '+919000000007' },
  { key: 'promoter', displayName: 'Dev Promoter Partner', kind: 'partner', phone: '+919000000004' },
  { key: 'guest', displayName: 'Dev Guest One', kind: 'guest', phone: '+919000000005' },
  { key: 'guest2', displayName: 'Dev Guest Two', kind: 'guest', phone: '+919000000006' },
].map((user) => ({ ...user, email: `dev.${user.key}@${EMAIL_DOMAIN}` })) as SeedUser[];

const KYC_LABELS = ['id_front', 'id_back', 'selfie'] as const;

interface Session {
  userId: string;
  token: string;
}

class SeedError extends Error {}

let app: FastifyInstance;

async function call(
  step: string,
  method: 'GET' | 'POST',
  url: string,
  options: { token?: string; orgId?: string; body?: unknown; ok?: number[] } = {},
): Promise<{ status: number; json: any }> {
  const headers: Record<string, string> = {};
  if (options.token) headers.authorization = `Bearer ${options.token}`;
  if (options.orgId) headers['x-organization-id'] = options.orgId;
  let response = await send();
  // Auth and command routes are rate limited per minute; wait it out instead of failing.
  for (let attempt = 1; response.statusCode === 429 && attempt <= 6; attempt++) {
    console.info(`  ..  ${step}: rate limited, waiting 15s (${attempt}/6)`);
    await new Promise((resolve) => setTimeout(resolve, 15_000));
    response = await send();
  }
  function send() {
    return app.inject({
      method,
      url: `/api/v2${url}`,
      headers:
        method === 'POST' ? { ...headers, 'idempotency-key': `seed-${randomUUID()}` } : headers,
      ...(options.body === undefined ? {} : { payload: options.body as object }),
    });
  }
  let json: any = null;
  try {
    json = response.json();
  } catch {
    json = response.body;
  }
  const ok = options.ok ?? [200, 201, 204];
  if (!ok.includes(response.statusCode)) {
    throw new SeedError(
      `${step}: ${method} ${url} -> ${response.statusCode} ${JSON.stringify(json)}`,
    );
  }
  console.info(`  ok  ${step} (${response.statusCode})`);
  return { status: response.statusCode, json };
}

async function signUpOrLogIn(user: SeedUser): Promise<Session> {
  const login = await call(`log in ${user.email}`, 'POST', '/auth/login', {
    body: { email: user.email, password: PASSWORD },
    ok: [200, 400, 401, 403],
  });
  if (login.status === 200) return { userId: login.json.user.id, token: login.json.accessToken };
  const signupPath = user.kind === 'partner' ? '/auth/partner/signup' : '/auth/signup';
  const signup = await call(`sign up ${user.email}`, 'POST', signupPath, {
    body: { email: user.email, password: PASSWORD, displayName: user.displayName },
  });
  return { userId: signup.json.user.id, token: signup.json.accessToken };
}

async function main(): Promise<void> {
  const config = getGatewayConfig();
  if (config.STORAGE_DRIVER !== 'firestore') {
    throw new SeedError('Set STORAGE_DRIVER=firestore: the memory driver keeps nothing.');
  }
  if (config.NODE_ENV === 'production' || config.FIRESTORE_PROJECT_ID === 'c1rcle-v2') {
    throw new SeedError(
      `Refusing to seed ${config.FIRESTORE_PROJECT_ID} (NODE_ENV=${config.NODE_ENV}). ` +
        'This script is for a local development project only.',
    );
  }
  console.info(`Seeding Firestore project "${config.FIRESTORE_PROJECT_ID}"\n`);

  app = await buildApp({});
  await app.ready();
  const services = createV2Services();
  const repos = services.repos();
  const db = getFirestore(getApp('c1rcle-v2'));

  // ── 1. Accounts ─────────────────────────────────────────────────────────────
  console.info('1. Accounts');
  const sessions = new Map<string, Session>();
  for (const user of USERS) sessions.set(user.key, await signUpOrLogIn(user));

  // ── 2. Provider proofs written directly (email, phone) + platform admins ───
  console.info('2. Verified email/phone and platform admins');
  for (const user of USERS) {
    const { userId } = sessions.get(user.key)!;
    await db
      .collection(USER_TABLES[user.kind])
      .doc(userId)
      .set({ emailVerified: true }, { merge: true });
    const existing = await repos.guestProfiles.getByUserId(userId);
    const base =
      existing ??
      createGuestProfile(userId, {
        displayName: user.displayName,
        dateOfBirth: '1998-01-01',
        city: 'Mumbai',
        tastes: [],
        intents: [],
      });
    await repos.guestProfiles.save({
      ...base,
      phoneNumber: user.phone,
      phoneVerifiedAt: base.phoneVerifiedAt ?? new Date().toISOString(),
    });
    if (user.adminRole) {
      const admin = await repos.platformAdmins.getById(userId);
      if (!admin?.isActive) {
        await repos.platformAdmins.save(
          createPlatformAdmin({ id: userId, email: user.email, role: user.adminRole }),
        );
      }
    }
    console.info(
      `  ok  ${user.email} verified${user.adminRole ? ` + ${user.adminRole} admin` : ''}`,
    );
  }

  // Admin routes only accept a session signed in to the Admin panel.
  for (const user of USERS.filter((candidate) => candidate.adminRole))
    sessions.set(user.key, await signUpOrLogIn(user));

  const admin = sessions.get('admin')!;

  // ── 3. Partner onboarding (application -> KYC -> admin approval -> org) ────
  async function onboard(
    key: 'host' | 'venue' | 'promoter',
    requestedType: 'host' | 'venue' | 'promoter',
  ): Promise<string> {
    const { token, userId } = sessions.get(key)!;
    const me = await call(
      `${key}: onboarding status`,
      'GET',
      `/onboarding/me?requestedType=${requestedType}`,
      {
        token,
      },
    );
    const existing = me.json?.request as {
      id: string;
      status: string;
      provisionedOrganizationId: string | null;
    } | null;
    if (existing?.provisionedOrganizationId) return existing.provisionedOrganizationId;

    let requestId: string | undefined = existing?.id;
    if (!requestId) {
      const start = await call(`${key}: start application`, 'POST', '/onboarding/applications', {
        token,
        body: {
          requestedType,
          plan: 'basic',
          profile: {
            legalName: {
              host: 'Dev Host Hospitality',
              venue: 'Dev Sky Bar Pvt Ltd',
              promoter: 'Dev Promoter Collective',
            }[key],
            contactPerson: USERS.find((u) => u.key === key)!.displayName,
            phone: USERS.find((u) => u.key === key)!.phone.slice(3),
            city: 'Mumbai',
            kyc: {
              identity: {
                idType: 'passport',
                idNumber: { host: 'P1234567', venue: 'P2345678', promoter: 'P7654321' }[key],
              },
            },
          },
        },
      });
      requestId = start.json.id as string;
    }
    const alreadySubmitted = existing?.status === 'submitted';
    if (requestedType === 'promoter' && !alreadySubmitted) {
      const agreement = await call('promoter: agreement', 'GET', '/onboarding/promoter-agreement', {
        token,
      });
      if (!agreement.json.activationAvailable) {
        throw new SeedError(
          'promoter agreement not configured (PROMOTER_AGREEMENT_ARTIFACT); promoter org skipped',
        );
      }
      await call(
        'promoter: accept agreement',
        'POST',
        `/onboarding/applications/${requestId}/promoter-agreement/accept`,
        {
          token,
          body: { version: agreement.json.agreement.version },
        },
      );
    }
    if (!alreadySubmitted) {
      for (const label of KYC_LABELS) {
        await call(
          `${key}: register ${label}`,
          'POST',
          `/onboarding/applications/${requestId}/documents`,
          {
            token,
            body: { label, storagePath: `kyc/${userId}/${requestId}/${label}` },
          },
        );
      }
      await call(`${key}: submit`, 'POST', `/onboarding/applications/${requestId}/submit`, {
        token,
      });
    }
    for (const label of KYC_LABELS) {
      await call(
        `admin: verify ${key} ${label}`,
        'POST',
        `/admin/onboarding/applications/${requestId}/documents/${label}/verify`,
        { token: admin.token, body: {} },
      );
    }
    const approve = await call(
      `admin: approve ${key}`,
      'POST',
      `/admin/onboarding/applications/${requestId}/approve`,
      {
        token: admin.token,
        body: {},
      },
    );
    return approve.json.organization.id as string;
  }

  console.info('3. Host partner onboarding');
  const hostOrgId = await onboard('host', 'host');
  const host = { token: sessions.get('host')!.token, orgId: hostOrgId };

  console.info('3b. Venue partner onboarding');
  const venueOrgId = await onboard('venue', 'venue');
  const venueOwner = { token: sessions.get('venue')!.token, orgId: venueOrgId };

  // ── 4. Venue + slots -> host slot requests -> events ────────────────────────
  console.info('4. Venue, slots, slot requests, events and tiers');
  const stamp = Date.now().toString(36);
  const venue = await call('venue: create venue', 'POST', `/organizations/${venueOrgId}/venues`, {
    ...venueOwner,
    body: {
      name: 'Dev Sky Bar',
      slug: `dev-sky-bar-${stamp}`,
      description: 'Rooftop bar used for local development sample data.',
      capacity: 300,
      city: 'Mumbai',
    },
  });
  const venueId = venue.json.id as string;
  const partnership = await call('host: request venue partnership', 'POST', '/partnerships', {
    ...host,
    body: { venueId, initiatedBy: 'host', message: 'Dev sample partnership' },
  });
  await call(
    'venue: approve partnership',
    'POST',
    `/partnerships/${partnership.json.id}/approve`,
    venueOwner,
  );
  const day = 24 * 60 * 60_000;
  // Each run books its own dates: a host may not hold two requests for the same time.
  const runOffsetDays = 20 + Math.floor(Math.random() * 300);
  const at = (inDays: number, hour: number) => {
    const date = new Date(Date.now() + (runOffsetDays + inDays) * day);
    date.setUTCHours(hour, 0, 0, 0);
    return date.toISOString();
  };

  /**
   * Venue publishes a slot; host requests it with an event draft; venue accepts.
   * The draft is sent on purpose: accepting a request without one currently
   * fails on Firestore (eventDraft: undefined in the slot-request write).
   */
  async function hostEvent(title: string, inDays: number, tiers: object[], accept = true) {
    const startAt = at(inDays, 14); // 19:30 IST
    const endAt = at(inDays, 20); //   01:30 IST
    const slot = await call(
      `venue: publish slot "${title}"`,
      'POST',
      `/venues/${venueId}/calendar/availability`,
      {
        ...venueOwner,
        body: {
          label: title,
          startTime: startAt,
          endTime: endAt,
          timezone: 'Asia/Kolkata',
          notes: 'Dev sample slot',
        },
      },
    );
    const eventFields = {
      title,
      summary: `${title} at Dev Sky Bar.`,
      description: `${title}: sample event created by the dev panel seed for local testing.`,
      venueId,
      startAt,
      endAt,
    };
    const request = await call(
      `host: request slot "${title}"`,
      'POST',
      `/venues/${venueId}/slot-requests`,
      {
        ...host,
        body: {
          slotId: slot.json.id,
          message: `Dev sample request for ${title}`,
          eventDraft: {
            event: eventFields,
            tiers: tiers.map((command) => ({ localId: randomUUID(), command })),
            promotions: [],
            promoters: [],
          },
        },
      },
    );
    if (!accept) return { eventId: null, tierIds: [], slotRequestId: request.json.id as string };
    const accepted = await call(
      `venue: accept slot request "${title}"`,
      'POST',
      `/venues/slot-requests/${request.json.id}/accept`,
      {
        ...venueOwner,
        body: {},
      },
    );
    let eventId: string | undefined =
      accepted.json?.eventId ?? accepted.json?.slotRequest?.eventId ?? undefined;
    if (!eventId) {
      const event = await call(
        `host: event "${title}"`,
        'POST',
        `/organizations/${hostOrgId}/events`,
        {
          ...host,
          body: { ...eventFields, slotRequestId: request.json.id },
        },
      );
      eventId = event.json.id as string;
    }
    const list = await call(
      `host: tiers of "${title}"`,
      'GET',
      `/events/${eventId}/ticket-tiers`,
      host,
    );
    const tierIds: string[] = ((list.json?.items ?? list.json ?? []) as { id: string }[]).map(
      (t) => t.id,
    );
    if (tierIds.length === 0) {
      for (const tier of tiers) {
        const created = await call(
          `host: tier ${(tier as { name: string }).name}`,
          'POST',
          `/events/${eventId}/ticket-tiers`,
          {
            ...host,
            body: tier,
          },
        );
        tierIds.push(created.json.id as string);
      }
    }
    // Accepting a request that carries a draft already publishes the event.
    await call('host: review', 'POST', `/events/${eventId}/review`, { ...host, ok: [200, 409] });
    await call('host: publish', 'POST', `/events/${eventId}/publish`, { ...host, ok: [200, 409] });
    return { eventId: eventId, tierIds, slotRequestId: request.json.id as string };
  }

  const paid = await hostEvent('Dev Saturday Night', 7, [
    { name: 'General', priceInPaise: 150_000, quantity: 100 },
    { name: 'VIP', priceInPaise: 500_000, quantity: 20 },
  ]);
  const free = await hostEvent('Dev Free RSVP Evening', 3, [
    { name: 'Free RSVP', accessType: 'RSVP', quantity: 50 },
  ]);
  // A request the venue has not answered yet, for the venue's review queue.
  const pending = await hostEvent(
    'Dev Pending Request Night',
    14,
    [{ name: 'General', priceInPaise: 99_900, quantity: 80 }],
    false,
  );

  // An open slot nobody has requested yet, for the venue calendar and host browsing.
  await call('venue: open slot', 'POST', `/venues/${venueId}/calendar/availability`, {
    ...venueOwner,
    body: {
      label: 'Open Friday',
      startTime: at(10, 14),
      endTime: at(10, 20),
      timezone: 'Asia/Kolkata',
    },
  });

  // ── 5. Guest activity ───────────────────────────────────────────────────────
  console.info('5. Guest RSVP');
  const guest = sessions.get('guest')!;
  await call('guest: RSVP free event', 'POST', '/rsvp', {
    token: guest.token,
    body: { eventId: free.eventId, tierId: free.tierIds[0] },
    ok: [200, 201, 409],
  });

  // ── 6. Scanner access ───────────────────────────────────────────────────────
  console.info('6. Scanner door code');
  const door = await call('host: door code', 'POST', `/events/${free.eventId}/door-codes`, {
    ...host,
    body: { type: 'full', gate: null, expiresAt: null },
  });

  // ── 7. Promoter (optional) ──────────────────────────────────────────────────
  console.info('7. Promoter partner onboarding');
  let promoterOrgId: string | null = null;
  try {
    promoterOrgId = await onboard('promoter', 'promoter');
  } catch (error) {
    console.warn(`  skip ${error instanceof Error ? error.message : String(error)}`);
  }

  // ── Summary ────────────────────────────────────────────────────────────────
  console.info('\n=== Dev panel logins (password for all: ' + PASSWORD + ') ===');
  for (const user of USERS) {
    console.info(
      `  ${user.key.padEnd(9)} ${user.email.padEnd(28)} userId=${sessions.get(user.key)!.userId}`,
    );
  }
  console.info('\n=== Sample data ===');
  console.info(`  host org        ${hostOrgId}`);
  console.info(`  venue org       ${venueOrgId}`);
  console.info(`  promoter org    ${promoterOrgId ?? '(skipped)'}`);
  console.info(`  venue           ${venueId}`);
  console.info(`  paid event      ${paid.eventId}  tiers ${paid.tierIds.join(', ')}`);
  console.info(`  free RSVP event ${free.eventId}  tier ${free.tierIds[0]}`);
  console.info(`  pending slot    ${pending.slotRequestId}  (awaiting venue accept/reject)`);
  console.info(`  scanner code    ${door.json.code}  (event ${free.eventId})`);
}

main()
  .then(async () => {
    await app?.close();
    process.exit(0);
  })
  .catch(async (error: unknown) => {
    console.error(`\nSeed stopped: ${error instanceof Error ? error.message : String(error)}`);
    await app?.close().catch(() => undefined);
    process.exit(1);
  });
