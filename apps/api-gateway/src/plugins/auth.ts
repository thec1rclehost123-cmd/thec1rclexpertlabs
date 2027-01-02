/**
 * ─── B10 — Better Auth integration ─────────────────────────────────────────
 * D-001 (docs/architecture/decisions.md): Better Auth, httpOnly cookie session + in-memory
 * bearer access token on the client. `betterAuth-firestore` backs it with the
 * same Firestore project the domain repositories use (B12): one accounts table
 * per panel (`USER_TABLES`), with login methods and sessions shared in
 * `v2_auth_*` collections where each row names its panel.
 *
 * `STORAGE_DRIVER=memory` (pnpm test / CI default) does not build a real auth
 * instance — see `docs/roadmap/phase-00-foundation.md` for why: the frozen
 * memory-driver tests exercise routes directly without a login flow, and
 * `lib/v2-services.ts`'s `buildActorContext` keeps its pre-B10 fabricated
 * actor for exactly that driver. `STORAGE_DRIVER=firestore` is where auth is
 * actually enforced.
 */
import { buildV2ErrorResponse } from '@c1rcle/contracts';
import { noopLogger } from '@c1rcle/core';
import {
  AUTH_ACCOUNTS_TABLE,
  AUTH_SESSIONS_TABLE,
  AUTH_VERIFICATION_TOKENS_TABLE,
  FirestoreStaffRotationStore,
  FirestoreUserBanRepository,
  USER_TABLES,
} from '@c1rcle/core/infrastructure/firestore';
import { betterAuth } from 'better-auth';
import { APIError } from 'better-auth/api';
import { bearer, emailOTP, phoneNumber } from 'better-auth/plugins';
import { firestoreAdapter } from 'better-auth-firestore';
import fp from 'fastify-plugin';

import type {
  Capability,
  EmailSender,
  OrganizationRepository,
  OrganizationRole,
  StaffRotationStore,
  UserBanRepository,
  UserPanel,
} from '@c1rcle/core/domain';
import type { Firestore } from '@c1rcle/core/infrastructure';

import { getAppleAuthConfig } from '../config/apple-auth.js';
import { getGoogleAuthConfig } from '../config/google-auth.js';
import {
  allowedBrowserOrigins,
  getBetterAuthTrustedOrigins,
  type GatewayConfig,
} from '../config/index.js';
import { LoggingSmsSender, type SmsSender } from '../lib/auth/sms-sender.js';
import { fixedGuestSignInCode, guestEmailSender } from '../lib/notifications/local-email-sender.js';
import { ACCOUNT_BLOCKED_MESSAGE, ACCOUNT_UNAVAILABLE_MESSAGE } from '../lib/user-messages.js';

import type { PanelAuth } from '../lib/auth/panel-auth.js';
import type { BetterAuthOptions, DBAdapter, Where } from 'better-auth';
import type { FastifyInstance } from 'fastify';

export type BetterAuthInstance = ReturnType<typeof buildBetterAuth>;

const E164 = /^\+[1-9]\d{7,14}$/;

/** Apple delivers its sign-in result with a cross-site form POST from this origin. */
const APPLE_ID_ORIGIN = 'https://appleid.apple.com';

/** Social sign-in (Google, Apple) refuses an email the provider has not verified. */
function verifiedSocialProfile(profile: { email_verified?: unknown }): Record<string, never> {
  const verified = profile.email_verified === true || profile.email_verified === 'true';
  if (!verified)
    throw new APIError('FORBIDDEN', {
      message: 'Please verify your email with Google or Apple first, then try again.',
    });
  return {};
}

/** Tables shared by all panels, where one panel must never see another's rows. */
const PANEL_SCOPED_MODELS = new Set(['session', 'account']);

