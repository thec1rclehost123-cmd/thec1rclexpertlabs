// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';

import { loadHostNights } from './host-nights';

const get = vi.hoisted(() => vi.fn());
vi.mock('@c1rcle/api-client', () => ({ createApiClient: () => ({ get }) }));

const event = (id: string, organizationId: string) => ({
  id,
  organizationId,
  slug: id,
  title: id,
  tags: [],
  venueId: 'venue-1',
  startAt: '2027-01-02T16:30:00.000Z',
});

describe('loadHostNights', () => {
  it('keeps only this host’s nights and asks for each venue once', async () => {
    get.mockImplementation(({ path }: { path: string }) =>
      Promise.resolve(
        path.endsWith('/discovery')
          ? { items: [event('a', 'org-1'), event('b', 'org-2'), event('c', 'org-1')] }
          : { slug: 'the-basement', name: 'The Basement', city: 'Pune' },
      ),
    );
    const nights = await loadHostNights('org-1');
    expect(nights.map((night) => [night.id, night.venue])).toEqual([
      ['a', 'The Basement'],
      ['c', 'The Basement'],
    ]);
    expect(get).toHaveBeenCalledTimes(2);
  });

  it('lets a failed feed be known', async () => {
    get.mockRejectedValue(new Error('offline'));
    await expect(loadHostNights('org-1')).rejects.toThrow('offline');
  });
});
