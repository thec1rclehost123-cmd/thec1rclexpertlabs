import { describe, expect, it, vi } from 'vitest';

import { createReadCache } from './read-cache';

const failure = (status: number) => Object.assign(new Error('failed'), { status });

describe('createReadCache', () => {
  it('loads once for repeated and simultaneous reads, then again after expiry', async () => {
    let time = 0;
    const cached = createReadCache(() => time);
    const load = vi.fn(() => Promise.resolve('events'));

    await Promise.all([cached('/events', 100, load), cached('/events', 100, load)]);
    await cached('/events', 100, load);
    expect(load).toHaveBeenCalledTimes(1);

    time = 101;
    await cached('/events', 100, load);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('serves the last good answer through an outage and recovers afterwards', async () => {
    let time = 0;
    const cached = createReadCache(() => time);
    await cached('/events', 100, () => Promise.resolve('old'));

    time = 101;
    await expect(cached('/events', 100, () => Promise.reject(failure(500)))).resolves.toBe('old');
    time = 40_000;
    await expect(cached('/events', 100, () => Promise.reject(failure(503)))).resolves.toBe('old');
    time = 80_000;
    await expect(cached('/events', 100, () => Promise.resolve('new'))).resolves.toBe('new');
  });

  it('throws and retries when there is no earlier answer', async () => {
    const cached = createReadCache();
    await expect(cached('/hosts', 100, () => Promise.reject(failure(500)))).rejects.toThrow();
    await expect(cached('/hosts', 100, () => Promise.resolve('ok'))).resolves.toBe('ok');
  });

  it('does not keep showing something the API now reports as not found', async () => {
    let time = 0;
    const cached = createReadCache(() => time);
    await cached('/events/a', 100, () => Promise.resolve('event'));
    time = 101;
    await expect(cached('/events/a', 100, () => Promise.reject(failure(404)))).rejects.toThrow();
    await expect(cached('/events/a', 100, () => Promise.reject(failure(500)))).rejects.toThrow();
  });
});
