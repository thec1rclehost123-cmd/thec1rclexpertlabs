import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  fixedGuestEmailCode,
  fixedGuestSignInCode,
  LocalEmailSender,
  printsEmailCodes,
} from './local-email-sender.js';

const local = {
  NODE_ENV: 'development' as const,
  FIRESTORE_EMULATOR_HOST: '127.0.0.1:8081',
  RESEND_API_KEY: undefined,
};

describe('email codes on a local database', () => {
  afterEach(() => vi.restoreAllMocks());

  it('are printed only for development on the local emulator without a provider', () => {
    expect(printsEmailCodes(local)).toBe(true);
    expect(printsEmailCodes({ ...local, FIRESTORE_EMULATOR_HOST: undefined })).toBe(false);
    expect(printsEmailCodes({ ...local, NODE_ENV: 'production' })).toBe(false);
    expect(printsEmailCodes({ ...local, RESEND_API_KEY: 're_test' })).toBe(false);
  });

  it('are fixed only in local development', () => {
    const fixed = { ...local, DEV_FIXED_OTP: '000000' };
    expect(fixedGuestEmailCode(fixed)).toBe('000000');
    expect(fixedGuestEmailCode({ ...fixed, DEV_FIXED_OTP: undefined })).toBeUndefined();
    expect(fixedGuestEmailCode({ ...fixed, FIRESTORE_EMULATOR_HOST: undefined })).toBeUndefined();
    expect(fixedGuestEmailCode({ ...fixed, NODE_ENV: 'production' })).toBeUndefined();
    expect(fixedGuestEmailCode({ ...fixed, RESEND_API_KEY: 're_test' })).toBeUndefined();
  });

  it('are also fixed for sign-in on staging, never in production', () => {
    const hosted = {
      NODE_ENV: 'production' as const,
      FIRESTORE_EMULATOR_HOST: undefined,
      RESEND_API_KEY: 're_test',
      DEV_FIXED_OTP: '000000',
    };
    const staging = { ...hosted, DEPLOYMENT_ENVIRONMENT: 'staging' as const };
    expect(fixedGuestSignInCode(staging)).toBe('000000');
    expect(fixedGuestSignInCode({ ...staging, DEV_FIXED_OTP: undefined })).toBeUndefined();
    expect(fixedGuestEmailCode(staging)).toBeUndefined();
    expect(
      fixedGuestSignInCode({ ...hosted, DEPLOYMENT_ENVIRONMENT: 'production' }),
    ).toBeUndefined();
    expect(fixedGuestSignInCode({ ...hosted, DEPLOYMENT_ENVIRONMENT: undefined })).toBeUndefined();
    expect(
      fixedGuestSignInCode({ ...local, DEPLOYMENT_ENVIRONMENT: 'local', DEV_FIXED_OTP: '000000' }),
    ).toBe('000000');
  });

  it('shows the recipient with the code or reset link', async () => {
    const print = vi.spyOn(console, 'info').mockImplementation(() => undefined);
    const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
    const sender = new LocalEmailSender(undefined, 'development', logger);
    await sender.sendOtpEmail('partner@example.com', '123456');
    expect(print).toHaveBeenLastCalledWith(expect.stringContaining('partner@example.com: 123456'));
    await sender.sendPasswordResetEmail('partner@example.com', 'http://localhost/reset');
    expect(print).toHaveBeenLastCalledWith(
      expect.stringContaining('partner@example.com: http://localhost/reset'),
    );
  });
});
