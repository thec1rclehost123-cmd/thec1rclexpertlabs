import { describe, expect, it } from 'vitest';

import { canSelectEventDate, isPastEventDate, todayInIndia } from './event-date-selection';

describe('canSelectEventDate', () => {
  it('allows venue owners to use an empty date without configured slots', () => {
    expect(canSelectEventDate('unavailable', 'venue')).toBe(true);
  });

  it('still requires an explicit open slot for hosts', () => {
    expect(canSelectEventDate('unavailable', 'host')).toBe(false);
    expect(canSelectEventDate('available', 'host')).toBe(true);
  });

  it.each(['confirmed', 'pending', 'blocked'] as const)('rejects %s dates', (state) => {
    expect(canSelectEventDate(state, 'venue')).toBe(false);
    expect(canSelectEventDate(state, 'host')).toBe(false);
  });
});

describe('isPastEventDate', () => {
  it('rejects dates before today and allows today and later', () => {
    expect(isPastEventDate('2026-12-21', '2026-12-22')).toBe(true);
    expect(isPastEventDate('2026-11-30', '2026-12-22')).toBe(true);
    expect(isPastEventDate('2026-12-22', '2026-12-22')).toBe(false);
    expect(isPastEventDate('2027-01-01', '2026-12-22')).toBe(false);
  });

  it('uses the IST calendar day for today', () => {
    // 20:00 UTC on Dec 21 is already 01:30 on Dec 22 in IST.
    expect(todayInIndia(new Date('2026-12-21T20:00:00Z'))).toBe('2026-12-22');
    expect(todayInIndia(new Date('2026-12-21T18:00:00Z'))).toBe('2026-12-21');
  });
});
