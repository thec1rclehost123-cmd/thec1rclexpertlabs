import { randomInt } from 'node:crypto';

import { buildV2ErrorResponse } from '@c1rcle/contracts';
import {
  signupRequestSchema,
  loginRequestSchema,
  changePasswordSchema,
  authBridgeResponseSchema,
  invitationDtoSchema,
  paginatedSchema,
  sessionSchema,
  noContentSchema,
  forgotPasswordRequestSchema,
  resetPasswordRequestSchema,
  passwordResetAckSchema,
  otpAckResponseSchema,
  phoneOtpSendRequestSchema,
  phoneOtpVerifyRequestSchema,
  emailOtpSendRequestSchema,
  emailOtpSignInRequestSchema,
  guestSignupOtpSendRequestSchema,
  guestSignupRequestSchema,
} from '@c1rcle/contracts/client';
import { ServiceUnavailableError } from '@c1rcle/core/domain';

import type { GuestProfileService, OrganizationService } from '@c1rcle/core/application';
import type { EmailSender, StaffRotationStore } from '@c1rcle/core/domain';

import { getBetterAuthTrustedOrigins, getGatewayConfig } from '../../../config/index.js';
import { extendGuestSessionCookie } from '../../../lib/auth/guest-session-cookie.js';
import {
  GUEST_SIGNUP_PHONE_CODE_TTL_SECONDS,
  GuestSignupCodes,
} from '../../../lib/auth/guest-signup-codes.js';
import { validateV2Response } from '../../../lib/v2-response-validation.js';
import {
  TEMPORARY_PASSWORD_EXPIRED_MESSAGE,
  toWebHeaders,
  type BetterAuthInstance,
} from '../../../plugins/auth.js';
import { invitationToDto } from '../partner/organizations.js';

import { registerNativeCallbacks } from './native-callbacks.js';

import type { SmsSender } from '../../../lib/auth/sms-sender.js';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { z } from 'zod';

/**
 * ─── B10 auth bridge routes ─────────────────────────────────────────────────
 * Thin routes over Better Auth's server API (`auth.api.*`, called directly —
 * not proxied through `auth.handler`) so the JSON shape stays exactly the
 * frontend contract (`{user, accessToken, expiresAt}` / `Session{user,
 * expiresAt}`), never Better Auth's native response shape. The httpOnly
 * session cookie Better Auth sets is forwarded through untouched; the access
 * token is the Bearer plugin's session token (`set-auth-token` header) — no
 * separate JWT minted (resolves decisions.md open question #3).
 *
 * Not registered when `auth` is null (`STORAGE_DRIVER=memory`) — see
 * `docs/roadmap/phase-00-foundation.md`.
 */
/**
 * One email is one account across every panel, so a guest's email is already
 * taken here. Guests who joined with a code, Google or Apple have no password;
 * the reset email is how they prove the address is theirs and set one. The text
 * is the same with or without a password, so it doesn't reveal which it is.
 */
const PARTNER_EMAIL_TAKEN_MESSAGE =
  'This email is already registered. Log in with the same password, or use Forgot password to set one.';

