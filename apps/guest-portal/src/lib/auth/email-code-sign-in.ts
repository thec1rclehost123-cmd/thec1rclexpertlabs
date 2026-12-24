import { createApiClient, isApiClientError } from '@c1rcle/api-client';
import { setSession } from '@c1rcle/auth';
import {
  authBridgeResponseSchema,
  otpAckResponseSchema,
  otpSendRequestSchema,
  otpVerifyRequestSchema,
} from '@c1rcle/contracts';

function client() {
  return createApiClient({ baseUrl: window.location.origin });
}

/** Resolves the same way whether or not the address has an account. */
export async function sendSignInCode(email: string): Promise<void> {
  await client().post({
    path: '/api/auth/email-otp/send',
    body: otpSendRequestSchema.parse({ email }),
    schema: otpAckResponseSchema,
  });
}

export async function signInWithEmailCode(email: string, code: string): Promise<void> {
  const response = await client().post({
    path: '/api/auth/email-otp/sign-in',
    body: otpVerifyRequestSchema.parse({ email, code }),
    schema: authBridgeResponseSchema,
  });
  setSession({ user: response.user }, response.accessToken ?? null, response.expiresAt);
}

export function describeEmailCodeError(error: unknown, action: 'send' | 'sign-in'): string {
  if (isApiClientError(error)) {
    if (error.status === 429) return 'Too many attempts. Please wait a minute and try again.';
    if (error.code === 'parse' || (error.status !== undefined && error.status >= 500)) {
      return 'Sign-in is temporarily unavailable. Please try again shortly.';
    }
    if (error.status === undefined) {
      return 'We could not reach sign-in. Check your connection and try again.';
    }
  }
  return action === 'send'
    ? 'We could not send a code. Check your email address and try again.'
    : 'That code is incorrect or has expired. Check it, or send a new one.';
}
