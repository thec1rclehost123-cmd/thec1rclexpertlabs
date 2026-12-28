import { ResendEmailSender } from './resend-email-sender.js';

import type { GatewayConfig } from '../../config/index.js';

type EmailConfig = Pick<GatewayConfig, 'FIRESTORE_EMULATOR_HOST' | 'NODE_ENV' | 'RESEND_API_KEY'>;

/**
 * True only for a developer's own database (`pnpm dev:local`). Config rejects a
 * `FIRESTORE_EMULATOR_HOST` that isn't this computer, so a login code for a real
 * account can never end up in a log this way.
 */
export function printsEmailCodes(config: EmailConfig): boolean {
  return (
    config.NODE_ENV === 'development' &&
    Boolean(config.FIRESTORE_EMULATOR_HOST) &&
    !config.RESEND_API_KEY
  );
}

/** The code every guest email gets in local development; undefined means a random code. */
export function fixedGuestEmailCode(
  config: EmailConfig & Pick<GatewayConfig, 'DEV_FIXED_OTP'>,
): string | undefined {
  return printsEmailCodes(config) ? config.DEV_FIXED_OTP : undefined;
}

/** The fixed code for guest email sign-in: local development, plus staging when `DEV_FIXED_OTP` is set there. */
export function fixedGuestSignInCode(
  config: EmailConfig & Pick<GatewayConfig, 'DEPLOYMENT_ENVIRONMENT' | 'DEV_FIXED_OTP'>,
): string | undefined {
  return config.DEPLOYMENT_ENVIRONMENT === 'staging'
    ? config.DEV_FIXED_OTP
    : fixedGuestEmailCode(config);
}

/**
 * Prints email codes and password-reset links in the terminal, so signup and
 * login can be tried without an email provider. Everything else behaves like `ResendEmailSender`.
 */
export class LocalEmailSender extends ResendEmailSender {
  override sendOtpEmail(recipient: string, code: string): Promise<void> {
    console.info(`\n  📧 Email code for ${recipient}: ${code}\n`);
    return Promise.resolve();
  }

  override sendPasswordResetEmail(recipient: string, resetUrl: string): Promise<void> {
    console.info(`\n  🔑 Password reset link for ${recipient}: ${resetUrl}\n`);
    return Promise.resolve();
  }
}
