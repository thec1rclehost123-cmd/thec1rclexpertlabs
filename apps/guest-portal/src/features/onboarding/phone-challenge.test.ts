import { afterEach, expect, it, vi } from 'vitest';

import { requestPhoneCode } from './phone';

const containers: HTMLElement[] = [];
const signIn = vi.hoisted(() => vi.fn());
vi.mock('firebase/app', () => ({ getApp: vi.fn(), getApps: () => [], initializeApp: vi.fn() }));
vi.mock('firebase/auth', () => ({
  getAuth: () => ({ settings: {} }),
  RecaptchaVerifier: class {
    constructor(_auth: unknown, container: HTMLElement) {
      containers.push(container);
    }
    clear() {
      // The real invisible widget leaves its element behind too.
    }
  },
  signInWithPhoneNumber: signIn,
  signOut: vi.fn(),
}));
vi.mock('@c1rcle/config', () => ({
  getClientEnv: () => ({
    NEXT_PUBLIC_FIREBASE_API_KEY: 'k',
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: 'd',
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: 'p',
  }),
}));

afterEach(() => {
  document.body.replaceChildren();
});

it('gives reCAPTCHA a new element for every code, so a resend works', async () => {
  document.body.innerHTML = '<div id="guest-phone-challenge"></div>';
  await requestPhoneCode('+919876543210');
  await requestPhoneCode('+919876543210');
  expect(signIn).toHaveBeenCalledTimes(2);
  expect(containers).toHaveLength(2);
  expect(containers[0]).not.toBe(containers[1]);
  expect(document.getElementById('guest-phone-challenge')?.children).toHaveLength(1);
  expect(containers[1]?.isConnected).toBe(true);
});
