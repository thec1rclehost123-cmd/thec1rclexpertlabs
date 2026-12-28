import type { Logger } from '@c1rcle/core';
import type { EmailSender } from '@c1rcle/core/domain';

import { ResendEmailSender } from './resend-email-sender.js';

import type { GatewayConfig } from '../../config/index.js';

type EmailConfig = Pick<GatewayConfig, 'FIRESTORE_EMULATOR_HOST' | 'NODE_ENV'>;

/**
 * True only for a developer's own database (`pnpm dev:local`). Config rejects a
 * `FIRESTORE_EMULATOR_HOST` that isn't this computer, so a login code for a real
 * account can never end up in a log this way.
 */
export function printsEmailCodes(config: EmailConfig): boolean {
  return config.NODE_ENV === 'development' && Boolean(config.FIRESTORE_EMULATOR_HOST);
}

/**
 * The code every guest email gets in local development; undefined means a random code. With
 * `RESEND_API_KEY` set, guest codes are random and emailed (see `guestEmailSender`).
 */
export function fixedGuestEmailCode(
  config: EmailConfig & Pick<GatewayConfig, 'DEV_FIXED_OTP' | 'RESEND_API_KEY'>,
): string | undefined {
  return printsEmailCodes(config) && !config.RESEND_API_KEY ? config.DEV_FIXED_OTP : undefined;
}

/** The fixed code for guest email sign-in: local development, plus staging when `DEV_FIXED_OTP` is set there. */
export function fixedGuestSignInCode(
  config: EmailConfig &
    Pick<GatewayConfig, 'DEPLOYMENT_ENVIRONMENT' | 'DEV_FIXED_OTP' | 'RESEND_API_KEY'>,
): string | undefined {
  return config.DEPLOYMENT_ENVIRONMENT === 'staging'
    ? config.DEV_FIXED_OTP
    : fixedGuestEmailCode(config);
}

/**
 * Who delivers guest email codes. On a local database with `RESEND_API_KEY` set they go to the
 * guest's real inbox while every other email stays in the terminal; elsewhere nothing changes.
 */
export function guestEmailSender(
  config: EmailConfig & Pick<GatewayConfig, 'RESEND_API_KEY' | 'RESEND_FROM_EMAIL'>,
  emailSender: EmailSender,
  logger: Logger,
): EmailSender {
  if (!printsEmailCodes(config) || !config.RESEND_API_KEY) return emailSender;
  // 'production' delivery: outside it the sender only accepts one allowlisted recipient.
  return new ResendEmailSender(
    config.RESEND_API_KEY,
    'production',
    logger,
    config.RESEND_FROM_EMAIL,
  );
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
