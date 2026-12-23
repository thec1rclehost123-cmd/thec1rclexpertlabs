import { describe, expect, it } from 'vitest';

import { getAppleAuthConfig } from './apple-auth.js';

const complete = {
  APPLE_CLIENT_ID: 'com.example.guest.web',
  APPLE_CLIENT_SECRET: 'synthetic-secret-jwt',
  APPLE_REDIRECT_URI: 'https://guest.example/api/auth/apple/callback',
};

describe('Apple provider configuration', () => {
  it('is unavailable without configuration', () => expect(getAppleAuthConfig({})).toBeUndefined());

  it('requires the full set and does not disclose secrets in errors', () => {
    expect(() => getAppleAuthConfig({ APPLE_CLIENT_SECRET: 'synthetic-secret-jwt' })).toThrow(
      'Invalid Apple authentication configuration.',
    );
    expect(() =>
      getAppleAuthConfig({ APPLE_CLIENT_ID: 'id', APPLE_CLIENT_SECRET: 'secret' }),
    ).toThrow();
  });

  it('returns the provider options, with the bundle id only when set', () => {
    expect(getAppleAuthConfig(complete)).toEqual({
      clientId: complete.APPLE_CLIENT_ID,
      clientSecret: complete.APPLE_CLIENT_SECRET,
      redirectURI: complete.APPLE_REDIRECT_URI,
    });
    expect(
      getAppleAuthConfig({ ...complete, APPLE_APP_BUNDLE_IDENTIFIER: 'com.example.guest' }),
    ).toMatchObject({ appBundleIdentifier: 'com.example.guest' });
  });

  it.each([
    'http://localhost:3000/api/auth/apple/callback',
    'https://guest.example/api/auth/google/callback',
    'https://guest.example/api/auth/apple/callback?next=/',
    'https://user:pass@guest.example/api/auth/apple/callback',
  ])('rejects unsafe callback configuration %s', (redirectURI) => {
    expect(() => getAppleAuthConfig({ ...complete, APPLE_REDIRECT_URI: redirectURI })).toThrow();
  });
});
