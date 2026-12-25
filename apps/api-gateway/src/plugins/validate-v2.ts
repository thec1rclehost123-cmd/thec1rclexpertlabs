import { buildV2ErrorResponse, zodToFieldErrors } from '@c1rcle/contracts';
import fp from 'fastify-plugin';
import { ZodError } from 'zod';

import { VALIDATION_MESSAGE } from '../lib/user-messages.js';
import { friendlyValidationMessage } from '../lib/validation-messages.js';

import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import type { z } from 'zod';

/** Rules without their own message are explained in plain English. */
const PARSE_OPTIONS = { error: friendlyValidationMessage };

export interface V2ValidationSchemas {
  body?: z.ZodType;
  querystring?: z.ZodType;
  params?: z.ZodType;
  headers?: z.ZodType;
}

/**
 * Every handler `validateV2` returns carries its schemas under this key, so the
 * API reference (`lib/api-docs`) can describe a route's inputs from the very
 * schemas that validate them. Read-only metadata: validation never reads it.
 */
export const V2_VALIDATION_SCHEMAS = Symbol.for('c1rcle.validateV2.schemas');

export function getV2ValidationSchemas(handler: unknown): V2ValidationSchemas | undefined {
  if (typeof handler !== 'function') return undefined;
  return (handler as { [V2_VALIDATION_SCHEMAS]?: V2ValidationSchemas })[V2_VALIDATION_SCHEMAS];
}

/**
 * 🛡️ V2 Centralized Validation Plugin
 *
 * Parses body + querystring + params + headers and returns 422 with the
 * canonical `fieldErrors` shape. Non-zod errors rethrow. `zodToFieldErrors`
 * prunes `_root` nonsense into real field maps — the strict-body test asserts
 * unknown keys land under `_root` exactly as V1 behavior documents.
 */
export default fp(async (fastify: FastifyInstance) => {
  fastify.decorate('validateV2', (schemas: V2ValidationSchemas) => {
    const handler = async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        if (schemas.headers) {
          const validated = await schemas.headers.parseAsync(request.headers, PARSE_OPTIONS);
          request.v2Headers = validated as Record<string, string>;
        }
        if (schemas.body) {
          request.body = await schemas.body.parseAsync(request.body, PARSE_OPTIONS);
        }
        if (schemas.querystring) {
          request.query = await schemas.querystring.parseAsync(request.query, PARSE_OPTIONS);
        }
        if (schemas.params) {
          request.params = await schemas.params.parseAsync(request.params, PARSE_OPTIONS);
        }
      } catch (error) {
        if (error instanceof ZodError) {
          fastify.log.warn(
            {
              requestId: request.id,
              url: request.url,
              validationErrors: error.issues,
            },
            'V2 Validation Failed',
          );
          return reply.status(422).send(
            buildV2ErrorResponse({
              status: 422,
              message: VALIDATION_MESSAGE,
              requestId: request.id,
              fieldErrors: zodToFieldErrors(error),
            }),
          );
        }
        throw error;
      }
    };
    return Object.assign(handler, { [V2_VALIDATION_SCHEMAS]: schemas });
  });

  fastify.log.info('V2 validation schema plugin initialized');
});

declare module 'fastify' {
  interface FastifyInstance {
    validateV2: (
      schemas: V2ValidationSchemas,
    ) => (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }

  interface FastifyRequest {
    v2Headers?: Record<string, string>;
  }
}