export default async function authRoutes(
  fastify: FastifyInstance,
  options: {
    auth: BetterAuthInstance | null;
    rotationStore: StaffRotationStore;
    organizations: OrganizationService;
    /**
     * The guest profile is where checkout, onboarding and `/profile/me` read
     * the verified phone (`phoneVerifiedAt`). A phone verified through
     * `/phone/otp/verify` lands on the Better Auth user, so it is mirrored
     * here. Optional only so route-level test harnesses need not supply it.
     */
    guestProfile?: Pick<GuestProfileService, 'recordVerifiedPhone'>;
    /**
     * Delivery for guest-panel registration codes (`/guest/signup/*`).
     * Without it those routes answer 503; every other route is unaffected.
     */
    guestSignup?: {
      emailSender: Pick<EmailSender, 'sendOtpEmail'>;
      smsSender: Pick<SmsSender, 'sendOtpSms'>;
    };
  },
) {
  const { auth, rotationStore, organizations, guestProfile, guestSignup } = options;

  /** Mirror the account's verified phone onto the guest profile. */
  async function syncVerifiedPhone(
    request: FastifyRequest,
    user: { id: string; phoneNumber?: string | null; phoneNumberVerified?: boolean | null },
  ): Promise<boolean> {
    if (!guestProfile || user.phoneNumberVerified !== true || !user.phoneNumber) return true;
    try {
      await guestProfile.recordVerifiedPhone(user.id, user.phoneNumber);
      return true;
    } catch (error) {
      request.log.error({ err: error }, 'phone_profile_sync_failed');
      return false;
    }
  }
  if (auth) await registerNativeCallbacks(fastify, auth);

  const invitationListSchema = paginatedSchema(invitationDtoSchema);

  /** Do not report a temporary credential as unrestricted on a store outage. */
  const readRotationFlag = (userId: string): Promise<boolean> =>
    rotationStore.isRequired(userId).catch(() => {
      throw new ServiceUnavailableError('Account access unavailable');
    });

  function registerSignup(
    path: '/signup' | '/partner/signup',
    role: 'guest' | 'partner',
    duplicateEmailMessage?: string,
  ) {
    fastify.post(
      path,
      {
        config: {
          rateLimit: {
            max: 10,
            timeWindow: '1 minute',
          },
        },
        preHandler: [
          fastify.validateV2({ body: signupRequestSchema }),
          fastify.rateLimit('SENSITIVE_COMMAND'),
        ],
      },
      // codeql[js/missing-rate-limiting] rate limiting IS applied via the
      // preHandler list (fastify.rateLimit('SENSITIVE_COMMAND')). CodeQL cannot
      // see through the plugin-decorated preHandler.
      async (request, reply) => {
        if (!auth) return sendAuthUnavailable(reply, request);
        const body = request.body as z.infer<typeof signupRequestSchema>;
        const result = await runAuthFlow(
          auth,
          request,
          reply,
          () =>
            auth.api.signUpEmail({
              // `role` is a required additional field (better-auth's generated
              // type confirmed this at typecheck time) — always server-set,
              // never client-supplied (`signupRequestSchema` has no `role` field).
              body: {
                email: body.email,
                password: body.password,
                name: body.displayName,
                role,
              },
              headers: toWebHeaders(request.headers),
              asResponse: true,
            }),
          { readRotationFlag, duplicateEmailMessage },
        );
        if (result === undefined) return reply;
        const validated = validateV2Response(reply, request, authBridgeResponseSchema, result);
        if (validated === undefined) return reply;
        return reply.status(201).send(validated);
      },
    );
  }

  // General/public signup is always least-privileged. Partner registration
  // has its own server-controlled classification; neither body accepts roles.
  registerSignup('/signup', 'guest');
  registerSignup('/partner/signup', 'partner', PARTNER_EMAIL_TAKEN_MESSAGE);

  fastify.post(
    '/login',
    {
      config: {
        rateLimit: {
          max: 10,
          timeWindow: '1 minute',
        },
      },
      preHandler: [
        fastify.validateV2({ body: loginRequestSchema }),
        fastify.rateLimit('SENSITIVE_COMMAND'),
      ],
    },
    // codeql[js/missing-rate-limiting] rate limiting IS applied via the
    // preHandler list (fastify.rateLimit('SENSITIVE_COMMAND')). CodeQL cannot
    // see through the plugin-decorated preHandler.
    async (request, reply) => {
      if (!auth) return sendAuthUnavailable(reply, request);
      const body = request.body as z.infer<typeof loginRequestSchema>;
      const result = await runAuthFlow(
        auth,
        request,
        reply,
        () =>
          auth.api.signInEmail({
            body: { email: body.email, password: body.password },
            headers: toWebHeaders(request.headers),
            asResponse: true,
          }),
        // Every client-side login failure returns one constant body — an
        // unknown email and a wrong password are byte-identical, so there is
        // no account-existence oracle (spec §11.7 / D-024).
        { genericClientErrorMessage: 'Authentication failed', readRotationFlag },
      );
      if (result === undefined) return reply;
      const validated = validateV2Response(reply, request, authBridgeResponseSchema, result);
      if (validated === undefined) return reply;
      return reply.status(200).send(validated);
    },
  );

  // Password reset (scanner/partner self-service). Both routes call the Better
  // Auth server API directly (never `asResponse` — no cookies involved) and
  // map thrown `APIError`s through `sendAuthError`. `requestPasswordReset` is
  // Better Auth's own anti-oracle: unknown emails still resolve to
  // `{status: true, message}` (verified in better-auth 1.6.26
  // `dist/api/routes/password.mjs` — it even simulates token work), so these
  // routes never branch on account existence. The `sendResetPassword` email
  // callback is wired in `buildBetterAuth` (plugins/auth.ts).
  fastify.post(
    '/forgot-password',
    {
      config: {
        rateLimit: {
          max: 10,
          timeWindow: '1 minute',
        },
      },
      preHandler: [
        fastify.validateV2({ body: forgotPasswordRequestSchema }),
        fastify.rateLimit('SENSITIVE_COMMAND'),
      ],
    },
    // codeql[js/missing-rate-limiting] rate limiting IS applied via the
    // preHandler list (fastify.rateLimit('SENSITIVE_COMMAND') — same bucket as
    // login/OTP). CodeQL cannot see through the plugin-decorated preHandler.
    async (request, reply) => {
      if (!auth) return sendAuthUnavailable(reply, request);
      const body = request.body as z.infer<typeof forgotPasswordRequestSchema>;
      let validated: unknown;
      try {
        const trustedOrigins = getBetterAuthTrustedOrigins(getGatewayConfig());
        const origin = request.headers.origin ?? trustedOrigins[0];
        if (!origin || !trustedOrigins.includes(origin)) {
          return await reply.status(400).send(
            buildV2ErrorResponse({
              status: 400,
              code: 'validation',
              message: 'Invalid recovery origin.',
              requestId: request.id,
            }),
          );
        }
        const result = await auth.api.requestPasswordReset({
          body: { email: body.email, redirectTo: new URL('/reset-password', origin).href },
          headers: toWebHeaders(request.headers),
        });
        validated = validateV2Response(reply, request, passwordResetAckSchema, result);
      } catch (error) {
        return sendAuthError(reply, request, error);
      }
      if (validated === undefined) return reply;
      return reply.status(200).send(validated);
    },
  );

  fastify.post(
    '/reset-password',
    {
      config: {
        rateLimit: {
          max: 10,
          timeWindow: '1 minute',
        },
      },
      preHandler: [
        fastify.validateV2({ body: resetPasswordRequestSchema }),
        fastify.rateLimit('SENSITIVE_COMMAND'),
      ],
    },
    // codeql[js/missing-rate-limiting] rate limiting IS applied via the
    // preHandler list (fastify.rateLimit('SENSITIVE_COMMAND') — same bucket as
    // login/OTP). CodeQL cannot see through the plugin-decorated preHandler.
    async (request, reply) => {
      if (!auth) return sendAuthUnavailable(reply, request);
      const body = request.body as z.infer<typeof resetPasswordRequestSchema>;
      let validated: unknown;
      try {
        const result = await auth.api.resetPassword({
          body: { newPassword: body.newPassword, token: body.token },
          headers: toWebHeaders(request.headers),
        });
        validated = validateV2Response(reply, request, passwordResetAckSchema, result);
      } catch (error) {
        return sendAuthError(reply, request, error);
      }
      if (validated === undefined) return reply;
      return reply.status(200).send(validated);
    },
  );

  // Better Auth extends session expiry on read within its `updateAge` window
  // rather than rotating the token string (see phase-00 Session Log) — this
  // route re-validates the httpOnly cookie and returns the (possibly now
  // longer-lived) session, which is what "no session breakage on reload" needs.
  fastify.post(
    '/refresh',
    {
      config: {
        rateLimit: {
          max: 10,
          timeWindow: '1 minute',
        },
      },
      preHandler: fastify.rateLimit('SENSITIVE_COMMAND'),
    },
    async (request, reply) => {
      if (!auth) return sendAuthUnavailable(reply, request);
      const session = await auth.api
        .getSession({ headers: toWebHeaders(request.headers) })
        .catch(() => null);
      if (!session?.user) return sendUnauthorized(reply, request);
      const payload = {
        user: toUserDto(session.user, await readRotationFlag(session.user.id)),
        accessToken: session.session.token,
        expiresAt: toUnixMs(session.session.expiresAt),
      };
      const validated = validateV2Response(reply, request, authBridgeResponseSchema, payload);
      if (validated === undefined) return reply;
      return reply.status(200).send(validated);
    },
  );

  fastify.post('/logout', async (request, reply) => {
    if (!auth) return sendAuthUnavailable(reply, request);
    const response = await auth.api.signOut({
      headers: toWebHeaders(request.headers),
      asResponse: true,
    });
    forwardSetCookie(reply, response);
    return reply.status(204).send();
  });

  fastify.get(
    '/session',
    {
      config: {
        rateLimit: {
          max: 240,
          timeWindow: '1 minute',
        },
      },
      preHandler: fastify.rateLimit('AUTH_READ'),
    },
    async (request, reply) => {
      if (!auth) return sendAuthUnavailable(reply, request);
      const session = await auth.api
        .getSession({ headers: toWebHeaders(request.headers) })
        .catch(() => null);
      if (!session?.user) return sendUnauthorized(reply, request);
      const payload = {
        user: toUserDto(session.user, await readRotationFlag(session.user.id)),
        expiresAt: toUnixMs(session.session.expiresAt),
      };
      const validated = validateV2Response(reply, request, sessionSchema, payload);
      if (validated === undefined) return reply;
      return reply.send(validated);
    },
  );

  fastify.post(
    '/change-password',
    {
      config: {
        rateLimit: {
          max: 10,
          timeWindow: '1 minute',
        },
      },
      preHandler: [
        fastify.validateV2({ body: changePasswordSchema }),
        fastify.rateLimit('SENSITIVE_COMMAND'),
      ],
    },
    async (request, reply) => {
      if (!auth) return sendAuthUnavailable(reply, request);
      const session = await auth.api
        .getSession({ headers: toWebHeaders(request.headers) })
        .catch(() => null);
      if (!session?.user) return sendUnauthorized(reply, request);
      const body = request.body as z.infer<typeof changePasswordSchema>;
      try {
        await auth.api.changePassword({
          body: {
            currentPassword: body.currentPassword,
            newPassword: body.newPassword,
            revokeOtherSessions: true,
          },
          headers: toWebHeaders(request.headers),
        });
      } catch (error) {
        const known = error as { status?: number; message?: string };
        const status = typeof known?.status === 'number' && known.status >= 500 ? 500 : 400;
        reply.status(status).send(
          buildV2ErrorResponse({
            status,
            message:
              status === 500
                ? 'Authentication request failed'
                : (known?.message ?? 'Current password is incorrect'),
            requestId: request.id,
          }),
        );
        return reply;
      }
      // The rotation is complete even if the flag clear fails to persist —
      // fail open (the next flag read retries the clear path via re-change).
      // In practice the clear succeeds and the next session read is clean.
      await rotationStore.setRequired(session.user.id, false).catch(() => undefined);
      // `revokeOtherSessions` deliberately killed every session including this
      // one (a leaked temporary password must not leave live sessions behind),
      // so the old cookie is dead — sign straight back in with the new
      // password and hand over the fresh session instead of 401ing on success.
      const result = await runAuthFlow(
        auth,
        request,
        reply,
        () =>
          auth.api.signInEmail({
            body: { email: session.user.email, password: body.newPassword },
            headers: toWebHeaders(request.headers),
            asResponse: true,
          }),
        { readRotationFlag },
      );
      if (result === undefined) return reply;
      const validated = validateV2Response(reply, request, authBridgeResponseSchema, result);
      if (validated === undefined) return reply;
      return reply.status(200).send(validated);
    },
  );

  /* ─── Phone OTP: one-time verification of the signed-in GUEST account ────
   * Guest panel only — partner and admin sessions get 403 and no SMS.
   * Session-only on purpose: an anonymous caller can never make us send an
   * SMS, which keeps both abuse and SMS cost bounded to one verification per
   * account. The number is attached to the account only after the code
   * checks out (`updatePhoneNumber`), and Better Auth refuses a number that
   * is already on another account. */
  fastify.post(
    '/phone/otp/send',
    {
      preHandler: [
        fastify.validateV2({ body: phoneOtpSendRequestSchema }),
        fastify.rateLimit('OTP_SEND'),
      ],
    },
    // codeql[js/missing-rate-limiting] rate limiting IS applied via the
    // preHandler list (fastify.rateLimit('OTP_SEND')).
    async (request, reply) => {
      if (!auth) return sendAuthUnavailable(reply, request);
      const session = await auth.api
        .getSession({ headers: toWebHeaders(request.headers) })
        .catch(() => null);
      if (!session?.user) return sendUnauthorized(reply, request);
      if (!isGuest(session.user)) return sendGuestOnly(reply, request);
      if (isPhoneVerified(session.user)) return sendPhoneAlreadyVerified(reply, request);
      const body = request.body as z.infer<typeof phoneOtpSendRequestSchema>;
      try {
        await auth.api.sendPhoneNumberOTP({
          body: { phoneNumber: body.phoneNumber },
          headers: toWebHeaders(request.headers),
        });
      } catch (error) {
        return sendPhoneOtpError(reply, request, error);
      }
      const validated = validateV2Response(reply, request, otpAckResponseSchema, {
        message: 'Code sent.',
      });
      if (validated === undefined) return reply;
      return reply.status(200).send(validated);
    },
  );

  fastify.post(
    '/phone/otp/verify',
    {
      preHandler: [
        fastify.validateV2({ body: phoneOtpVerifyRequestSchema }),
        fastify.rateLimit('OTP_VERIFY'),
      ],
    },
    // codeql[js/missing-rate-limiting] rate limiting IS applied via the
    // preHandler list (fastify.rateLimit('OTP_VERIFY')).
    async (request, reply) => {
      if (!auth) return sendAuthUnavailable(reply, request);
      const headers = toWebHeaders(request.headers);
      const session = await auth.api.getSession({ headers }).catch(() => null);
      if (!session?.user) return sendUnauthorized(reply, request);
      if (!isGuest(session.user)) return sendGuestOnly(reply, request);
      if (isPhoneVerified(session.user)) {
        // Self-heal an account verified before the profile mirror existed (or
        // whose mirror write failed): the 409 still means "already done".
        await syncVerifiedPhone(request, session.user);
        return sendPhoneAlreadyVerified(reply, request);
      }
      const body = request.body as z.infer<typeof phoneOtpVerifyRequestSchema>;
      try {
        await auth.api.verifyPhoneNumber({
          body: {
            phoneNumber: body.phoneNumber,
            code: body.code,
            updatePhoneNumber: true,
            disableSession: true,
          },
          headers,
        });
      } catch (error) {
        return sendPhoneOtpError(reply, request, error);
      }
      const updated = await auth.api.getSession({ headers }).catch(() => null);
      if (!updated?.user) return sendUnauthorized(reply, request);
      if (!(await syncVerifiedPhone(request, updated.user))) {
        // The account is verified; a retry of this route takes the 409 branch,
        // which re-runs the mirror.
        reply.status(503).send(
          buildV2ErrorResponse({
            status: 503,
            code: 'server',
            message: 'Phone verified, but your profile could not be updated. Please try again.',
            requestId: request.id,
          }),
        );
        return reply;
      }
      const payload = {
        user: toUserDto(updated.user, await readRotationFlag(updated.user.id)),
        expiresAt: toUnixMs(updated.session.expiresAt),
      };
      const validated = validateV2Response(reply, request, sessionSchema, payload);
      if (validated === undefined) return reply;
      return reply.status(200).send(validated);
    },
  );

  /* ─── Email OTP sign-in: passwordless login for existing GUEST accounts ───
   * Partner and admin accounts can never sign in with an email code: the send
   * callback skips them and sign-in answers them like a wrong code.
   * Pre-session, like `/login`. `/email-otp/send` answers the same generic
   * ack whether or not the address has an account (Better Auth's
   * `disableSignUp` silently skips unknown addresses), and every client-side
   * sign-in failure collapses to one constant body — no existence oracle. */
  fastify.post(
    '/email-otp/send',
    {
      preHandler: [
        fastify.validateV2({ body: emailOtpSendRequestSchema }),
        fastify.rateLimit('OTP_SEND'),
      ],
    },
    // codeql[js/missing-rate-limiting] rate limiting IS applied via the
    // preHandler list (fastify.rateLimit('OTP_SEND')).
    async (request, reply) => {
      if (!auth) return sendAuthUnavailable(reply, request);
      const body = request.body as z.infer<typeof emailOtpSendRequestSchema>;
      try {
        await auth.api.sendVerificationOTP({
          body: { email: body.email, type: 'sign-in' },
          headers: toWebHeaders(request.headers),
        });
      } catch (error) {
        // A client-side rejection must look exactly like success (no oracle);
        // only a genuine server failure surfaces.
        if (apiErrorStatus(error) >= 500) {
          request.log.error({ err: error }, 'email_otp_send_failed');
          return sendAuthError(reply, request, { status: 500, message: 'Could not send code' });
        }
        request.log.warn({ err: error }, 'email_otp_send_rejected');
      }
      const validated = validateV2Response(reply, request, otpAckResponseSchema, {
        message: 'If valid, a code has been sent.',
      });
      if (validated === undefined) return reply;
      return reply.status(200).send(validated);
    },
  );

  fastify.post(
    '/email-otp/sign-in',
    {
      preHandler: [
        fastify.validateV2({ body: emailOtpSignInRequestSchema }),
        fastify.rateLimit('OTP_VERIFY'),
      ],
    },
    // codeql[js/missing-rate-limiting] rate limiting IS applied via the
    // preHandler list (fastify.rateLimit('OTP_VERIFY')).
    async (request, reply) => {
      if (!auth) return sendAuthUnavailable(reply, request);
      const body = request.body as z.infer<typeof emailOtpSignInRequestSchema>;
      // Defence in depth (the send callback already refuses non-guests): a
      // partner, admin or unknown address gets the same constant 400 as a
      // wrong code, and Better Auth is never asked to create a session.
      let role: unknown;
      try {
        const context = await auth.$context;
        const found = await context.internalAdapter.findUserByEmail(body.email);
        // Better Auth types `user` without our additional `role` field.
        role = (found?.user as { role?: unknown } | undefined)?.role;
      } catch (error) {
        request.log.error({ err: error }, 'email_otp_user_lookup_failed');
        return sendAuthError(reply, request, { status: 500, message: 'Could not sign in' });
      }
      if (role !== 'guest') {
        return sendAuthError(reply, request, { status: 400 }, 'Invalid or expired code.');
      }
      const result = await runAuthFlow(
        auth,
        request,
        reply,
        () =>
          auth.api.signInEmailOTP({
            body: { email: body.email, otp: body.code },
            headers: toWebHeaders(request.headers),
            asResponse: true,
          }),
        { genericClientErrorMessage: 'Invalid or expired code.', readRotationFlag },
      );
      if (result === undefined) return reply;
      const validated = validateV2Response(reply, request, authBridgeResponseSchema, result);
      if (validated === undefined) return reply;
      return reply.status(200).send(validated);
    },
  );

  /* ─── Guest registration: passwordless, email OTP or phone OTP ──────────
   * Guest panel only — partner registration (`/partner/signup`) and the
   * password routes are unchanged. The guest picks ONE channel to prove:
   *   1. `/guest/signup/otp/send` `{method:'email', email}` or
   *      `{method:'phone', phoneNumber}` → 6-digit code by email / SMS;
   *   2. `/guest/signup` with the code + `displayName` + either `email`
   *      (`method:'email'`) or `phoneNumber` (`method:'phone'`), never both →
   *      guest account + session (201, same body as `/login`).
   * No password is ever set; afterwards the guest signs in with an email
   * code (`/email-otp/*`), Google or Apple. Like `/signup`, an address or
   * number that already has an account is answered with 409 (registration
   * has to be able to say "sign in instead"). */
  fastify.post(
    '/guest/signup/otp/send',
    {
      preHandler: [
        fastify.validateV2({ body: guestSignupOtpSendRequestSchema }),
        fastify.rateLimit('OTP_SEND'),
      ],
    },
    // codeql[js/missing-rate-limiting] rate limiting IS applied via the
    // preHandler list (fastify.rateLimit('OTP_SEND')).
    async (request, reply) => {
      if (!auth || !guestSignup) return sendAuthUnavailable(reply, request);
      const body = request.body as z.infer<typeof guestSignupOtpSendRequestSchema>;
      const target = body.method === 'email' ? body.email.toLowerCase() : body.phoneNumber;
      let codes: GuestSignupCodes;
      try {
        const context = await auth.$context;
        const taken =
          body.method === 'email'
            ? await emailTaken(context, target)
            : await phoneTaken(context, target);
        if (taken) return await sendSignupConflict(reply, request, body.method);
        codes = guestSignupCodes(context);
      } catch (error) {
        request.log.error({ err: error }, 'guest_signup_lookup_failed');
        return sendAuthError(reply, request, { status: 500, message: 'Could not send code' });
      }
      try {
        const code = await codes.issue(body.method, target);
        if (body.method === 'email') await guestSignup.emailSender.sendOtpEmail(target, code);
        else await guestSignup.smsSender.sendOtpSms(target, code);
      } catch (error) {
        await codes.revoke(body.method, target).catch(() => undefined);
        if (apiErrorStatus(error) === 503) {
          return sendAuthError(reply, request, {
            status: 503,
            message:
              body.method === 'phone'
                ? 'Phone verification is not available yet.'
                : 'Email delivery is not available right now.',
          });
        }
        request.log.error({ err: error }, 'guest_signup_send_failed');
        return sendAuthError(reply, request, { status: 500, message: 'Could not send code' });
      }
      const validated = validateV2Response(reply, request, otpAckResponseSchema, {
        message: 'Code sent.',
      });
      if (validated === undefined) return reply;
      return reply.status(200).send(validated);
    },
  );

  fastify.post(
    '/guest/signup',
    {
      preHandler: [
        fastify.validateV2({ body: guestSignupRequestSchema }),
        fastify.rateLimit('OTP_VERIFY'),
      ],
    },
    // codeql[js/missing-rate-limiting] rate limiting IS applied via the
    // preHandler list (fastify.rateLimit('OTP_VERIFY')).
    async (request, reply) => {
      if (!auth || !guestSignup) return sendAuthUnavailable(reply, request);
      const body = request.body as z.infer<typeof guestSignupRequestSchema>;
      const phoneNumber = body.method === 'phone' ? body.phoneNumber : null;
      // Phone signups collect no email; the user record still needs a unique
      // address, so store a non-deliverable placeholder derived from the number.
      const email =
        body.method === 'email'
          ? body.email.toLowerCase()
          : phonePlaceholderEmail(body.phoneNumber);
      let context: Awaited<BetterAuthInstance['$context']>;
      try {
        context = await auth.$context;
        const check = await guestSignupCodes(context).check(
          body.method,
          phoneNumber ?? email,
          body.code,
        );
        if (check !== 'valid') {
          return await sendAuthError(reply, request, { status: 400 }, 'Invalid or expired code.');
        }
        if (body.method === 'email' && (await emailTaken(context, email))) {
          return await sendSignupConflict(reply, request, 'email');
        }
        if (phoneNumber && (await phoneTaken(context, phoneNumber))) {
          return await sendSignupConflict(reply, request, 'phone');
        }
        await context.internalAdapter.createUser(
          {
            email,
            name: body.displayName,
            // Server-set, never client-supplied (the body schema is strict).
            role: 'guest',
            // Only the channel the guest just proved is marked verified.
            emailVerified: body.method === 'email',
            ...(phoneNumber ? { phoneNumber, phoneNumberVerified: true } : {}),
          },
          { method: phoneNumber ? 'phone-number' : 'email-otp' },
        );
      } catch (error) {
        request.log.error({ err: error }, 'guest_signup_failed');
        return sendAuthError(reply, request, { status: 500, message: 'Could not create account' });
      }

      // Open the session through Better Auth's own sign-in endpoints so the
      // session hooks (bans), cookies and bearer token behave exactly like
      // every other login. The one-time code used here is minted server-side
      // for the account that was just created and never leaves the process.
      const headers = toWebHeaders(request.headers);
      const result = await runAuthFlow(
        auth,
        request,
        reply,
        async () => {
          if (phoneNumber === null) {
            const otp = await auth.api.createVerificationOTP({
              body: { email, type: 'sign-in' },
            });
            return auth.api.signInEmailOTP({ body: { email, otp }, headers, asResponse: true });
          }
          // The phone plugin keeps `<code>:<attempts>` under the number itself.
          const code = randomSixDigits();
          await context.internalAdapter.deleteVerificationByIdentifier(phoneNumber);
          await context.internalAdapter.createVerificationValue({
            identifier: phoneNumber,
            value: `${code}:0`,
            expiresAt: new Date(Date.now() + GUEST_SIGNUP_PHONE_CODE_TTL_SECONDS * 1000),
          });
          return auth.api.verifyPhoneNumber({
            body: { phoneNumber, code },
            headers,
            asResponse: true,
          });
        },
        { readRotationFlag },
      );
      if (result === undefined) return reply;
      if (phoneNumber) {
        // Best effort: the account is created and verified either way, and
        // `/phone/otp/verify` re-runs this mirror on its 409 branch.
        const userId = (result.user as { id: string }).id;
        await syncVerifiedPhone(request, { id: userId, phoneNumber, phoneNumberVerified: true });
      }
      const validated = validateV2Response(reply, request, authBridgeResponseSchema, result);
      if (validated === undefined) return reply;
      return reply.status(201).send(validated);
    },
  );

  void noContentSchema; // reserved for the 204 logout response's (absent) body

  // The invitee's own pending invitations, across orgs. Session-email scoped
  // (no org membership required — that is exactly what the invitee lacks), so
  // a freshly-provisioned login with zero orgs can discover the invite and
  // accept it instead of landing on onboarding with nowhere to go.
  fastify.get(
    '/invitations/mine',
    {
      config: {
        rateLimit: {
          max: 240,
          timeWindow: '1 minute',
        },
      },
      preHandler: fastify.rateLimit('AUTH_READ'),
    },
    async (request, reply) => {
      if (!auth) return sendAuthUnavailable(reply, request);
      const session = await auth.api
        .getSession({ headers: toWebHeaders(request.headers) })
        .catch(() => null);
      if (!session?.user?.email) return sendUnauthorized(reply, request);
      const items = await organizations.listMyInvitations(session.user.email).catch(() => null);
      if (items === null) {
        reply.status(500).send(
          buildV2ErrorResponse({
            status: 500,
            message: 'Internal server error',
            requestId: request.id,
          }),
        );
        return reply;
      }
      const payload = {
        items: items.map(invitationToDto),
        pageInfo: { page: 1, pageSize: 50, total: items.length, hasNextPage: false },
      };
      const validated = validateV2Response(reply, request, invitationListSchema, payload);
      if (validated === undefined) return reply;
      return reply.send(validated);
    },
  );
}