/**
 * Limits an adapter to one panel's sessions and login methods. Rows get their
 * `panel` from the field's default value; this adds the matching filter to
 * every read, update and delete. Rows joined to a user are loaded inside the
 * adapter, past that filter, so they are filtered on the way out: without this
 * a person with two panels could sign in to one with the other's password.
 *
 * Verification tokens also store their panel but are not filtered: Better Auth
 * clears expired ones with a date range, and combining that with a panel filter
 * would need a Firestore composite index. They are looked up by a random value.
 */
function scopeToPanel(adapter: DBAdapter, panel: UserPanel): DBAdapter {
  const scoped = <T extends { model: string; where?: Where[] | undefined }>(query: T): T =>
    PANEL_SCOPED_MODELS.has(query.model)
      ? { ...query, where: [...(query.where ?? []), { field: 'panel', value: panel }] }
      : query;
  const ownJoinedRows = <T>(found: T): T => {
    if (found === null || typeof found !== 'object') return found;
    const own = Object.entries(found).map(([key, value]: [string, unknown]) => [
      key,
      PANEL_SCOPED_MODELS.has(key) && Array.isArray(value)
        ? value.filter((row: { panel?: unknown }) => row.panel === panel)
        : value,
    ]);
    return Object.fromEntries(own) as T;
  };
  return {
    ...adapter,
    findOne: async <T>(query: Parameters<DBAdapter['findOne']>[0]) =>
      ownJoinedRows(await adapter.findOne<T>(scoped(query))),
    findMany: async <T>(query: Parameters<DBAdapter['findMany']>[0]) =>
      (await adapter.findMany<T>(scoped(query))).map(ownJoinedRows),
    count: (query) => adapter.count(scoped(query)),
    update: (query) => adapter.update(scoped(query)),
    updateMany: (query) => adapter.updateMany(scoped(query)),
    delete: (query) => adapter.delete(scoped(query)),
    deleteMany: (query) => adapter.deleteMany(scoped(query)),
    consumeOne: (query) => adapter.consumeOne(scoped(query)),
    incrementOne: (query) => adapter.incrementOne(scoped(query)),
    transaction: (run) =>
      adapter.transaction((transaction) => run(scopeToPanel(transaction as DBAdapter, panel))),
  };
}

/** The slice of Better Auth's endpoint context the email-OTP callback reads. */
interface EmailOtpCallbackContext {
  context: {
    internalAdapter: {
      findUserByEmail(email: string): Promise<{ user: object } | null>;
    };
  };
}

/**
 * `emailOTP.sendVerificationOTP`. Email-code sign-in is GUEST ONLY and only
 * looks in the guest table: an address without a guest account (or one we
 * cannot look up) is silently skipped, so `/auth/email-otp/send` answers
 * identically. Every other OTP type is delivered as usual.
 */
export function guestOnlyEmailOtpSender(
  emailSender: EmailSender,
  signInSender: EmailSender = emailSender,
) {
  return async (
    { email, otp, type }: { email: string; otp: string; type: string },
    ctx?: EmailOtpCallbackContext,
  ): Promise<void> => {
    if (type === 'sign-in') {
      const found = await ctx?.context.internalAdapter.findUserByEmail(email);
      if (!found) return; // silent — no existence oracle
    }
    await (type === 'sign-in' ? signInSender : emailSender).sendOtpEmail(email, otp);
  };
}

