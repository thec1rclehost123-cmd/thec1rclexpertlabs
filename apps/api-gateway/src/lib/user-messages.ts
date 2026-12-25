import { InternalCheckError, InternalConflictError } from '@c1rcle/core/domain';

import type { FastifyRequest } from 'fastify';

/**
 * ─── Messages people read ───────────────────────────────────────────────────
 * The web and mobile apps show the API's `message` text as it arrives, so every
 * text here says what happened and what to do next, in plain English. Technical
 * detail belongs in the logs.
 */
export const SERVER_ERROR_MESSAGE =
  'Something went wrong on our side. Please try again in a few minutes.';
export const NOT_FOUND_MESSAGE =
  "We couldn't find what you're looking for. It may have been removed, or you may not have access to it.";
export const SIGN_IN_MESSAGE = 'Please sign in to continue.';
export const NO_PERMISSION_MESSAGE = "You don't have permission to do this.";
export const VALIDATION_MESSAGE = 'Please check the details you entered and try again.';
export const TOO_MANY_REQUESTS_MESSAGE =
  "You're doing that too often. Please wait a minute and try again.";
export const WRONG_ORGANIZATION_MESSAGE =
  'This belongs to a different organization. Please switch to the right one and try again.';
export const ACCOUNT_UNAVAILABLE_MESSAGE =
  "We couldn't open your account right now. Please try again in a few minutes.";
export const ACCOUNT_BLOCKED_MESSAGE =
  'Your account has been blocked. Please contact support for help.';
export const INVALID_CODE_MESSAGE =
  'This code is wrong or has expired. Please check it or request a new one.';

/**
 * The text to send for a caught error. Domain errors carry a `userMessage`;
 * when an internal check failed, its technical detail is logged here because
 * the reply no longer contains it.
 */
export function userMessageOf(request: FastifyRequest, error: unknown, fallback: string): string {
  if (error instanceof InternalCheckError || error instanceof InternalConflictError) {
    request.log.warn({ code: error.code, detail: error.message }, 'internal_check_failed');
  }
  const known = error as { userMessage?: unknown; message?: unknown } | null | undefined;
  if (typeof known?.userMessage === 'string') return known.userMessage;
  return typeof known?.message === 'string' ? known.message : fallback;
}

/** For errors the web framework raises itself (unreadable JSON, oversized upload, …). */
export function requestErrorMessage(status: number): string {
  if (status >= 500) return SERVER_ERROR_MESSAGE;
  switch (status) {
    case 401:
      return SIGN_IN_MESSAGE;
    case 403:
      return NO_PERMISSION_MESSAGE;
    case 404:
      return NOT_FOUND_MESSAGE;
    case 413:
      return 'This is too large to send. Please use a smaller file or less text.';
    case 415:
      return "This type of file or data isn't supported.";
    case 429:
      return TOO_MANY_REQUESTS_MESSAGE;
    default:
      return "We couldn't read the details you sent. Please check them and try again.";
  }
}

/** Better Auth's own error codes, in words a person signing in can act on. */
const AUTH_MESSAGES: Readonly<Record<string, string>> = {
  ACCOUNT_NOT_FOUND: "We couldn't find a password for this account. Please use Forgot password.",
  CREDENTIAL_ACCOUNT_NOT_FOUND:
    "This account doesn't have a password yet. Please use Forgot password to create one.",
  INVALID_EMAIL: 'Please enter a valid email address, like name@example.com.',
  INVALID_PASSWORD: 'Your current password is incorrect. Please try again.',
  INVALID_TOKEN: 'This link is not valid or has expired. Please request a new one.',
  PASSWORD_TOO_LONG: 'This password is too long. Please use a shorter one.',
  PASSWORD_TOO_SHORT: 'This password is too short. Please use a longer one.',
  SESSION_EXPIRED: 'You have been signed out. Please sign in again.',
  SESSION_NOT_FRESH: 'For your safety, please sign in again to do this.',
  TOKEN_EXPIRED: 'This link has expired. Please request a new one.',
};

/** Friendly text for a Better Auth error code, or `undefined` when there is none. */
export function authMessageForCode(code: unknown): string | undefined {
  return typeof code === 'string' ? AUTH_MESSAGES[code] : undefined;
}