/**
 * Runs a Better Auth `asResponse: true` call, forwards its `Set-Cookie`, and
 * reshapes the result into `{user, accessToken, expiresAt}`. Returns
 * `undefined` after the reply has already been sent (error path).
 */
async function runAuthFlow(
  auth: BetterAuthInstance,
  request: FastifyRequest,
  reply: FastifyReply,
  call: () => Promise<Response>,
  options: {
    genericClientErrorMessage?: string;
    duplicateEmailMessage?: string | undefined;
    readRotationFlag?: (userId: string) => Promise<boolean>;
  } = {},
): Promise<{ user: unknown; accessToken: string; expiresAt: number } | undefined> {
  let response: Response;
  try {
    response = await call();
  } catch (error) {
    // Better Auth rejects bad credentials with a 4xx. Anything else (e.g. the
    // database is down or over quota) is our failure: say so, and log why,
    // instead of telling the user their password is wrong.
    if (apiErrorStatus(error) >= 500) {
      request.log.error({ err: error }, 'auth_backend_failed');
      sendAuthError(reply, request, {
        status: 503,
        message: 'Sign-in is temporarily unavailable. Please try again shortly.',
      });
      return undefined;
    }
    sendAuthError(reply, request, error, options.genericClientErrorMessage);
    return undefined;
  }
  if (!response.ok) {
    return forwardAuthErrorResponse(
      reply,
      request,
      response,
      options.genericClientErrorMessage,
      options.duplicateEmailMessage,
    );
  }

  const accessToken = response.headers.get('set-auth-token');

  // Re-read the session through the just-set cookie for a reliably-shaped
  // {session, user} — sidesteps depending on signUpEmail/signInEmail's own
  // (loosely documented) body shape.
  const followUpHeaders = toWebHeaders(request.headers);
  const cookiePairs = latestResponseCookies(response).map((cookie) => cookie.split(';')[0]);
  if (cookiePairs.length > 0) {
    followUpHeaders.set('cookie', cookiePairs.join('; '));
    // Better Auth prefers a bearer token over the cookie. One sent with this
    // request belongs to an earlier session: possibly revoked, or another user's.
    followUpHeaders.delete('authorization');
  }
  const session = await auth.api.getSession({ headers: followUpHeaders }).catch(() => null);
  if (!session?.user) {
    sendUnauthorized(reply, request);
    return undefined;
  }

  let mustChangePassword: boolean;
  try {
    mustChangePassword = (await options.readRotationFlag?.(session.user.id)) ?? false;
  } catch {
    reply.status(503).send(
      buildV2ErrorResponse({
        status: 503,
        message: 'Account access unavailable',
        requestId: request.id,
      }),
    );
    return undefined;
  }
  forwardSetCookie(reply, response, isGuest(session.user));
  return {
    user: toUserDto(session.user, mustChangePassword),
    accessToken: accessToken ?? session.session.token,
    expiresAt: toUnixMs(session.session.expiresAt),
  };
}

