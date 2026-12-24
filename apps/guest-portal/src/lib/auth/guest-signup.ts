import { z } from 'zod';

import { createApiClient, isApiClientError } from '@c1rcle/api-client';
import { setSession } from '@c1rcle/auth';
import { authBridgeResponseSchema, otpAckResponseSchema } from '@c1rcle/contracts';

import {
  phoneAuthErrorMessage,
  requestPhoneCode,
  type PhoneConfirmation,
} from '@/features/onboarding/phone';
import { normalizePhoneNumber } from '@/features/onboarding/phone-number';

/** A guest registers with both; the one-time code goes to the mobile number. */
export interface SignupContact {
  readonly email: string;
  readonly phoneNumber: string;
}
export type SignupField = keyof SignupContact;

/** Returns null when the entry is not a usable email address. */
export function parseSignupEmail(input: string): string | null {
  const email = z.email().safeParse(input.trim());
  return email.success ? email.data : null;
}

/** Returns null when the entry is not a usable mobile number. */
export function parseSignupPhone(input: string): string | null {
  const phoneNumber = normalizePhoneNumber(input);
  // A missing country code or too few digits must not reach the SMS sender.
  const valid = phoneNumber.startsWith('+91')
    ? /^\+91[6-9]\d{9}$/.test(phoneNumber)
    : /^\+[1-9]\d{7,14}$/.test(phoneNumber);
  return valid ? phoneNumber : null;
}

function client() {
  return createApiClient({ baseUrl: window.location.origin });
}

/**
 * Texts a code through Firebase, once both contacts are known to be free.
 * The page must hold an element with the id `guest-phone-challenge`.
 */
export async function sendSignupCode(contact: SignupContact): Promise<PhoneConfirmation> {
  await client().post({
    path: '/api/auth/guest-signup/check',
    body: contact,
    schema: otpAckResponseSchema,
  });
  return requestPhoneCode(contact.phoneNumber);
}

/** `proofToken` is what Firebase returns once the texted code matches. */
export async function createGuestAccount(
  contact: SignupContact,
  displayName: string,
  proofToken: string,
): Promise<void> {
  const response = await client().post({
    path: '/api/auth/guest-signup/verify',
    body: { ...contact, displayName, proofToken },
    schema: authBridgeResponseSchema,
  });
  setSession({ user: response.user }, response.accessToken ?? null, response.expiresAt);
}

/** The contact that already belongs to an account, when that is why sign-up was refused. */
export function takenSignupField(error: unknown): SignupField | null {
  if (!isApiClientError(error) || error.status !== 409) return null;
  return error.fieldErrors?.['email'] ? 'email' : 'phoneNumber';
}

export function describeSignupError(error: unknown, action: 'send' | 'create'): string {
  const taken = takenSignupField(error);
  if (taken) {
    const contactName = taken === 'email' ? 'email address' : 'mobile number';
    return `This ${contactName} already has an account. Sign in instead.`;
  }
  if (isApiClientError(error)) {
    if (error.status === 429) return 'Too many attempts. Please wait a minute and try again.';
    if (error.code === 'parse' || (error.status !== undefined && error.status >= 500)) {
      return 'Sign-up is temporarily unavailable. Please try again shortly.';
    }
    if (error.status === undefined) {
      return 'We could not reach sign-up. Check your connection and try again.';
    }
    return action === 'send'
      ? 'We could not send a code. Check your details and try again.'
      : 'Your mobile number could not be verified. Send a new code and try again.';
  }
  return phoneAuthErrorMessage(error, action === 'send' ? 'send' : 'verify');
}
