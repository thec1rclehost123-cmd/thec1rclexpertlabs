import { afterEach, beforeEach, vi } from 'vitest';

/** Earlier than every fixed fixture date in the route tests. */
export const TEST_NOW = '2026-07-01T00:00:00.000Z';

/**
 * Events and calendar blocks can't be created in the past, so tests with fixed
 * dates need a fixed "today" or they start failing once those dates go by.
 * Only `Date` is faked; real timers keep running.
 */
export function pinClock(now: string = TEST_NOW): void {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(now) });
  });
  afterEach(() => {
    vi.useRealTimers();
  });
}
