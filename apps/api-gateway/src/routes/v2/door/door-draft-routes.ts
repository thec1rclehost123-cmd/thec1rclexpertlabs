import {
  doorDraftQuerySchema,
  doorDraftResponseSchema,
  doorDraftSaveBodySchema,
  opaqueIdSchema,
} from '@c1rcle/contracts/client';
import { z } from 'zod';

import { validateV2Response } from '../../../lib/v2-response-validation.js';
import { createV2Services } from '../../../lib/v2-services.js';
import { mapDomainError } from '../partner/events.js';

import type { FastifyInstance } from 'fastify';

/**
 * ─── Door Mode draft ────────────────────────────────────────────────────────
 * Autosave for the ticket an operator is checking. Like the event draft, a save
 * is last-write-wins and carries no idempotency key. No `requirePermission`, to
 * match `POST /door/sessions`: a save needs the caller's own live shift, and a
 * read or delete can only ever reach the caller's own draft.
 */

const services = createV2Services();

const eventIdParam = z.object({ eventId: opaqueIdSchema });

export default async function doorDraftRoutes(fastify: FastifyInstance) {
  fastify.get(
    '/door/events/:eventId/draft',
    {
      preHandler: [
        fastify.rateLimit('AUTH_READ'),
        fastify.validateV2({ params: eventIdParam, querystring: doorDraftQuerySchema }),
      ],
    },
    async (request, reply) => {
      const { eventId } = request.params as z.infer<typeof eventIdParam>;
      const { deviceId } = request.query as z.infer<typeof doorDraftQuerySchema>;
      const draft = await services.doorDraft.get(eventId, deviceId, services.actor(request));
      const validated = validateV2Response(reply, request, doorDraftResponseSchema, { draft });
      if (validated === undefined) return reply;
      return reply.header('cache-control', 'private, no-store').send(validated);
    },
  );

  fastify.put(
    '/door/events/:eventId/draft',
    {
      preHandler: [
        fastify.rateLimit('SCANNER_COMMAND'),
        fastify.validateV2({ params: eventIdParam, body: doorDraftSaveBodySchema }),
      ],
    },
    async (request, reply) => {
      const { eventId } = request.params as z.infer<typeof eventIdParam>;
      const body = request.body as z.infer<typeof doorDraftSaveBodySchema>;
      const draft = await services.doorDraft
        .save({ eventId, ...body }, services.actor(request))
        .catch((error: unknown) =>
          mapDomainError(reply, request, eventId, error, { hideForbidden: true }),
        );
      if (draft === undefined) return reply;
      const validated = validateV2Response(reply, request, doorDraftResponseSchema, { draft });
      if (validated === undefined) return reply;
      return reply.header('cache-control', 'private, no-store').send(validated);
    },
  );

  fastify.delete(
    '/door/events/:eventId/draft',
    {
      preHandler: [
        fastify.rateLimit('SCANNER_COMMAND'),
        fastify.validateV2({ params: eventIdParam, querystring: doorDraftQuerySchema }),
      ],
    },
    async (request, reply) => {
      const { eventId } = request.params as z.infer<typeof eventIdParam>;
      const { deviceId } = request.query as z.infer<typeof doorDraftQuerySchema>;
      await services.doorDraft.discard(eventId, deviceId, services.actor(request));
      return reply.status(204).send();
    },
  );
}
