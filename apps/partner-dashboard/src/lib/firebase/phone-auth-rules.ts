/**
 * Pure rules for the Firebase phone step, kept apart from `phone-auth.ts` so
 * they can be tested without loading the Firebase SDK.
 */

const SMS_BLOCKED_MESSAGE = 'We cannot send an SMS code to this number. Please use an Indian (+91) number.';
const RECAPTCHA_FAILED_MESSAGE =
  'The security check did not pass. Please refresh the page and try again.';

const ERROR_MESSAGES: Record<string, string> = {
  // Returned when the SMS region policy blocks the number's country.
  'auth/operation-not-allowed': SMS_BLOCKED_MESSAGE,
  'auth/captcha-check-failed': RECAPTCHA_FAILED_MESSAGE,
  'auth/invalid-app-credential': RECAPTCHA_FAILED_MESSAGE,
  'auth/missing-app-credential': RECAPTCHA_FAILED_MESSAGE,
};

/** A readable message for a Firebase phone-auth error, or null when it has no mapping. */
export function describePhoneAuthError(error: unknown): string | null {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? error.code
      : undefined;
  return typeof code === 'string' ? (ERROR_MESSAGES[code] ?? null) : null;
}

/**
 * Whether `phoneE164` is the configured Firebase test number. Only that number
 * may skip reCAPTCHA: with app verification disabled, Firebase refuses every
 * real number, so the bypass must never apply to them.
 */
export function isTestPhoneNumber(phoneE164: string, testPhone: string | undefined): boolean {
  if (!testPhone) return false;
  const digits = (value: string) => value.replace(/\D/g, '');
  return digits(phoneE164) !== '' && digits(phoneE164) === digits(testPhone);
}
