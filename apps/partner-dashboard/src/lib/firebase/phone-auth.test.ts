import { beforeEach, describe, expect, it, vi } from 'vitest';

import { confirmPhoneOtp, sendPhoneOtp } from './phone-auth';

const mocks = vi.hoisted(() => ({ signIn: vi.fn(), rendered: new WeakSet<object>() }));

vi.mock('@c1rcle/config', () => ({
  getClientEnv: () => ({
    NEXT_PUBLIC_ENVIRONMENT: 'production',
    NEXT_PUBLIC_FIREBASE_API_KEY: 'key',
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: 'example.invalid',
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: 'project',
  }),
}));
vi.mock('firebase/app', () => ({
  getApp: () => ({}),
  getApps: () => [],
  initializeApp: () => ({}),
}));
/** Mirrors the two Firebase/reCAPTCHA rules that matter for an invisible widget. */
vi.mock('firebase/auth', () => ({
  getAuth: () => ({ settings: {} }),
  signOut: () => Promise.resolve(),
  signInWithPhoneNumber: async (
    _auth: unknown,
    _phone: string,
    verifier: { render: () => void },
  ) => {
    verifier.render();
    return (await mocks.signIn()) as unknown;
  },
  RecaptchaVerifier: class {
    private readonly container: Element | null;
    private destroyed = false;
    constructor(_auth: unknown, container: string | Element) {
      this.container =
        typeof container === 'string' ? document.getElementById(container) : container;
    }
    render() {
      if (!this.container) throw new Error('auth/argument-error');
      if (mocks.rendered.has(this.container)) {
        throw new Error('reCAPTCHA has already been rendered in this element');
      }
      mocks.rendered.add(this.container);
    }
    // Firebase does not empty the element of an invisible widget here.
    clear() {
      if (this.destroyed) throw new Error('auth/internal-error');
      this.destroyed = true;
    }
  },
}));

describe('phone verification reCAPTCHA', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="recaptcha"></div>';
    mocks.signIn.mockReset();
  });

  it('can send another code after the first one', async () => {
    mocks.signIn.mockResolvedValue('confirmation');
    await expect(sendPhoneOtp('+919876543210', 'recaptcha')).resolves.toBe('confirmation');
    await expect(sendPhoneOtp('+919876543210', 'recaptcha')).resolves.toBe('confirmation');
    expect(document.getElementById('recaptcha')?.childElementCount).toBe(1);
  });

  it('can try again after a failed attempt', async () => {
    mocks.signIn.mockRejectedValueOnce(new Error('first attempt failed'));
    mocks.signIn.mockResolvedValue('confirmation');
    await expect(sendPhoneOtp('+919876543210', 'recaptcha')).rejects.toThrow(
      'first attempt failed',
    );
    expect(document.getElementById('recaptcha')?.childElementCount).toBe(0);
    await expect(sendPhoneOtp('+919876543210', 'recaptcha')).resolves.toBe('confirmation');
  });

  it('can start over with a different number once a code was confirmed', async () => {
    mocks.signIn.mockResolvedValue({
      confirm: () => Promise.resolve({ user: { getIdToken: () => Promise.resolve('token') } }),
    });
    const confirmation = await sendPhoneOtp('+919876543210', 'recaptcha');
    await expect(confirmPhoneOtp(confirmation, '123456')).resolves.toBe('token');
    await expect(sendPhoneOtp('+919876543211', 'recaptcha')).resolves.toBeDefined();
  });
});
