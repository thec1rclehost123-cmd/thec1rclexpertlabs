import {
  EventNotEditableError,
  InternalCheckError,
  InternalConflictError,
  InvalidOperationError,
  PAYMENT_PROBLEM_MESSAGE,
  TicketTierNotFoundError,
  VersionConflictError,
} from '@c1rcle/core/domain';
import Fastify from 'fastify';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { Logger } from '@c1rcle/core';

import { mapDomainError } from '../routes/v2/partner/events.js';

import { errorHandler } from './error-handler.js';

const logger = {
  debug: vi.fn(),
  info: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
} as unknown as Logger;

/** The global handler and the route-level one must send the same text. */
async function replies(error: Error) {
  const app = Fastify();
  app.setErrorHandler((thrown, request, reply) => {
    errorHandler(logger, thrown, request, reply);
  });
  app.get('/global', () => Promise.reject(error));
  app.get('/route', async (request, reply) => {
    mapDomainError(reply, request, 'resource', error);
    return reply;
  });
  app.post('/body', () => ({}));
  const results = [
    await app.inject({ url: '/global' }),
    await app.inject({ url: '/route' }),
  ] as const;
  await app.close();
  return results;
}

describe('messages sent to users', () => {
  afterEach(() => vi.clearAllMocks());

  it.each([
    ['a missing record', new TicketTierNotFoundError('tier_9f8a'), 404, 'ticket type'],
    ['a stale version', new VersionConflictError(3, 7), 409, 'refresh the page'],
    [
      'a failed ledger check',
      new InternalCheckError('Journal is not balanced: debit 500 != credit 400'),
      400,
      'went wrong on our side',
    ],
    [
      'a payment that does not match',
      new InternalCheckError('Provider order binding conflict', PAYMENT_PROBLEM_MESSAGE),
      400,
      "don't pay again",
    ],
    [
      'a conflicting internal record',
      new InternalConflictError('Fulfillment intent identity conflict'),
      409,
      'went wrong on our side',
    ],
  ])('hides technical detail for %s', async (_case, error, status, expected) => {
    for (const response of await replies(error)) {
      expect(response.statusCode).toBe(status);
      expect(response.json().message).toContain(expected);
      expect(response.body).not.toContain(error.message);
    }
  });

  it('gives a final event its own code, so a client can tell it from other conflicts', async () => {
    for (const response of await replies(new EventNotEditableError('cancelled'))) {
      expect(response.statusCode).toBe(409);
      expect(response.json()).toMatchObject({
        code: 'event_not_editable',
        message: "This event was cancelled, so it can't be changed.",
      });
    }
  });

  it('sends an ordinary business message unchanged', async () => {
    const error = new InvalidOperationError('That ticket type is not on sale');
    for (const response of await replies(error)) {
      expect(response.json().message).toBe('That ticket type is not on sale');
    }
  });

  it('never shows an unexpected error', async () => {
    for (const response of await replies(new Error('ECONNREFUSED 10.0.0.4:8080'))) {
      expect(response.statusCode).toBe(500);
      expect(response.body).not.toContain('ECONNREFUSED');
    }
  });

  it('explains unreadable JSON without framework wording', async () => {
    const app = Fastify();
    app.setErrorHandler((thrown, request, reply) => {
      errorHandler(logger, thrown, request, reply);
    });
    app.post('/body', () => ({}));
    const response = await app.inject({
      method: 'POST',
      url: '/body',
      headers: { 'content-type': 'application/json' },
      payload: '{bad',
    });
    expect(response.statusCode).toBe(400);
    expect(response.json().message).toBe(
      "We couldn't read the details you sent. Please check them and try again.",
    );
    await app.close();
  });
});
