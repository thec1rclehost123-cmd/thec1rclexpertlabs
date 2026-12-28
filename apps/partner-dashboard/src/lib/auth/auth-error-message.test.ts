import { describe, expect, it } from 'vitest';

import { ApiClientError } from '@c1rcle/api-client';
import { loginRequestSchema, signupRequestSchema } from '@c1rcle/contracts';

import { authErrorMessage, invalidField, phoneCheckMessage } from './auth-error-message';

const FALLBACK = 'Fallback.';
const firebase = (code: string) => Object.assign(new Error(`Firebase: Error (${code}).`), { code });
const api = (init: Partial<ConstructorParameters<typeof ApiClientError>[0]>) =>
  new ApiClientError({
    code: 'validation',
    message: 'Server says no.',
    status: 400,
    requestId: undefined,
    fieldErrors: undefined,
    ...init,
  });
function thrownBy(action: () => unknown): unknown {
  try {
    action();
  } catch (error) {
    return error;
  }
  throw new Error('expected a failure');
}

describe('authErrorMessage', () => {
  it('names the field instead of printing the schema failure', () => {
    const badEmail = thrownBy(() => loginRequestSchema.parse({ email: 'a..b@x', password: 'p' }));
    expect(invalidField(badEmail)).toBe('email');
    expect(authErrorMessage(badEmail, FALLBACK)).toBe('Please enter a valid email address.');

    const longPassword = thrownBy(() =>
      signupRequestSchema.parse({
        email: 'a@example.com',
        password: 'x'.repeat(129),
        displayName: 'A',
      }),
    );
    expect(authErrorMessage(longPassword, FALLBACK)).toBe(
      'Password must be between 8 and 128 characters.',
    );
  });

  it('explains Firebase failures and keeps the code when only we can fix it', () => {
    expect(authErrorMessage(firebase('auth/invalid-verification-code'), FALLBACK)).toBe(
      'That code is not correct. Please check it and try again.',
    );
    expect(authErrorMessage(firebase('auth/operation-not-allowed'), FALLBACK)).toBe(
      'We cannot send an SMS code to this number. Please use an Indian (+91) number. (auth/operation-not-allowed)',
    );
    expect(authErrorMessage(firebase('auth/billing-not-enabled'), FALLBACK)).toBe(
      'Phone verification is not available right now. Please try again later. (auth/billing-not-enabled)',
    );
  });

  it('keeps useful gateway messages and replaces the technical ones', () => {
    expect(authErrorMessage(api({}), FALLBACK)).toBe('Server says no.');
    expect(authErrorMessage(api({ status: 429 }), FALLBACK)).toMatch(/wait a minute/);
    expect(
      authErrorMessage(
        api({ code: 'server', status: 500, message: 'Request failed with status 500.' }),
        FALLBACK,
      ),
    ).toMatch(/not responding/);
    expect(authErrorMessage(api({ status: 403, message: 'CSRF check failed.' }), FALLBACK)).toMatch(
      /refresh the page/,
    );
    expect(
      authErrorMessage(api({ status: 422, fieldErrors: { email: ['Bad email.'] } }), FALLBACK),
    ).toBe('Bad email.');
  });

  it('tells the person a request took too long, not the technical timeout', () => {
    const timedOut = api({ code: 'timeout', message: 'Request timed out after 30000ms.' });
    expect(authErrorMessage(timedOut, FALLBACK)).toBe(
      'The server is taking too long to respond. Please try again.',
    );
  });

  it('gives one message for every failed sign-in', () => {
    expect(authErrorMessage(new Error('Authentication failed'), FALLBACK)).toBe(
      'The email or password is incorrect. Please check them and try again.',
    );
    expect(authErrorMessage(undefined, FALLBACK)).toBe(FALLBACK);
  });

  it('translates the phone check reason codes', () => {
    expect(phoneCheckMessage('phone_mismatch')).toMatch(/different number/);
    expect(phoneCheckMessage(null)).toMatch(/request a new code/);
  });
});
