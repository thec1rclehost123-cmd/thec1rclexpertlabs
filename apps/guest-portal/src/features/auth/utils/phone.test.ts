import { describe, expect, it } from 'vitest';

import { loginFixture } from '../fixtures/login.fixture';

import { toE164 } from './phone';

const countries = loginFixture.supportedCountries;

describe('toE164', () => {
  it('joins the dial code and the national number', () => {
    expect(toE164(countries, 'IN', '98765 43210')).toBe('+919876543210');
  });

  it('drops a leading trunk zero', () => {
    expect(toE164(countries, 'GB', '07700 900123')).toBe('+447700900123');
  });

  it('rejects numbers that are too short or an unknown country', () => {
    expect(toE164(countries, 'IN', '12345')).toBeNull();
    expect(toE164(countries, 'ZZ', '9876543210')).toBeNull();
  });
});
