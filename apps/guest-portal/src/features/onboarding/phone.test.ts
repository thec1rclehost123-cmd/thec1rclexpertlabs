import { describe, expect, it } from 'vitest';

import { normalizePhoneNumber, phoneAuthErrorMessage, requestPhoneCode } from './phone';

describe('normalizePhoneNumber', () => {
  it.each([
    ['9876543210', '+919876543210'],
    ['98765 43210', '+919876543210'],
    ['09876543210', '+919876543210'],
    ['919876543210', '+919876543210'],
    ['+919876543210', '+919876543210'],
    ['+1 (415) 555-0100', '+14155550100'],
    ['12345', '12345'],
  ])('turns %s into %s', (input, expected) => {
    expect(normalizePhoneNumber(input)).toBe(expected);
  });

  it('explains an unusable number instead of a generic send failure', async () => {
    const error: unknown = await requestPhoneCode('12345').catch((caught: unknown) => caught);
    expect(phoneAuthErrorMessage(error, 'send')).toBe(
      'Enter your phone number with its country code.',
    );
  });
});

describe('phoneAuthErrorMessage', () => {
  it.each([
    ['auth/invalid-phone-number', 'Enter your phone number with its country code.'],
    ['auth/invalid-verification-code', 'That code is incorrect. Check it and try again.'],
    ['auth/code-expired', 'That code has expired. Request a new one.'],
    ['auth/too-many-requests', 'Too many attempts. Please wait before trying again.'],
    ['auth/network-request-failed', 'Network issue. Check your connection and try again.'],
  ])('maps %s to a safe message', (code, message) => {
    expect(phoneAuthErrorMessage({ code, message: 'secret provider detail' }, 'verify')).toBe(
      message,
    );
  });

  it('does not expose provider internals for unknown errors', () => {
    expect(phoneAuthErrorMessage(new Error('private details'), 'send')).toBe(
      'A verification code could not be sent. Please try again later.',
    );
  });
});
