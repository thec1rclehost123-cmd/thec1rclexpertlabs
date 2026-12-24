import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiClientError } from '@c1rcle/api-client';

import { getPublicVenueForSeo } from './public-data';

const get = vi.hoisted(() => vi.fn());
vi.mock('server-only', () => ({}));
vi.mock('@c1rcle/api-client', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  createApiClient: () => ({ get }),
}));

function failure(code: ApiClientError['code'], status?: number) {
  return new ApiClientError({
    code,
    status,
    message: 'x',
    requestId: undefined,
    fieldErrors: undefined,
  });
}

describe('getPublicVenueForSeo', () => {
  beforeEach(() => {
    get.mockReset();
  });

  it('reports a venue as missing only when the gateway says so', async () => {
    get.mockRejectedValue(failure('not_found', 404));
    await expect(getPublicVenueForSeo('missing')).resolves.toBeNull();
  });

  it.each([failure('timeout'), failure('server', 503)])(
    'does not call a venue unavailable when the gateway fails',
    async (error) => {
      get.mockRejectedValue(error);
      await expect(getPublicVenueForSeo('skyline')).rejects.toBe(error);
    },
  );
});