/** Transaction retries may append multiple values for the same cookie.
 * Browsers retain the last one; use that same committed value server-side. */
function latestResponseCookies(response: Response): string[] {
  const cookies = new Map<string, string>();
  for (const cookie of response.headers.getSetCookie()) {
    const name = cookie.slice(0, cookie.indexOf('='));
    cookies.set(name, cookie);
  }
  return [...cookies.values()];
}

function forwardSetCookie(reply: FastifyReply, response: Response, guest = false): void {
  for (const cookie of latestResponseCookies(response)) {
    void reply.header('set-cookie', guest ? extendGuestSessionCookie(cookie) : cookie);
  }
}

async function forwardAuthErrorResponse(
  reply: FastifyReply,
  request: FastifyRequest,
  response: Response,
  genericClientErrorMessage?: string,
  duplicateEmailMessage = 'Email already registered.',
): Promise<undefined> {
  // 401 is preserved rather than collapsed into 400. A client has to be able to
  // tell "your password is wrong" (retry, same body) apart from "your payload is
  // malformed" (fix the request) — and `errorCodeForStatus` only produces the
  // `unauthorized` code at 401. Collapsing it also broke the D-024 guarantee's
  // own shape: the anti-oracle constant message is still identical for every
  // credential failure, so nothing about account existence leaks.
  let errorBody: { message?: string; code?: string } = {};
  try {
    errorBody = (await response.json()) as { message?: string; code?: string };
  } catch {
    // Non-JSON error body — keep the generic message.
  }
  // A lapsed temporary password is only ever reported AFTER the password itself
  // was verified (Better Auth creates the session last), so naming it here
  // tells the caller nothing they did not already prove they know, and it is
  // the only way a new hire learns to ask for a resend instead of retrying.
  if (errorBody.message === TEMPORARY_PASSWORD_EXPIRED_MESSAGE) {
    reply.status(403).send(
      buildV2ErrorResponse({
        status: 403,
        code: 'forbidden',
        message: TEMPORARY_PASSWORD_EXPIRED_MESSAGE,
        requestId: request.id,
        details: { temporaryPasswordExpired: true },
      }),
    );
    return undefined;
  }
  const duplicateEmail = errorBody.code === 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL';
  const status = duplicateEmail
    ? 409
    : response.status === 422 || response.status === 401
      ? response.status
      : response.status >= 500
        ? 500
        : 400;
  let message = duplicateEmail ? duplicateEmailMessage : 'Authentication request failed';
  if (genericClientErrorMessage !== undefined && status < 500) {
    // Login path: discard Better Auth's own message and return one constant for
    // every 4xx, so the response cannot distinguish "no such user" from "wrong
    // password" (account-existence oracle — spec §11.7 / D-024).
    message = genericClientErrorMessage;
  } else if (!duplicateEmail && errorBody.message) {
    message = errorBody.message;
  }
  reply.status(status).send(
    buildV2ErrorResponse({
      status,
      message,
      requestId: request.id,
    }),
  );
  return undefined;
}

