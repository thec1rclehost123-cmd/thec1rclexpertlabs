import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { confirmPhoneOtp, sendPhoneOtp } from './phone-auth';

const firebase = vi.hoisted(() => {
  const renderedElements = new Set<HTMLElement>();
  const verifiers: { element: HTMLElement; clear: ReturnType<typeof vi.fn> }[] = [];
  return {
    renderedElements,
    verifiers,
    signInWithPhoneNumber: vi.fn(),
    // Mirrors grecaptcha: an element stays "rendered" even after clear().
    RecaptchaVerifier: vi.fn(function (this: unknown, _auth: unknown, element: HTMLElement) {
      if (renderedElements.has(element)) {
        throw new Error('reCAPTCHA has already been rendered in this element');
      }
      renderedElements.add(element);
      const verifier = { element, clear: vi.fn() };
      verifiers.push(verifier);
      return verifier;
    }),
  };
});

vi.mock('firebase/app', () => ({
  getApps: () => [{}],
  getApp: () => ({}),
  initializeApp: vi.fn(),
}));

vi.mock('firebase/auth', () => ({
  RecaptchaVerifier: firebase.RecaptchaVerifier,
  getAuth: () => ({ settings: {} }),
  signInWithPhoneNumber: firebase.signInWithPhoneNumber,
  signOut: vi.fn(),
}));

vi.mock('@c1rcle/config', () => ({
  getClientEnv: () => ({
    NEXT_PUBLIC_FIREBASE_API_KEY: 'key',
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: 'auth.test',
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: 'project',
    NEXT_PUBLIC_ENVIRONMENT: 'development',
  }),
}));

const CONTAINER_ID = 'phone-verify-recaptcha';

describe('sendPhoneOtp', () => {
  beforeEach(() => {
    document.body.innerHTML = `<div id="${CONTAINER_ID}"></div>`;
    firebase.renderedElements.clear();
    firebase.verifiers.length = 0;
    firebase.signInWithPhoneNumber.mockReset();
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('can retry after a failed send without rendering into the same element', async () => {
    firebase.signInWithPhoneNumber
      .mockRejectedValueOnce(new Error('network down'))
      .mockResolvedValueOnce({ confirm: vi.fn() });

    await expect(sendPhoneOtp('+919876543210', CONTAINER_ID)).rejects.toThrow('network down');
    // The failed attempt's reCAPTCHA is taken out of the page before the next one.
    expect(document.getElementById(CONTAINER_ID)?.children).toHaveLength(0);
    await expect(sendPhoneOtp('+919876543210', CONTAINER_ID)).resolves.toBeDefined();

    const first = firebase.verifiers[0]!;
    const second = firebase.verifiers[1]!;
    expect(first.element).not.toBe(second.element);
    expect(first.clear).toHaveBeenCalled();
    const anchor = document.getElementById(CONTAINER_ID);
    expect(anchor?.children).toHaveLength(1);
    expect(anchor?.firstElementChild).toBe(second.element);
  });

  it('can resend after a successful send', async () => {
    firebase.signInWithPhoneNumber.mockResolvedValue({ confirm: vi.fn() });

    await sendPhoneOtp('+919876543210', CONTAINER_ID);
    await expect(sendPhoneOtp('+919876543210', CONTAINER_ID)).resolves.toBeDefined();

    expect(firebase.verifiers[0]!.clear).toHaveBeenCalled();
    expect(firebase.verifiers).toHaveLength(2);
  });

  it('can start over with a different number once a code was confirmed', async () => {
    firebase.signInWithPhoneNumber.mockResolvedValue({
      confirm: () => Promise.resolve({ user: { getIdToken: () => Promise.resolve('token') } }),
    });

    const confirmation = await sendPhoneOtp('+919876543210', CONTAINER_ID);
    await expect(confirmPhoneOtp(confirmation, '123456')).resolves.toBe('token');
    await expect(sendPhoneOtp('+919876543211', CONTAINER_ID)).resolves.toBeDefined();
  });

  it('fails with a readable message when the anchor element is missing', async () => {
    document.body.innerHTML = '';
    await expect(sendPhoneOtp('+919876543210', CONTAINER_ID)).rejects.toThrow(/refresh the page/);
  });
});
