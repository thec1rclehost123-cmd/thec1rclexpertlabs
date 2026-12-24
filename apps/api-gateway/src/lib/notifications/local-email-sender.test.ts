import { afterEach, describe, expect, it, vi } from 'vitest';

import { LocalEmailSender, printsEmailCodes } from './local-email-sender.js';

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
