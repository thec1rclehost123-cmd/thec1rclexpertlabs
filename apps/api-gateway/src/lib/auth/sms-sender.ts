import { ServiceUnavailableError } from '@c1rcle/core/domain';

import type { Logger } from '@c1rcle/core';

/**
 * ─── SMS sender (phone OTP delivery) ────────────────────────────────────────
 * Guests verify their phone once, right after signup (or their first Google
 * sign-in). No SMS provider is wired yet — plugging one in means adding an
 * implementation of this interface and passing it to `buildBetterAuth`.
 *
 * Until then `LoggingSmsSender` is the only sender:
 *  - outside production it logs the code so the flow can be exercised locally;
 *  - in production it refuses (503) rather than pretend a text was sent, and
 *    never logs the code.
 */
export interface SmsSender {
  readonly name: string;
  sendOtpSms(phoneNumber: string, code: string): Promise<void>;
}

export class LoggingSmsSender implements SmsSender {
  readonly name = 'logging';

  constructor(
    private readonly logger: Logger,
    private readonly nodeEnv: 'development' | 'test' | 'production',
  ) {}

  async sendOtpSms(phoneNumber: string, code: string): Promise<void> {
    if (this.nodeEnv === 'production') {
      this.logger.warn('sms_otp_undeliverable', { reason: 'no_sms_provider' });
      throw new ServiceUnavailableError(
        "Phone verification isn't available right now. Please try again later.",
      );
    }
    this.logger.info('dev_sms_otp', {
      delivery: 'logged',
      phoneSuffix: phoneNumber.slice(-4),
      code,
    });
  }
}
