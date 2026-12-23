import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';

/**
 * ─── Guest registration codes ───────────────────────────────────────────────
 * One-time 6-digit codes that prove an email or phone BEFORE a guest account
 * exists. Better Auth's email-OTP plugin runs with `disableSignUp` (so the
 * sign-in code can never create accounts) and its phone plugin only verifies
 * numbers for existing users, so registration keeps its own codes — stored in
 * Better Auth's verification table under a `guest-signup:` identifier that no
 * plugin reads.
 *
 * Stored as `HMAC(secret, identifier:code):attempts`, never in plain text.
 * A check consumes the row first (race-safe: two parallel guesses cannot both
 * use one attempt) and only puts it back, with one more attempt counted, when
 * the code is wrong.
 */

export const GUEST_SIGNUP_CODE_ATTEMPTS = 5;
export const GUEST_SIGNUP_EMAIL_CODE_TTL_SECONDS = 10 * 60;
export const GUEST_SIGNUP_PHONE_CODE_TTL_SECONDS = 5 * 60;

export type GuestSignupChannel = 'email' | 'phone';

interface VerificationRow {
  value: string;
  expiresAt: Date;
}

/** The slice of Better Auth's `internalAdapter` this store uses. */
export interface VerificationStore {
  createVerificationValue(data: {
    identifier: string;
    value: string;
    expiresAt: Date;
  }): Promise<unknown>;
  consumeVerificationValue(identifier: string): Promise<VerificationRow | null | undefined>;
  deleteVerificationByIdentifier(identifier: string): Promise<unknown>;
}

export type GuestSignupCodeCheck = 'valid' | 'invalid';

export class GuestSignupCodes {
  constructor(
    private readonly store: VerificationStore,
    private readonly secret: string,
    private readonly now: () => Date = () => new Date(),
  ) {}

  /** Issues a fresh code for `target`, replacing any earlier one. Returns the plain code to deliver. */
  async issue(channel: GuestSignupChannel, target: string): Promise<string> {
    const identifier = identifierFor(channel, target);
    const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
    const ttl =
      channel === 'email'
        ? GUEST_SIGNUP_EMAIL_CODE_TTL_SECONDS
        : GUEST_SIGNUP_PHONE_CODE_TTL_SECONDS;
    await this.store.deleteVerificationByIdentifier(identifier);
    await this.store.createVerificationValue({
      identifier,
      value: `${this.hash(identifier, code)}:0`,
      expiresAt: new Date(this.now().getTime() + ttl * 1000),
    });
    return code;
  }

  /** Drops an issued code (e.g. when it could not be delivered). */
  async revoke(channel: GuestSignupChannel, target: string): Promise<void> {
    await this.store.deleteVerificationByIdentifier(identifierFor(channel, target));
  }

  /** Checks and, on success, spends the code. Every failure is just `'invalid'`. */
  async check(
    channel: GuestSignupChannel,
    target: string,
    code: string,
  ): Promise<GuestSignupCodeCheck> {
    const identifier = identifierFor(channel, target);
    const row = await this.store.consumeVerificationValue(identifier);
    if (!row) return 'invalid';
    if (new Date(row.expiresAt).getTime() < this.now().getTime()) return 'invalid';
    const separator = row.value.lastIndexOf(':');
    const stored = row.value.slice(0, separator);
    const attempts = Number(row.value.slice(separator + 1));
    if (!Number.isSafeInteger(attempts) || attempts >= GUEST_SIGNUP_CODE_ATTEMPTS) return 'invalid';
    if (safeEqual(stored, this.hash(identifier, code))) return 'valid';
    if (attempts + 1 < GUEST_SIGNUP_CODE_ATTEMPTS) {
      await this.store.createVerificationValue({
        identifier,
        value: `${stored}:${attempts + 1}`,
        expiresAt: new Date(row.expiresAt),
      });
    }
    return 'invalid';
  }

  private hash(identifier: string, code: string): string {
    return createHmac('sha256', this.secret).update(`${identifier}:${code}`).digest('hex');
  }
}

function identifierFor(channel: GuestSignupChannel, target: string): string {
  return `guest-signup:${channel}:${channel === 'email' ? target.toLowerCase() : target}`;
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
