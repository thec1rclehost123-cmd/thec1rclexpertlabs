import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  fixedGuestEmailCode,
  fixedGuestSignInCode,
  guestEmailSender,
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

  it('are printed only for development on the local emulator', () => {
    expect(printsEmailCodes(local)).toBe(true);
    expect(printsEmailCodes({ ...local, FIRESTORE_EMULATOR_HOST: undefined })).toBe(false);
    expect(printsEmailCodes({ ...local, NODE_ENV: 'production' })).toBe(false);
  });

  it('are fixed only in local development', () => {
    const fixed = { ...local, DEV_FIXED_OTP: '000000' };
    expect(fixedGuestEmailCode(fixed)).toBe('000000');
    expect(fixedGuestEmailCode({ ...fixed, DEV_FIXED_OTP: undefined })).toBeUndefined();
    expect(fixedGuestEmailCode({ ...fixed, FIRESTORE_EMULATOR_HOST: undefined })).toBeUndefined();
    expect(fixedGuestEmailCode({ ...fixed, NODE_ENV: 'production' })).toBeUndefined();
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

  it('emails random guest codes when a provider key is set', async () => {
    const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
    const terminal = new LocalEmailSender(undefined, 'development', logger);
    const keyed = {
      ...local,
      RESEND_API_KEY: 're_test',
      RESEND_FROM_EMAIL: 'noreply@example.com',
      DEPLOYMENT_ENVIRONMENT: 'local' as const,
      DEV_FIXED_OTP: '000000',
    };
    expect(printsEmailCodes(keyed)).toBe(true);
    expect(fixedGuestEmailCode(keyed)).toBeUndefined();
    expect(fixedGuestSignInCode(keyed)).toBeUndefined();

    const request = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}'));
    await guestEmailSender(keyed, terminal, logger).sendOtpEmail('g@example.com', '123456');
    expect(request).toHaveBeenCalledTimes(1);
    expect(request.mock.calls[0]?.[1]?.body).toContain('g@example.com');

    const unkeyed = { ...keyed, RESEND_API_KEY: undefined };
    expect(guestEmailSender(unkeyed, terminal, logger)).toBe(terminal);
    const hosted = { ...keyed, NODE_ENV: 'production' as const };
    expect(guestEmailSender(hosted, terminal, logger)).toBe(terminal);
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
