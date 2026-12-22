import { z } from 'zod';

import { createApiClient, isApiClientError } from '@c1rcle/api-client';
import { setSession } from '@c1rcle/auth';
import {
  loginRequestSchema,
  otpAckResponseSchema,
  otpSendRequestSchema,
  otpVerifyRequestSchema,
  signupRequestSchema,
  userSchema,
} from '@c1rcle/contracts';

import { csrfHeaders } from '@/lib/bff/csrf';

/**
 * Browser calls to this app's auth BFF (`/api/auth/*`). The BFF strips the
 * gateway bearer token, so the session lives only in the httpOnly cookie and
 * the in-memory store gets the user + expiry.
 */
const guestSessionSchema = z.object({
  user: userSchema,
  expiresAt: z.number().int().positive(),
});

function client() {
  return createApiClient({ baseUrl: window.location.origin });
}

export async function loginWithEmail(email: string, password: string): Promise<void> {
  const response = await client().post({
    path: '/api/auth/login',
    body: loginRequestSchema.parse({ email, password }),
    schema: guestSessionSchema,
  });
  setSession({ user: response.user }, null, response.expiresAt);
}

export async function signupWithEmail(input: {
  displayName: string;
  email: string;
  password: string;
}): Promise<void> {
  const response = await client().post({
    path: '/api/auth/signup',
    body: signupRequestSchema.parse(input),
    schema: guestSessionSchema,
  });
  setSession({ user: response.user }, null, response.expiresAt);
}

export async function sendEmailCode(email: string): Promise<void> {
  await client().post({
    path: '/api/auth/otp/send',
    body: otpSendRequestSchema.parse({ email }),
    schema: otpAckResponseSchema,
    headers: csrfHeaders(),
  });
}

export async function verifyEmailCode(email: string, code: string): Promise<void> {
  await client().post({
    path: '/api/auth/otp/verify',
    body: otpVerifyRequestSchema.parse({ email, code }),
    schema: otpAckResponseSchema,
    headers: csrfHeaders(),
  });
}

/** Full-page navigation, so server components read the new session cookie. */
export function navigateTo(url: string): void {
  window.location.assign(url);
}

/** Returns Google's consent URL; throws when Google sign-in is not configured. */
export async function startGoogleSignIn(next: string): Promise<string> {
  const body = await client().post({
    path: '/api/auth/google',
    body: { next },
    schema: z.object({ url: z.string() }),
  });
  if (new URL(body.url).origin !== 'https://accounts.google.com') {
    throw new Error('Google sign-in unavailable');
  }
  return body.url;
}

/** Maps any auth failure to a short message that never reveals whether an account exists. */
export function describeAuthError(error: unknown, action: 'login' | 'signup' | 'verify'): string {
  if (isApiClientError(error)) {
    if (error.status === 429) return 'Too many attempts. Wait a moment and try again.';
    if (error.status === undefined) {
      return 'We could not reach the server. Check your connection and try again.';
    }
    if (error.status >= 500) return 'Sign-in is temporarily unavailable. Try again shortly.';
    if (action === 'signup' && error.status === 409) {
      return 'This email is already registered. Sign in instead.';
    }
  } else if (error instanceof TypeError) {
    return 'We could not reach the server. Check your connection and try again.';
  }
  if (action === 'login') return 'Incorrect email or password.';
  if (action === 'verify') return 'Invalid or expired code.';
  return 'We could not create your account. Check your details and try again.';
}