/**
 * Builds one panel's Better Auth instance. Only called when
 * `STORAGE_DRIVER=firestore`, by `lib/auth/panel-auth.ts`.
 *
 * ─── Confirmed cookie / session defaults (better-auth 1.x, verified 2026-08-27) ──
 * This config is deliberately minimal and leans on Better Auth's defaults; the
 * frontend↔gateway auth design (spec §13.4 / D-024) depends on them, so they are
 * recorded here rather than re-specified:
 *   - session cookie: `httpOnly: true`, `sameSite: 'lax'`, `path: '/'`, no `Domain`
 *     (host-only). The Next.js BFF re-scopes it to the frontend origin.
 *   - `secure`: driven by `advanced.useSecureCookies` below — `true` only when
 *     `NODE_ENV === 'production'` (prod-gated, so `http://localhost` dev still works).
 *   - session lifetime: `expiresIn` 7 days, `updateAge` 1 day — a read inside the
 *     updateAge window extends expiry in place; the token string is NOT rotated
 *     (see `routes/v2/auth/index.ts` `/refresh`, and phase-00 Session Log).
 *   - `trustedOrigins`: the union of the explicit environment-driven origins
 *     (`BETTER_AUTH_TRUSTED_ORIGINS` or `ALLOWED_ORIGINS`) and the CORS
 *     allow-list (`allowedBrowserOrigins` — `CORS_ALLOWED_ORIGINS`, or the 3
 *     frontend dev origins when unset outside production), so a browser origin
 *     allowed by CORS is never rejected by Better Auth (or vice versa).
 * No behaviour change is intended here; adjust the explicit options below only if
 * a test proves a default diverges from the above.
 */
export function buildBetterAuth(
  gw: GatewayConfig,
  db: Firestore,
  emailSender: EmailSender,
  smsSender: SmsSender = new LoggingSmsSender(noopLogger, gw.NODE_ENV),
  panel: UserPanel = 'guest',
) {
  const userBans = new FirestoreUserBanRepository(db);
  const staffRotation = new FirestoreStaffRotationStore(db);
  const database = firestoreAdapter({
    firestore: db,
    collections: {
      users: USER_TABLES[panel],
      sessions: AUTH_SESSIONS_TABLE,
      accounts: AUTH_ACCOUNTS_TABLE,
      verificationTokens: AUTH_VERIFICATION_TOKENS_TABLE,
    },
  });
  const panelField = {
    panel: { type: 'string', required: false, input: false, defaultValue: panel },
  } as const;
  // Social sign-in is a guest-panel method.
  const google = panel === 'guest' ? getGoogleAuthConfig() : null;
  if (google && !getBetterAuthTrustedOrigins(gw).includes(new URL(google.redirectURI).origin))
    throw new Error('Google callback origin must be a configured trusted frontend origin.');
  const apple = panel === 'guest' ? getAppleAuthConfig() : null;
  if (apple && !getBetterAuthTrustedOrigins(gw).includes(new URL(apple.redirectURI).origin))
    throw new Error('Apple callback origin must be a configured trusted frontend origin.');
  return betterAuth({
    socialProviders: {
      ...(google
        ? { google: { ...google, mapProfileToUser: (profile) => verifiedSocialProfile(profile) } }
        : {}),
      ...(apple
        ? { apple: { ...apple, mapProfileToUser: (profile) => verifiedSocialProfile(profile) } }
        : {}),
    },
    session: { additionalFields: panelField },
    verification: { additionalFields: panelField },
    account: {
      additionalFields: panelField,
      accountLinking: {
        enabled: true,
        allowDifferentEmails: false,
        requireLocalEmailVerified: true,
      },
    },
    databaseHooks: {
      session: {
        create: {
          before: async (session) => {
            const ban = await userBans.getByUserId(session.userId).catch(() => {
              throw new APIError('SERVICE_UNAVAILABLE', { message: ACCOUNT_UNAVAILABLE_MESSAGE });
            });
            if (ban?.isBanned)
              throw new APIError('FORBIDDEN', { message: ACCOUNT_BLOCKED_MESSAGE });
            // A temporary password is only good for two days. Refusing to
            // create the session means no login or refresh can use a lapsed
            // credential; the manager resends the invite to issue a new one.
            const lapsed = await staffRotation.isExpired(session.userId, new Date()).catch(() => {
              throw new APIError('SERVICE_UNAVAILABLE', { message: ACCOUNT_UNAVAILABLE_MESSAGE });
            });
            if (lapsed) {
              throw new APIError('FORBIDDEN', { message: TEMPORARY_PASSWORD_EXPIRED_MESSAGE });
            }
          },
        },
      },
    },
    secret: gw.BETTER_AUTH_SECRET,
    baseURL: gw.BETTER_AUTH_URL,
    basePath: '/api/v2/auth',
    database: (options: BetterAuthOptions) => scopeToPanel(database(options), panel),
    emailAndPassword: {
      enabled: true,
      // Resetting a compromised password must also invalidate existing cookies/bearers.
      revokeSessionsOnPasswordReset: true,
      // Wires the forgot-password flow. Without this callback Better Auth throws
      // RESET_PASSWORD_DISABLED on `requestPasswordReset` (verified against
      // better-auth 1.6.26: `dist/api/routes/password.mjs`). The callback
      // receives `{user, url, token}`; the url embeds the single-use token and
      // expires in 1h. In prod (RESEND_API_KEY set) the link emails the user;
      // otherwise the LoggingEmailSender prints it to the log for dev/ops.
      sendResetPassword: ({ user, url }) => emailSender.sendPasswordResetEmail(user.email, url),
    },
    advanced: {
      useSecureCookies: gw.NODE_ENV === 'production',
    },
    trustedOrigins: [
      ...new Set([
        ...getBetterAuthTrustedOrigins(gw),
        ...allowedBrowserOrigins(gw),
        ...(apple ? [APPLE_ID_ORIGIN] : []),
      ]),
    ],
    plugins: [
      bearer(),
      // Guest phone: verified once on the signed-in account (signup / first
      // Google sign-in) via `/auth/phone/otp/*`. Never a sign-in method, so the
      // SMS cost is one message per account. Adds `phoneNumber` +
      // `phoneNumberVerified` to the user record.
      phoneNumber({
        otpLength: 6,
        expiresIn: 5 * 60,
        allowedAttempts: 5,
        phoneNumberValidator: (value) => E164.test(value),
        sendOTP: ({ phoneNumber: to, code }) => smsSender.sendOtpSms(to, code),
      }),
      // Passwordless login for existing GUEST accounts via `/auth/email-otp/*`,
      // which only ever uses the guest panel's instance.
      // `disableSignUp`: an unknown address never gets an account (and the
      // send endpoint answers identically, so there is no existence oracle).
      // A successful sign-in also marks the email verified.
      emailOTP({
        otpLength: 6,
        expiresIn: 10 * 60,
        allowedAttempts: 5,
        disableSignUp: true,
        storeOTP: 'hashed',
        // Undefined falls back to Better Auth's random code.
        generateOTP: ({ type }) => (type === 'sign-in' ? fixedGuestSignInCode(gw) : undefined),
        sendVerificationOTP: guestOnlyEmailOtpSender(
          emailSender,
          guestEmailSender(gw, emailSender, noopLogger),
        ),
      }),
    ],
  });
}