function sendAuthError(
  reply: FastifyReply,
  request: FastifyRequest,
  error: unknown,
  genericClientErrorMessage?: string,
): FastifyReply {
  const known = error as { status?: number; message?: string };
  const status = typeof known?.status === 'number' ? known.status : 400;
  const message =
    genericClientErrorMessage !== undefined && status < 500
      ? genericClientErrorMessage
      : (known?.message ?? 'Authentication request failed');
  reply.status(status).send(
    buildV2ErrorResponse({
      status,
      message,
      requestId: request.id,
    }),
  );
  return reply;
}

type AuthContext = Awaited<BetterAuthInstance['$context']>;

function guestSignupCodes(context: AuthContext): GuestSignupCodes {
  return new GuestSignupCodes(context.internalAdapter, context.secret);
}

async function emailTaken(context: AuthContext, email: string): Promise<boolean> {
  return (await context.internalAdapter.findUserByEmail(email)) !== null;
}

async function phoneTaken(context: AuthContext, phoneNumber: string): Promise<boolean> {
  const found = await context.adapter.findOne({
    model: 'user',
    where: [{ field: 'phoneNumber', value: phoneNumber }],
  });
  return found !== null && found !== undefined;
}

function phonePlaceholderEmail(phoneNumber: string): string {
  return `${phoneNumber.replace(/\D/g, '')}@phone.thec1rcle.invalid`;
}

