import { expect, it } from 'vitest';

import { ApiClientError } from '@c1rcle/api-client';

import { guestMessage } from './guest-message';

const failure = (code: 'conflict' | 'server' | 'parse', message: string, status?: number) =>
  new ApiClientError({ code, message, status, requestId: undefined, fieldErrors: undefined });

it('passes on the reason when the server refused the request', () => {
  const refusal = failure('conflict', 'This pass was already sent.', 409);
  expect(guestMessage(refusal, 'Try again.')).toBe('This pass was already sent.');
});

it.each([
  ['an outage', failure('server', 'upstream connect error', 503)],
  ['an answer it can’t read', failure('parse', 'Zod Error: too_small')],
  ['a refusal with no reason', failure('conflict', 'Request failed with status 409.', 409)],
  ['something unexpected', new TypeError('Failed to fetch')],
])('never shows technical text for %s', (_name, error) => {
  expect(guestMessage(error, 'Try again.')).toBe('Try again.');
});