export interface AuthContextPluginOptions {
  auth: PanelAuth | null;
  organizations: OrganizationRepository;
  rotationStore: StaffRotationStore;
  userBans: UserBanRepository;
}

/**
 * Auth paths that stay usable while an account owes its first-login password
 * rotation. Everything else 403s with `password_change_required` until the
 * rotation completes — a temporary credential must not unlock the app.
 */
const PASSWORD_ROTATION_ALLOWLIST = [
  '/api/v2/auth/login',
  '/api/v2/auth/signup',
  '/api/v2/auth/partner/signup',
  '/api/v2/auth/refresh',
  '/api/v2/auth/session',
  '/api/v2/auth/logout',
  '/api/v2/auth/change-password',
  '/api/v2/auth/otp/send',
  '/api/v2/auth/otp/verify',
  '/api/v2/auth/email-otp/send',
  '/api/v2/auth/email-otp/sign-in',
  '/api/v2/auth/guest/signup',
];

export const TEMPORARY_PASSWORD_EXPIRED_MESSAGE =
  'Your temporary password has expired. Ask your manager to resend the invitation.';

function isPasswordRotationExempt(url: string): boolean {
  const path = url.split('?')[0] ?? url;
  return PASSWORD_ROTATION_ALLOWLIST.some(
    (allowed) => path === allowed || path.startsWith(`${allowed}/`),
  );
}