function randomSixDigits(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, '0');
}

function sendSignupConflict(
  reply: FastifyReply,
  request: FastifyRequest,
  channel: 'email' | 'phone',
): FastifyReply {
  reply.status(409).send(
    buildV2ErrorResponse({
      status: 409,
      code: 'conflict',
      message:
        channel === 'email'
          ? 'Email already registered.'
          : 'This phone number is already linked to another account.',
      requestId: request.id,
    }),
  );
  return reply;
}

function sendUnauthorized(reply: FastifyReply, request: FastifyRequest): FastifyReply {
  reply.status(401).send(
    buildV2ErrorResponse({
      status: 401,
      code: 'unauthorized',
      message: 'No active session',
      requestId: request.id,
    }),
  );
  return reply;
}

function sendAuthUnavailable(reply: FastifyReply, request: FastifyRequest): FastifyReply {
  // STORAGE_DRIVER=memory: no persistent store backs auth (see module doc).
  reply.status(503).send(
    buildV2ErrorResponse({
      status: 503,
      code: 'server',
      message: 'Auth is not available on the memory storage driver',
      requestId: request.id,
    }),
  );
  return reply;
}

/** HTTP status of a thrown Better Auth `APIError` (or our domain errors); 500 when unknown. */
function apiErrorStatus(error: unknown): number {
  const known = error as { statusCode?: unknown; status?: unknown; code?: unknown };
  if (known?.code === 'service_unavailable') return 503;
  if (typeof known?.statusCode === 'number') return known.statusCode;
  if (typeof known?.status === 'number') return known.status;
  return 500;
}

