/* eslint-disable */
import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  RecaptchaVerifier,
  getAuth,
  signInWithPhoneNumber,
  signOut,
  type Auth,
  type ConfirmationResult,
} from 'firebase/auth';

import { getClientEnv } from '@c1rcle/config';

import { isTestPhoneNumber } from './phone-auth-rules';

import type { FirebaseApp } from 'firebase/app';

const getFirebaseApp = (): FirebaseApp => {
  const env = getClientEnv();
  if (
    !env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    !env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ||
    !env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
  ) {
    throw new Error('Phone verification is not configured for this environment.');
  }
  return getApps().length > 0
    ? getApp()
    : initializeApp({
        apiKey: env.NEXT_PUBLIC_FIREBASE_API_KEY,
        authDomain: env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
        projectId: env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      });
};

export function getTestingBypassEnabled(): boolean {
  return getClientEnv().NEXT_PUBLIC_ENVIRONMENT !== 'production';
}

let verifier: RecaptchaVerifier | null = null;
/** The container the live widget was rendered into, so it can be taken out again. */
let verifierContainer: string | null = null;

/**
 * Skip reCAPTCHA only for the configured test number outside production.
 * Firebase refuses every real number while app verification is disabled, so
 * real numbers on staging must still go through reCAPTCHA and a real SMS.
 */
function phoneAuth(phoneE164: string): Auth {
  const auth = getAuth(getFirebaseApp());
  auth.settings.appVerificationDisabledForTesting =
    getTestingBypassEnabled() &&
    isTestPhoneNumber(phoneE164, getClientEnv().NEXT_PUBLIC_FIREBASE_TEST_PHONE);
  return auth;
}

function resetVerifier(): void {
  try {
    verifier?.clear();
  } catch {
    // A verifier whose element is already gone throws on clear; nothing to release.
  }
  verifier = null;
  // Take the widget element out as well, so no stale reCAPTCHA stays in the page.
  if (verifierContainer !== null) {
    document.getElementById(verifierContainer)?.replaceChildren();
  }
  verifierContainer = null;
}

/**
 * An invisible reCAPTCHA renders straight into the element it is given, and
 * `RecaptchaVerifier.clear()` does not release that element: rendering into it
 * again fails with "reCAPTCHA has already been rendered in this element". Each
 * attempt therefore gets a fresh child of the anchor.
 */
function freshRecaptchaElement(containerId: string): HTMLElement {
  const anchor = document.getElementById(containerId);
  if (!anchor) {
    throw new Error('Phone verification could not start. Please refresh the page and try again.');
  }
  anchor.replaceChildren();
  const element = document.createElement('div');
  anchor.appendChild(element);
  return element;
}

export async function sendPhoneOtp(
  phoneE164: string,
  recaptchaContainerId: string,
): Promise<ConfirmationResult> {
  const auth = phoneAuth(phoneE164);
  resetVerifier();
  verifier = new RecaptchaVerifier(auth, freshRecaptchaElement(recaptchaContainerId), {
    size: 'invisible',
  });
  verifierContainer = recaptchaContainerId;
  try {
    return await signInWithPhoneNumber(auth, phoneE164, verifier);
  } catch (error) {
    resetVerifier();
    throw error;
  }
}

export async function confirmPhoneOtp(
  confirmation: ConfirmationResult,
  code: string,
): Promise<string> {
  const credential = await confirmation.confirm(code);
  const token = await credential.user.getIdToken();
  resetVerifier();
  await signOut(getAuth(getFirebaseApp()));
  return token;
}
