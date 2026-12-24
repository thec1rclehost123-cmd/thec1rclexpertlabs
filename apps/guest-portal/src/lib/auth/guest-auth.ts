import { z } from 'zod';

import { createApiClient, isApiClientError } from '@c1rcle/api-client';
import { clearSession, setSession } from '@c1rcle/auth';
import {
  emailOtpSendRequestSchema,
  emailOtpSignInRequestSchema,
  guestSignupOtpSendRequestSchema,
  guestSignupRequestSchema,
  noContentSchema,
  otpAckResponseSchema,
  phoneOtpSendRequestSchema,
  phoneOtpVerifyRequestSchema,
  userSchema,
  type GuestSignupOtpSendRequest,
  type GuestSignupRequest,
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

export type GuestUser = z.infer<typeof userSchema>;

/** Passwordless login: emails a code to an existing account (generic ack either way). */
export async function sendLoginCode(email: string): Promise<void> {
  await client().post({
    path: '/api/auth/email-otp/send',
    body: emailOtpSendRequestSchema.parse({ email }),
    schema: otpAckResponseSchema,
  });
}

export async function loginWithEmailCode(email: string, code: string): Promise<GuestUser> {
  const response = await client().post({
    path: '/api/auth/email-otp/sign-in',
    body: emailOtpSignInRequestSchema.parse({ email, code }),
    schema: guestSessionSchema,
  });
  setSession({ user: response.user }, null, response.expiresAt);
  return response.user;
}

/** Phone login for guests with a verified number (generic ack either way). `phoneNumber` is E.164. */
export async function sendPhoneLoginCode(phoneNumber: string): Promise<void> {
  await client().post({
    path: '/api/auth/phone-otp/send',
    body: phoneOtpSendRequestSchema.parse({ phoneNumber }),
    schema: otpAckResponseSchema,
  });
}

export async function loginWithPhoneCode(phoneNumber: string, code: string): Promise<GuestUser> {
  const response = await client().post({
    path: '/api/auth/phone-otp/sign-in',
    body: phoneOtpVerifyRequestSchema.parse({ phoneNumber, code }),
    schema: guestSessionSchema,
  });
  setSession({ user: response.user }, null, response.expiresAt);
  return response.user;
}

/** One-time phone verification of the signed-in account. `phoneNumber` is E.164. */
export async function sendPhoneCode(phoneNumber: string): Promise<void> {
  await client().post({
    path: '/api/auth/phone/otp/send',
    body: phoneOtpSendRequestSchema.parse({ phoneNumber }),
    schema: otpAckResponseSchema,
    headers: csrfHeaders(),
  });
}

export async function verifyPhoneCode(phoneNumber: string, code: string): Promise<void> {
  const response = await client().post({
    path: '/api/auth/phone/otp/verify',
    body: phoneOtpVerifyRequestSchema.parse({ phoneNumber, code }),
    schema: guestSessionSchema,
    headers: csrfHeaders(),
  });
  setSession({ user: response.user }, null, response.expiresAt);
}

/**
 * Registration step A: sends a 6-digit code to the email or (E.164) phone the
 * guest chose to verify. 409 when that email / number already has an account.
 */
export async function sendSignupCode(input: GuestSignupOtpSendRequest): Promise<void> {
  await client().post({
    path: '/api/auth/guest/signup/otp/send',
    body: guestSignupOtpSendRequestSchema.parse(input),
    schema: otpAckResponseSchema,
  });
}

/** Registration step B: creates the guest account with the code and signs it in. */
export async function signupWithCode(input: GuestSignupRequest): Promise<GuestUser> {
  const response = await client().post({
    path: '/api/auth/guest/signup',
    body: guestSignupRequestSchema.parse(input),
    schema: guestSessionSchema,
  });
  setSession({ user: response.user }, null, response.expiresAt);
  return response.user;
}

/** Asks the server whether this browser has a live session. Throws when it cannot tell. */
export async function hasGuestSession(): Promise<boolean> {
  try {
    await client().get({ path: '/api/auth/session', schema: guestSessionSchema });
    return true;
  } catch (error) {
    if (isApiClientError(error) && error.status === 401) return false;
    throw error;
  }
}

/**
 * Ends the server session and expires its cookie. Throws when that could not
 * be done, so the UI never claims a sign-out that did not happen.
 */
export async function signOut(): Promise<void> {
  // The CSRF cookie is dropped when the browser closes but the session cookie
  // is not; reading the session issues a new CSRF token.
  if (Object.keys(csrfHeaders()).length === 0) {
    try {
      await client().get({ path: '/api/auth/session', schema: guestSessionSchema });
    } catch (error) {
      if (!isApiClientError(error) || error.status !== 401) throw error;
      // Already signed out; the BFF has expired the cookies.
      clearSession();
      return;
    }
  }
  await client().post({
    path: '/api/auth/logout',
    body: null,
    schema: noContentSchema,
    headers: csrfHeaders(),
  });
  clearSession();
}

/** Full-page navigation, so server components read the new session cookie. */
export function navigateTo(url: string): void {
  window.location.assign(url);
}

const SOCIAL_PROVIDER_ORIGINS = {
  google: 'https://accounts.google.com',
  apple: 'https://appleid.apple.com',
} as const;

async function startSocialSignIn(
  provider: keyof typeof SOCIAL_PROVIDER_ORIGINS,
  next: string,
): Promise<string> {
  const body = await client().post({
    path: `/api/auth/${provider}`,
    body: { next },
    schema: z.object({ url: z.string() }),
  });
  if (new URL(body.url).origin !== SOCIAL_PROVIDER_ORIGINS[provider]) {
    throw new Error(`${provider} sign-in unavailable`);
  }
  return body.url;
}

/** Returns Google's consent URL; throws when Google sign-in is not configured. */
export function startGoogleSignIn(next: string): Promise<string> {
  return startSocialSignIn('google', next);
}

/** Returns Apple's consent URL; throws when Apple sign-in is not configured. */
export function startAppleSignIn(next: string): Promise<string> {
  return startSocialSignIn('apple', next);
}

/** Maps any auth failure to a short message that never reveals whether an account exists. */
export function describeAuthError(error: unknown, action: 'verify' | 'phone'): string {
  if (isApiClientError(error)) {
    if (error.status === 429) return 'Too many attempts. Wait a moment and try again.';
    if (error.status === undefined) {
      return 'We could not reach the server. Check your connection and try again.';
    }
    if (action === 'phone' && error.status === 503) {
      return 'Phone verification is not available yet. Try again later.';
    }
    if (error.status >= 500) return 'Sign-in is temporarily unavailable. Try again shortly.';
    if (action === 'phone' && error.status === 409) {
      return 'This phone number is already linked to another account.';
    }
  } else if (error instanceof TypeError) {
    return 'We could not reach the server. Check your connection and try again.';
  }
  return 'Invalid or expired code.';
}

export type SignupField = 'name' | 'email' | 'phone' | 'code';

/** How the registration form should present a failed send / create call. */
export interface SignupErrorView {
  message: string;
  /** Show the message on the code input rather than the form. */
  onCode?: boolean;
  /** 409: the email or number already has an account. */
  signInInstead?: boolean;
  /** 503 on the phone path: SMS delivery is unavailable. */
  useEmailInstead?: boolean;
  fieldErrors?: Partial<Record<SignupField, string>>;
}

/** Gateway body field → registration form field. */
const SIGNUP_FIELDS: Record<string, SignupField> = {
  displayName: 'name',
  email: 'email',
  phoneNumber: 'phone',
  code: 'code',
};

const NETWORK_MESSAGE = 'We could not reach the server. Check your connection and try again.';

/**
 * Registration may name an existing account (the gateway answers 409 so the
 * form can offer "sign in instead"), unlike the login messages above.
 */
export function describeSignupError(
  error: unknown,
  stage: 'send' | 'create',
  method: 'email' | 'phone',
): SignupErrorView {
  if (!isApiClientError(error)) {
    return {
      message:
        error instanceof TypeError
          ? NETWORK_MESSAGE
          : 'We could not create your account. Check your details and try again.',
    };
  }
  const gatewayMessage = error.message.trim();
  switch (error.status) {
    case undefined:
      return { message: NETWORK_MESSAGE };
    case 400:
      return stage === 'create'
        ? { message: 'Invalid or expired code.', onCode: true }
        : { message: 'Check your details and try again.' };
    case 409:
      return {
        message:
          gatewayMessage ||
          (method === 'phone'
            ? 'This phone number is already linked to another account.'
            : 'Email already registered.'),
        signInInstead: true,
      };
    case 422: {
      const fieldErrors: Partial<Record<SignupField, string>> = {};
      for (const [key, messages] of Object.entries(error.fieldErrors ?? {})) {
        const field = SIGNUP_FIELDS[key.split('.').pop() ?? key];
        const first = messages[0];
        if (field !== undefined && first !== undefined) fieldErrors[field] = first;
      }
      return Object.keys(fieldErrors).length > 0
        ? { message: 'Check the highlighted fields.', fieldErrors }
        : { message: 'Check your details and try again.' };
    }
    case 429:
      return { message: 'Too many attempts. Try again shortly.' };
    // Email / SMS delivery is down: show the gateway's own message.
    case 503:
      return method === 'phone'
        ? {
            message:
              gatewayMessage || 'Text messages are not available right now. Use email instead.',
            useEmailInstead: true,
          }
        : {
            message:
              gatewayMessage || 'Email delivery is not available right now. Try again shortly.',
          };
    default:
      return error.status >= 500
        ? { message: 'We could not create your account right now. Try again shortly.' }
        : { message: 'We could not create your account. Check your details and try again.' };
  }
}
