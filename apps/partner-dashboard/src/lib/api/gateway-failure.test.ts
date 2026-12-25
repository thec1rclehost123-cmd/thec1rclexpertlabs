import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { createPartnerApiClient, SERVER_UNREACHABLE_MESSAGE } from './gateway-failure';

const schema = z.object({ ok: z.boolean() });

function request(respond: () => Response) {
  const client = createPartnerApiClient({
    baseUrl: 'http://gateway.test',
    maxRetries: 0,
    fetchImpl: () => Promise.resolve(respond()),
  });
  return client.get({ path: '/api/v2/thing', schema });
}

describe('createPartnerApiClient', () => {
  it.each([
    [404, 503],
    [502, 502],
  ])('reports a bodyless %i as an unreachable server', async (status, expected) => {
    await expect(request(() => new Response('', { status }))).rejects.toMatchObject({
      code: 'server',
      status: expected,
      message: SERVER_UNREACHABLE_MESSAGE,
    });
  });

  it('keeps the gateway message and status', async () => {
    await expect(
      request(() => Response.json({ message: 'Event not found.' }, { status: 404 })),
    ).rejects.toMatchObject({ code: 'not_found', status: 404, message: 'Event not found.' });
  });

  it('does not show contract-mismatch details', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(request(() => Response.json({ ok: 'yes' }))).rejects.toMatchObject({
      code: 'parse',
      message: 'We received an unexpected response from the server. Please try again.',
    });
  });

  it('does not show the raw timeout', async () => {
    const client = createPartnerApiClient({
      baseUrl: 'http://gateway.test',
      maxRetries: 0,
      fetchImpl: (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new Error('aborted'));
          });
        }),
    });
    await expect(client.get({ path: '/slow', schema, timeoutMs: 5 })).rejects.toMatchObject({
      code: 'timeout',
      message: 'The server is taking too long to respond. Please try again.',
    });
  });
});
