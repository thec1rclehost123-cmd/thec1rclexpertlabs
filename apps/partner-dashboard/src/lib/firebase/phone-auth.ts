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
let widget: HTMLElement | null = null;

/**
 * `clear()` leaves an invisible widget in its element, and reCAPTCHA refuses to
 * render into the same element twice. Reusing one made every attempt after the
 * first fail, so each attempt gets its own element and takes it away afterwards.
 */
function disposeVerifier(): void {
  const previous = verifier;
  verifier = null;
  try {
    previous?.clear();
  } catch {
    // Already cleared: there is nothing left to release.
  }
  widget?.remove();
  widget = null;
}

function phoneAuth(): Auth {
  const auth = getAuth(getFirebaseApp());
  auth.settings.appVerificationDisabledForTesting = getTestingBypassEnabled();
  return auth;
}

export async function sendPhoneOtp(
  phoneE164: string,
  recaptchaContainerId: string,
): Promise<ConfirmationResult> {
  const auth = phoneAuth();
  disposeVerifier();
  const container = document.getElementById(recaptchaContainerId);
  if (!container) {
    throw new Error('Phone verification could not start. Please refresh the page and try again.');
  }
  widget = container.appendChild(document.createElement('div'));
  verifier = new RecaptchaVerifier(auth, widget, { size: 'invisible' });
  try {
    return await signInWithPhoneNumber(auth, phoneE164, verifier);
  } catch (error) {
    disposeVerifier();
    throw error;
  }
}

export async function confirmPhoneOtp(
  confirmation: ConfirmationResult,
  code: string,
): Promise<string> {
  const credential = await confirmation.confirm(code);
  const token = await credential.user.getIdToken();
  disposeVerifier();
  await signOut(getAuth(getFirebaseApp()));
  return token;
}
