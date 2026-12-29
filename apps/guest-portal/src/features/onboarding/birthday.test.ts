import { expect, it } from 'vitest';

import { birthdayProblem } from './birthday';

// 01:30 on 29 December in India, still the 28th in UTC.
const now = new Date('2026-12-28T20:00:00.000Z');

it('lets a guest in on their 18th birthday in India, and not a day before', () => {
  expect(birthdayProblem('2008-12-29', now)).toBeNull();
  expect(birthdayProblem('2008-12-30', now)).toMatch(/18 or older/);
});
it.each(['', '0200-01-01', '2026-12-29', '2030-01-01'])('asks again for "%s"', (value) => {
  expect(birthdayProblem(value, now)).toBe('Enter your date of birth.');
});
