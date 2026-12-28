import { isApiClientError } from '@c1rcle/api-client';

/**
 * ─── Sign-in, registration and password errors, in words a partner can use ──
 * These screens talk to three systems that each fail in their own language:
 * our gateway, Firebase phone verification, and the request schemas that run in
 * the browser. Shown raw, a schema failure is a block of JSON and a Firebase one
 * reads `Firebase: Error (auth/...)`.
 */

const NOT_RESPONDING = 'The service is not responding right now. Please try again in a minute.';
const TIMEOUT = 'The server is taking too long to respond. Please try again.';
const PHONE_UNAVAILABLE = 'Phone verification is not available right now. Please try again later.';
const SECURITY_CHECK_FAILED =
  'The security check did not pass. Please refresh the page and try again.';
const CODE_EXPIRED = 'This code has expired. Please request a new one.';
const INVALID_PHONE = 'Please enter a valid phone number.';

/** Something the person can put right themselves. */
const FIREBASE_USER_ERRORS: Readonly<Record<string, string>> = {
  'auth/invalid-phone-number': INVALID_PHONE,
  'auth/missing-phone-number': INVALID_PHONE,
  'auth/invalid-verification-code': 'That code is not correct. Please check it and try again.',
  'auth/missing-verification-code': 'Enter the 6-digit code.',
  'auth/code-expired': CODE_EXPIRED,
  'auth/session-expired': CODE_EXPIRED,
  'auth/too-many-requests': 'Too many attempts. Please wait a while before trying again.',
  'auth/network-request-failed': 'Could not reach the server. Check your connection.',
};

/** Something only we can put right, so the code is shown for support to act on. */
const FIREBASE_SETUP_ERRORS: Readonly<Record<string, string>> = {
  'auth/operation-not-allowed':
    'We cannot send an SMS code to this number. Please use an Indian (+91) number.',
  'auth/captcha-check-failed': SECURITY_CHECK_FAILED,
  'auth/invalid-app-credential': SECURITY_CHECK_FAILED,
  'auth/missing-app-credential': SECURITY_CHECK_FAILED,
};

/** Refusals `verify-phone` reports as a machine code instead of a sentence. */
const PHONE_CHECK_REASONS: Readonly<Record<string, string>> = {
  missing_proof_token: CODE_EXPIRED,
  invalid_or_expired_token: CODE_EXPIRED,
  token_has_no_phone_claim: CODE_EXPIRED,
  phone_mismatch: 'This code was sent to a different number. Please request a new one.',
};

const FIELD_ERRORS: Readonly<Record<string, string>> = {
  email: 'Please enter a valid email address.',
  password: 'Password must be between 8 and 128 characters.',
  newPassword: 'Password must be between 8 and 128 characters.',
  displayName: 'Please enter your name.',
  phoneNumber: INVALID_PHONE,
  code: 'Enter the 6-digit code.',
};

/**
 * The field a request schema rejected, or null for any other error. Matched by
 * shape: the contracts package resolves its own copy of zod, so `instanceof`
 * would depend on how the two versions happen to be installed.
 */
export function invalidField(error: unknown): string | null {
  if (typeof error !== 'object' || error === null) return null;
  const { issues } = error as { issues?: unknown };
  if (!Array.isArray(issues)) return null;
  const first = issues[0] as { path?: readonly unknown[] } | undefined;
  const field = first?.path?.[0];
  return typeof field === 'string' ? field : null;
}

function firebaseCode(error: unknown): string | null {
  if (typeof error !== 'object' || error === null) return null;
  const { code } = error as { code?: unknown };
  return typeof code === 'string' && code.startsWith('auth/') ? code : null;
}

export function phoneCheckMessage(reason: string | null | undefined): string {
  if (!reason) return 'Phone verification failed. Please request a new code.';
  return PHONE_CHECK_REASONS[reason] ?? reason;
}

export function authErrorMessage(error: unknown, fallback: string): string {
  const field = invalidField(error);
  if (field !== null) return FIELD_ERRORS[field] ?? fallback;

  const code = firebaseCode(error);
  if (code !== null) {
    return (
      FIREBASE_USER_ERRORS[code] ?? `${FIREBASE_SETUP_ERRORS[code] ?? PHONE_UNAVAILABLE} (${code})`
    );
  }

  if (isApiClientError(error)) {
    if (error.status === 429) return 'Too many attempts. Please wait a minute and try again.';
    if (error.code === 'timeout') return TIMEOUT;
    if (error.code === 'parse' || error.message.startsWith('Request failed with status')) {
      return NOT_RESPONDING;
    }
    if (error.message === 'CSRF check failed.') {
      return 'Your session has expired. Please refresh the page and try again.';
    }
    const fieldMessage = Object.values(error.fieldErrors ?? {})[0]?.[0];
    return fieldMessage ?? (error.message || fallback);
  }

  if (error instanceof Error) {
    // `login()` collapses every credential failure into this one constant.
    if (error.message === 'Authentication failed') {
      return 'The email or password is incorrect. Please check them and try again.';
    }
    return error.message || fallback;
  }
  return fallback;
}