/** Strict: only the persisted `guest` role; absent/unknown roles are not guests here. */
function isGuest(user: object): boolean {
  return (user as { role?: unknown }).role === 'guest';
}

function sendGuestOnly(reply: FastifyReply, request: FastifyRequest): FastifyReply {
  reply.status(403).send(
    buildV2ErrorResponse({
      status: 403,
      code: 'forbidden',
      message: 'Phone verification is for guest accounts.',
      requestId: request.id,
    }),
  );
  return reply;
}

function isPhoneVerified(user: object): boolean {
  return (user as { phoneNumberVerified?: unknown }).phoneNumberVerified === true;
}

function sendPhoneAlreadyVerified(reply: FastifyReply, request: FastifyRequest): FastifyReply {
  reply.status(409).send(
    buildV2ErrorResponse({
      status: 409,
      code: 'conflict',
      message: 'Phone number already verified.',
      requestId: request.id,
    }),
  );
  return reply;
}

/**
 * Phone OTP failures. The caller is signed in, so naming "number already in
 * use" only tells them about a number they are trying to claim; every code
 * failure (wrong / expired / too many attempts) stays one message.
 */
function sendPhoneOtpError(
  reply: FastifyReply,
  request: FastifyRequest,
  error: unknown,
): FastifyReply {
  const status = apiErrorStatus(error);
  const code = (error as { body?: { code?: unknown } })?.body?.code;
  if (status === 503) {
    reply.status(503).send(
      buildV2ErrorResponse({
        status: 503,
        code: 'server',
        message: 'Phone verification is not available yet.',
        requestId: request.id,
      }),
    );
    return reply;
  }
  if (status >= 500) {
    request.log.error({ err: error }, 'phone_otp_failed');
    reply.status(500).send(
      buildV2ErrorResponse({
        status: 500,
        message: 'Internal server error',
        code: 'server',
        requestId: request.id,
      }),
    );
    return reply;
  }
  if (code === 'PHONE_NUMBER_EXIST') {
    reply.status(409).send(
      buildV2ErrorResponse({
        status: 409,
        code: 'conflict',
        message: 'This phone number is already linked to another account.',
        requestId: request.id,
      }),
    );
    return reply;
  }
  reply.status(400).send(
    buildV2ErrorResponse({
      status: 400,
      code: 'validation',
      message:
        code === 'INVALID_PHONE_NUMBER' ? 'Invalid phone number.' : 'Invalid or expired code.',
      requestId: request.id,
    }),
  );
  return reply;
}

