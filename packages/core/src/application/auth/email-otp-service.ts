import { InvalidOperationError } from '../../domain/errors.js';
import {
  assertCanResend,
  createEmailOtp,
  generateEmailOtpCode,
  normalizeEmailRecipient,
  recordFailedEmailOtpAttempt,
  verifyEmailOtpCode,
  WRONG_EMAIL_CODE_MESSAGE,
} from '../../domain/models/email-otp.js';
import { isUserPanel } from '../../domain/models/user-panel.js';

import type { UserPanel } from '../../domain/models/user-panel.js';
import type { EmailSender } from '../../domain/ports/email-sender.js';
import type { EmailOtpRepository, UserAccountRepository } from '../../domain/ports/repositories.js';
import type { ServiceDeps } from '../context.js';

/**
 * ─── Email OTP Service ───────────────────────────────────────────────────────
 *
 * Pre-session — there is no `ActorContext` yet at signup time, so unlike
 * every other Phase's services there is no `requireOrgAccess` gate here.
 * Abuse resistance is layered: the route applies the `OTP_SEND`/`OTP_VERIFY`
 * rate-limit classes (5/min, 10/min per v1's proven thresholds), and the
 * domain model enforces the 60s resend cooldown + 5-attempt lockout
 * independent of the HTTP-level limiter, matching v1's own defense-in-depth.
 */

export interface EmailOtpServiceDeps {
  emailOtp: EmailOtpRepository;
  users: UserAccountRepository;
  emailSender: EmailSender;
  /** Delivers codes to guest accounts; defaults to `emailSender`. */
  guestEmailSender?: EmailSender | undefined;
  config: ServiceDeps['config'];
  /** Local development only: guests get this code instead of a random one. */
  fixedGuestCode?: string | undefined;
}

/**
 * `panels` says whose account the code is for. An email can have an account in
 * more than one panel, so the caller passes the panel it is serving.
 */
export interface EmailOtpService {
  send(recipient: string, panels?: readonly UserPanel[]): Promise<void>;
  verify(recipient: string, code: string, panels?: readonly UserPanel[]): Promise<void>;
}

export function createEmailOtpService(deps: EmailOtpServiceDeps): EmailOtpService {
  const { emailOtp, users, emailSender, config, fixedGuestCode } = deps;
  const guestEmailSender = deps.guestEmailSender ?? emailSender;

  async function findAccount(email: string, panels?: readonly UserPanel[]) {
    const account = await users.getByEmail(email, panels);
    return account && { ...account, panel: isUserPanel(account.role) ? account.role : 'guest' };
  }

  async function send(recipient: string, panels?: readonly UserPanel[]): Promise<void> {
    const normalized = normalizeEmailRecipient(recipient);
    const account = await findAccount(normalized, panels);
    if (!account) throw new InvalidOperationError("We couldn't find an account to verify.");
    const code = (account.panel === 'guest' ? fixedGuestCode : undefined) ?? generateEmailOtpCode();
    const now = config.clock.now();
    const issuedOtp = createEmailOtp(
      normalized,
      code,
      config.emailOtpSecret,
      now,
      account.id,
      account.panel,
    );
    await emailOtp.updateAtomically(normalized, account.panel, (existing) => {
      assertCanResend(existing, config.clock.now());
      return {
        next: issuedOtp,
        result: undefined,
      };
    });
    // Provider calls must never run inside a retryable transaction.
    try {
      const sender = account.panel === 'guest' ? guestEmailSender : emailSender;
      await sender.sendOtpEmail(normalized, code);
    } catch (error) {
      // Do not strand the account behind an OTP that was never delivered. The
      // comparison prevents a late provider failure from deleting a newer code.
      await emailOtp.updateAtomically(normalized, account.panel, (current) => ({
        next: current?.codeHash === issuedOtp.codeHash ? null : current,
        result: undefined,
      }));
      throw error;
    }
  }

  async function verify(
    recipient: string,
    code: string,
    panels?: readonly UserPanel[],
  ): Promise<void> {
    const normalized = normalizeEmailRecipient(recipient);
    const account = await findAccount(normalized, panels);
    if (!account) throw new InvalidOperationError('Please request a new code for this email.');
    const failure = await emailOtp.updateAtomically<InvalidOperationError | null>(
      normalized,
      account.panel,
      (otp) => {
        if (!otp) {
          throw new InvalidOperationError('Please request a new code for this email.');
        }
        const now = config.clock.now();
        try {
          // Re-evaluate time on every transaction retry, not just request arrival.
          verifyEmailOtpCode(otp, code, config.emailOtpSecret, now);
        } catch (error) {
          if (!(error instanceof InvalidOperationError)) throw error;
          return {
            next:
              error.message === WRONG_EMAIL_CODE_MESSAGE ? recordFailedEmailOtpAttempt(otp) : otp,
            result: error,
          };
        }
        return { next: null, result: null, verifyAccountAt: now.toISOString() };
      },
    );
    // Throw only after the failed-attempt increment has committed.
    if (failure) throw failure;
  }

  return { send, verify };
}
