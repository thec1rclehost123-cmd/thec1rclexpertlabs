import { describe, expect, it } from 'vitest';

import { describePhoneAuthError, isTestPhoneNumber } from './phone-auth-rules';

describe('describePhoneAuthError', () => {
  it('explains a blocked SMS region', () => {
    expect(describePhoneAuthError({ code: 'auth/operation-not-allowed' })).toBe(
      'We cannot send an SMS code to this number. Please use an Indian (+91) number.',
    );
  });

  it.each(['auth/captcha-check-failed', 'auth/invalid-app-credential', 'auth/missing-app-credential'])(
    'explains a failed reCAPTCHA (%s)',
    (code) => {
      expect(describePhoneAuthError({ code })).toBe(
        'The security check did not pass. Please refresh the page and try again.',
      );
    },
  );

  it('returns null for unmapped or non-Firebase errors', () => {
    expect(describePhoneAuthError({ code: 'auth/invalid-verification-code' })).toBeNull();
    expect(describePhoneAuthError(new Error('boom'))).toBeNull();
    expect(describePhoneAuthError(undefined)).toBeNull();
  });
});

describe('isTestPhoneNumber', () => {
  it('matches the configured test number regardless of formatting', () => {
    expect(isTestPhoneNumber('+15555550100', '+1 555-555-0100')).toBe(true);
  });

  it('rejects real numbers and an unset test number', () => {
    expect(isTestPhoneNumber('+919876543210', '+15555550100')).toBe(false);
    expect(isTestPhoneNumber('+919876543210', undefined)).toBe(false);
    expect(isTestPhoneNumber('+919876543210', '')).toBe(false);
  });
});