function toUnixMs(value: unknown): number {
  return new Date(value as string | number | Date).getTime();
}

function toUserDto(
  user: {
    id: string;
    email: string;
    name: string;
    image?: string | null;
    role?: string | null;
    emailVerified?: boolean;
    phoneNumber?: string | null;
    phoneNumberVerified?: boolean | null;
  },
  mustChangePassword: boolean,
): {
  id: string;
  email: string;
  displayName: string;
  role: 'guest' | 'partner' | 'admin';
  avatarUrl: string | null;
  mustChangePassword: boolean;
  emailVerified: boolean;
  phoneNumber: string | null;
  phoneVerified: boolean;
} {
  const phoneVerified = user.phoneNumberVerified === true;
  return {
    id: user.id,
    email: user.email,
    emailVerified: user.emailVerified === true,
    // Only a verified number is reported — an unverified one is not the guest's yet.
    phoneNumber: phoneVerified && user.phoneNumber ? user.phoneNumber : null,
    phoneVerified,
    displayName:
      user.name && user.name.length > 0 ? user.name : (user.email.split('@')[0] ?? 'User'),
    // Better Auth's persisted additional field is the platform-role source.
    // Unknown or absent values must fail closed to the least-privileged role.
    role:
      user.role === 'partner' || user.role === 'admin' || user.role === 'guest'
        ? user.role
        : 'guest',
    // `avatarUrl` is `z.url().nullable()` — Better Auth's Firestore-backed
    // user record stores an unset image as `''`, not `null`/`undefined`, so
    // `?? null` alone let a non-URL empty string through and 500'd every
    // login/signup for an account with no avatar (validateV2Response's
    // schema check failing after a successful auth).
    avatarUrl: user.image && user.image.length > 0 ? user.image : null,
    mustChangePassword,
  };
}