/** Fastify request headers (string | string[] | undefined) → standard `Headers`, for `auth.api.*`. */
export function toWebHeaders(headers: Record<string, string | string[] | undefined>): Headers {
  const result = new Headers();
  for (const [key, value] of Object.entries(headers)) {
    if (typeof value === 'string') result.set(key, value);
    else if (Array.isArray(value)) result.set(key, value.join(', '));
  }
  return result;
}

/**
 * Global request hook: resolves the Better Auth session (if any) into
 * `request.user`, then resolves real organization membership (if an
 * `X-Organization-Id` header is present) into `request.authContext`.
 * `lib/v2-services.ts`'s `buildActorContext` reads both, synchronously,
 * after this hook has already run. No-ops entirely when `auth` is null
 * (memory driver).
 */
export default fp(async (fastify: FastifyInstance, options: AuthContextPluginOptions) => {
  const { auth, organizations, rotationStore, userBans } = options;
  if (!auth) return;

  fastify.addHook('onRequest', async (request, reply) => {
    const sessionResult = await auth.getSession(request);
    if (!sessionResult?.user.id) return;
    const { panel, user } = sessionResult;
    const route = request.routeOptions.url;
    const isLogout = request.method === 'POST' && route === '/api/v2/auth/logout';
    if (!isLogout) {
      let banned: boolean;
      try {
        banned = (await userBans.getByUserId(user.id))?.isBanned === true;
      } catch {
        return reply.status(503).send(
          buildV2ErrorResponse({
            status: 503,
            message: ACCOUNT_UNAVAILABLE_MESSAGE,
            requestId: request.id,
          }),
        );
      }
      if (banned)
        return reply.status(403).send(
          buildV2ErrorResponse({
            status: 403,
            code: 'forbidden',
            message: ACCOUNT_BLOCKED_MESSAGE,
            requestId: request.id,
          }),
        );
    }
    // Admin authority is keyed by user id, and someone moved from the old
    // single table has the same id in every panel they use. Only a session
    // signed in to the Admin panel may reach admin routes.
    if (route?.startsWith('/api/v2/admin/') && panel !== 'admin')
      return reply.status(401).send(
        buildV2ErrorResponse({
          status: 401,
          code: 'unauthorized',
          message: 'Only C1RCLE admins can do this.',
          requestId: request.id,
        }),
      );
    // An unavailable security flag must not make a temporary credential unrestricted.
    let mustChangePassword = false;
    if (!isLogout) {
      try {
        mustChangePassword = await rotationStore.isRequired(user.id);
      } catch {
        return reply.status(503).send(
          buildV2ErrorResponse({
            status: 503,
            message: ACCOUNT_UNAVAILABLE_MESSAGE,
            requestId: request.id,
          }),
        );
      }
    }
    // A session that was opened before the temporary password lapsed must not
    // keep working past it. Logging out stays allowed.
    if (mustChangePassword) {
      let lapsed: boolean;
      try {
        lapsed = await rotationStore.isExpired(user.id, new Date());
      } catch {
        return reply.status(503).send(
          buildV2ErrorResponse({
            status: 503,
            message: ACCOUNT_UNAVAILABLE_MESSAGE,
            requestId: request.id,
          }),
        );
      }
      if (lapsed)
        return reply.status(403).send(
          buildV2ErrorResponse({
            status: 403,
            code: 'forbidden',
            message: TEMPORARY_PASSWORD_EXPIRED_MESSAGE,
            requestId: request.id,
            details: { temporaryPasswordExpired: true },
          }),
        );
    }
    request.user = { uid: user.id };
    // Also populated for plugins/rbac.ts + plugins/rate-limit.ts + plugins/cache.ts
    // (ported from Sagar's parallel B10 work), which read `request.authUser`/
    // `request.actor` rather than `request.user`/`request.authContext`.
    request.authUser = { id: user.id, platformRole: panel, mustChangePassword };

    // Session-only actor: authenticated, not yet scoped to any organization.
    // Routes that need an org still fail closed — the ABAC path check in
    // plugins/rbac.ts and the services' own `requireOrgAccess` both reject the
    // empty `organizationId`. The membership block below upgrades this to a
    // full actor when an `X-Organization-Id` resolves. Without it, every
    // "signed in but not yet in an org" route (GET/POST /organizations,
    // onboarding, accept-invitation) 401s on the firestore driver, because
    // `buildActorContext` treats a missing actor as "no session".
    request.actor = {
      userId: user.id,
      organizationId: '',
      role: 'member',
      capabilities: [],
      platformRole: panel,
    };

    // Sign-out and independently authorized platform-admin recovery do not
    // require access to the selected organization. Account bans still apply.
    // Guest accounts never belong to an organization.
    if (isLogout || panel === 'guest' || route?.startsWith('/api/v2/admin/')) return;
    const organizationId = request.headers['x-organization-id'];
    // Matches `opaqueIdSchema` (packages/contracts). This hook is a global
    // `onRequest` — it runs before any route's `validateV2` preHandler, so an
    // unvalidated header reaches the repository layer first. A malformed id
    // (e.g. containing `/`) is a valid Firestore *path separator*, so
    // `getMember` → `.doc(organizationId)` throws instead of returning null —
    // an unhandled 500 for what should be a 422. Reject the shape here too,
    // before it ever reaches storage; the route's own schema still produces
    // the real 422 the client sees.
    if (
      typeof organizationId !== 'string' ||
      organizationId.length === 0 ||
      !/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(organizationId)
    ) {
      return;
    }

    let organization;
    try {
      organization = await organizations.getById(organizationId);
    } catch {
      return reply.status(503).send(
        buildV2ErrorResponse({
          status: 503,
          message:
            "We couldn't open your organization right now. Please try again in a few minutes.",
          requestId: request.id,
        }),
      );
    }
    const member = organization?.members.find((member) => member.userId === user.id);
    if (!member) return;
    if (organization?.status !== 'active') {
      return reply.status(403).send(
        buildV2ErrorResponse({
          status: 403,
          code: 'forbidden',
          message: "This organization isn't active right now. Please contact support for help.",
          requestId: request.id,
        }),
      );
    }
    request.authContext = {
      activeMembership: {
        organizationId,
        role: member.role,
        capabilities: member.capabilities,
      },
    };
    request.actor = {
      userId: user.id,
      organizationId,
      role: member.role,
      capabilities: member.capabilities,
      platformRole: panel,
    };
  });

  // First-login rotation enforcement: an account on a temporary credential
  // may only rotate it, refresh its session, or sign out — every other
  // authenticated route 403s until then. Runs as `preHandler` (not
  // `onRequest`) so exempt auth paths are matched against the routed URL.
  // The `details.passwordChangeRequired` marker lets clients tell this 403
  // apart from a permission denial without parsing the message.
  fastify.addHook('preHandler', async (request, reply) => {
    if (!request.authUser?.mustChangePassword) return;
    if (isPasswordRotationExempt(request.url)) return;
    return reply.status(403).send(
      buildV2ErrorResponse({
        status: 403,
        code: 'forbidden',
        message: 'Please change your temporary password to continue.',
        requestId: request.id,
        details: { passwordChangeRequired: true },
      }),
    );
  });
});

declare module 'fastify' {
  interface FastifyRequest {
    user?: { uid: string } | null;
    authContext?: {
      activeMembership?: {
        organizationId: string;
        role: OrganizationRole;
        capabilities: Capability[];
      };
    } | null;
    /** Populated alongside `user`/`authContext` — see the onRequest hook above. */
    authUser?: { id: string; platformRole: UserPanel; mustChangePassword?: boolean };
    actor?: {
      userId: string;
      organizationId: string;
      role: OrganizationRole;
      capabilities: readonly Capability[];
      platformRole: string;
    };
  }
}
