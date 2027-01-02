import { buildV2ErrorResponse } from '@c1rcle/contracts';
import {
  otpSendRequestSchema,
  otpVerifyRequestSchema,
  otpAckResponseSchema,
} from '@c1rcle/contracts/client';
import { type z } from 'zod';

import type { EmailOtpService } from '@c1rcle/core/application';
import type { UserPanel } from '@c1rcle/core/domain';

import { INVALID_CODE_MESSAGE, SERVER_ERROR_MESSAGE } from '../../../lib/user-messages.js';
import { validateV2Response } from '../../../lib/v2-response-validation.js';
import { createV2Services } from '../../../lib/v2-services.js';

import type { PanelAuth } from '../../../lib/auth/panel-auth.js';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';

/**
 * ─── Email OTP routes (signup verification) ──────────────────────────────────
 * Pre-session, like `/auth/signup` — no `X-Organization-Id`/actor context to
 * check, so these are thin wrappers over `EmailOtpService` with no tenancy
 * gate. `OTP_SEND`/`OTP_VERIFY` rate-limit classes are the HTTP-layer defense
 * (v1-proven 5/min, 10/min); the domain model's own cooldown/lockout is the
 * second layer (see `email-otp-service.ts`'s doc comment).
 *
 * The response is deliberately the same generic acknowledgement whether or
 * not the address is registered/valid — v1's `sendGuestOtp` returned the
 * identical "If valid, a secret has been dispatched" regardless, to avoid
 * turning this into an email-enumeration oracle.
 */
const services = createV2Services();

const GENERIC_ACK = {
  message: "If this email can get a code, we've sent one. Please check your inbox and spam folder.",
};

export default async function otpRoutes(
  fastify: FastifyInstance,
  options: { emailOtp?: EmailOtpService; auth?: PanelAuth | null } = {},
) {
  const emailOtp = options.emailOtp ?? services.emailOtp;
  const auth = options.auth ?? services.auth;
  // The same email can have an account in several panels: verify the one that
  // is signed in, or else one that belongs to the calling page.
  const panelsFor = (request: FastifyRequest): readonly UserPanel[] | undefined =>
    request.authUser ? [request.authUser.platformRole] : auth?.signInPanels(request);
  fastify.post(
    '/otp/send',
    {
      preHandler: [
        fastify.rateLimit('OTP_SEND'),
        fastify.validateV2({ body: otpSendRequestSchema }),
      ],
    },
    async (request, reply) => {
      const body = request.body as z.infer<typeof otpSendRequestSchema>;
      const outcome = await emailOtp
        .send(body.email, panelsFor(request))
        .then(() => 'sent' as const)
        .catch((error: unknown) => {
          // Missing accounts and the 60s resend cooldown use the same generic
          // acknowledgement rather than a distinct status —
          // surfacing "you already requested one" as a different response
          // would let an attacker probe whether a code was recently sent to
          // an address they don't own. A genuinely unexpected error still
          // 500s below.
          const known = error as { code?: string };
          if (known?.code === 'invalid_operation') return 'sent' as const;
          request.log.error({ err: error }, 'unmapped_domain_error');
          reply.status(500).send(
            buildV2ErrorResponse({
              status: 500,
              message: SERVER_ERROR_MESSAGE,
              code: 'server',
              requestId: request.id,
            }),
          );
          return undefined;
        });
      if (outcome === undefined) return reply;
      const validated = validateV2Response(reply, request, otpAckResponseSchema, GENERIC_ACK);
      if (validated === undefined) return reply;
      return reply.status(200).send(validated);
    },
  );

  fastify.post(
    '/otp/verify',
    {
      preHandler: [
        fastify.rateLimit('OTP_VERIFY'),
        fastify.validateV2({ body: otpVerifyRequestSchema }),
      ],
    },
    async (request, reply) => {
      const body = request.body as z.infer<typeof otpVerifyRequestSchema>;
      const result = await emailOtp
        .verify(body.email, body.code, panelsFor(request))
        .then(() => true as const)
        .catch((error: unknown) => {
          mapVerifyError(reply, request, error);
          return undefined;
        });
      if (result === undefined) return reply;
      const validated = validateV2Response(reply, request, otpAckResponseSchema, {
        message: 'Verified.',
      });
      if (validated === undefined) return reply;
      return reply.status(200).send(validated);
    },
  );
}

/**
 * Deliberately collapses every failure reason (no OTP ever sent to this
 * address / wrong code / expired / locked out) into one generic message and
 * status. The domain layer's four distinct `InvalidOperationError` messages
 * exist for logging/debugging, not for the wire: surfacing "no verification
 * in progress for this address" as a status distinct from "wrong code"
 * would let an attacker probe arbitrary emails for whether a signup is
 * pending — the same enumeration concern `/otp/send`'s generic ack already
 * guards against, just from the other endpoint.
 */
function mapVerifyError(reply: FastifyReply, request: FastifyRequest, error: unknown): undefined {
  const known = error as { code?: string };
  if (known?.code === 'invalid_operation') {
    reply.status(400).send(
      buildV2ErrorResponse({
        status: 400,
        message: INVALID_CODE_MESSAGE,
        code: 'validation',
        requestId: request.id,
      }),
    );
    return undefined;
  }
  request.log.error({ err: error }, 'unmapped_domain_error');
  reply.status(500).send(
    buildV2ErrorResponse({
      status: 500,
      message: SERVER_ERROR_MESSAGE,
      code: 'server',
      requestId: request.id,
    }),
  );
  return undefined;
}
