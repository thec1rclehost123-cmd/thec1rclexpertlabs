import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiClientError } from '@c1rcle/api-client';

import { loginFixture } from '../../features/auth/fixtures/login.fixture';

import { LoginPageClient } from './login-page-client';

import type * as GuestAuth from '../../lib/auth/guest-auth';

const { auth, search } = vi.hoisted(() => ({
  auth: {
    sendLoginCode: vi.fn(),
    loginWithEmailCode: vi.fn(),
    sendPhoneLoginCode: vi.fn(),
    loginWithPhoneCode: vi.fn(),
    sendSignupCode: vi.fn(),
    signupWithCode: vi.fn(),
    sendPhoneCode: vi.fn(),
    verifyPhoneCode: vi.fn(),
    startGoogleSignIn: vi.fn(),
    startAppleSignIn: vi.fn(),
    navigateTo: vi.fn(),
  },
  search: { value: '' },
}));

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(search.value),
}));

vi.mock('../../lib/auth/guest-auth', async (importOriginal) => {
  const actual = await importOriginal<typeof GuestAuth>();
  return { ...actual, ...auth };
});

const assign = auth.navigateTo;

beforeEach(() => {
  Object.values(auth).forEach((mock) => mock.mockReset());
  search.value = '';
});

afterEach(() => {
  vi.useRealTimers();
});

function apiError(status: number, message = 'x', fieldErrors?: Record<string, string[]>) {
  return new ApiClientError({
    code: status === 429 ? 'rate_limited' : status >= 500 ? 'server' : 'validation',
    status,
    message,
    requestId: undefined,
    fieldErrors,
  });
}

function fill(label: RegExp, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

function click(name: RegExp) {
  fireEvent.click(screen.getByRole('button', { name }));
}

function openEmailLogin() {
  click(/continue with email/i);
}

function openRegister() {
  click(/create an account/i);
}

/** Picks the method, fills its details and sends the code. */
async function sendRegistrationCode(method: 'email' | 'phone') {
  if (method === 'phone') {
    fireEvent.click(screen.getByRole('radio', { name: /mobile/i }));
    fill(/^name$/i, 'Aayush');
    fill(/mobile number/i, '98765 43210');
  } else {
    fill(/^name$/i, 'Aayush');
    fill(/email address/i, ' new@example.com ');
  }
  click(/^send code$/i);
  await screen.findByLabelText(/verification code/i);
}

const signedUpUser = { phoneVerified: false };

describe('LoginPage — sign-in methods', () => {
  it('offers Google, Apple, email, phone and guest access — no password form', () => {
    render(<LoginPageClient />);

    expect(screen.getByText(loginFixture.hero.tagline)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /continue with google/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /continue with apple/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /continue with email/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /explore as guest/i })).toHaveAttribute(
      'href',
      '/explore',
    );
    expect(screen.getByRole('button', { name: /continue with phone number/i })).toBeInTheDocument();
  });

  it('signs in with a texted code sent to the E.164 number', async () => {
    auth.sendPhoneLoginCode.mockResolvedValue(undefined);
    auth.loginWithPhoneCode.mockResolvedValue({ phoneVerified: true });
    render(<LoginPageClient />);

    click(/continue with phone number/i);
    fill(/mobile number/i, '98765 43210');
    click(/text me a code/i);

    await screen.findByLabelText(/verification code/i);
    fill(/verification code/i, '000000');
    expect(auth.sendPhoneLoginCode).toHaveBeenCalledWith('+919876543210');
    click(/^sign in$/i);

    await waitFor(() => {
      expect(assign).toHaveBeenCalledWith('/explore');
    });
    expect(auth.loginWithPhoneCode).toHaveBeenCalledWith('+919876543210', '000000');
  });

  it('goes straight to the email-code form — no password field anywhere', () => {
    render(<LoginPageClient />);

    openEmailLogin();
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/password/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /password/i })).not.toBeInTheDocument();
  });

  it('signs in with an emailed code, then returns to the safe next path', async () => {
    search.value = 'next=%2Fcheckout%2Fneon-nights';
    auth.sendLoginCode.mockResolvedValue(undefined);
    auth.loginWithEmailCode.mockResolvedValue({ phoneVerified: true });
    render(<LoginPageClient />);

    openEmailLogin();
    fill(/email address/i, ' guest@example.com ');
    click(/email me a code/i);

    expect(await screen.findByLabelText(/verification code/i)).toBeInTheDocument();
    expect(auth.sendLoginCode).toHaveBeenCalledWith('guest@example.com');
    expect(screen.getByRole('status')).toHaveTextContent(/if guest@example.com has an account/i);

    fill(/verification code/i, '654321');
    click(/^sign in$/i);

    await waitFor(() => {
      expect(assign).toHaveBeenCalledWith('/checkout/neon-nights');
    });
    expect(auth.loginWithEmailCode).toHaveBeenCalledWith('guest@example.com', '654321');
  });

  it('ignores an unsafe next path', async () => {
    search.value = 'next=https%3A%2F%2Fevil.example';
    auth.sendLoginCode.mockResolvedValue(undefined);
    auth.loginWithEmailCode.mockResolvedValue({ phoneVerified: true });
    render(<LoginPageClient />);

    openEmailLogin();
    fill(/email address/i, 'guest@example.com');
    click(/email me a code/i);
    await screen.findByLabelText(/verification code/i);
    fill(/verification code/i, '654321');
    click(/^sign in$/i);

    await waitFor(() => {
      expect(assign).toHaveBeenCalledWith('/explore');
    });
  });

  it('shows one generic message for a wrong sign-in code', async () => {
    auth.sendLoginCode.mockResolvedValue(undefined);
    auth.loginWithEmailCode.mockRejectedValue(apiError(400));
    render(<LoginPageClient />);

    openEmailLogin();
    fill(/email address/i, 'guest@example.com');
    click(/email me a code/i);
    await screen.findByLabelText(/verification code/i);
    fill(/verification code/i, '000000');
    click(/^sign in$/i);

    expect(await screen.findByRole('alert')).toHaveTextContent(/invalid or expired code/i);
    expect(assign).not.toHaveBeenCalled();
  });

  it('validates the email before calling the server', () => {
    render(<LoginPageClient />);

    openEmailLogin();
    fill(/email address/i, 'not-an-email');
    click(/email me a code/i);

    expect(screen.getByRole('alert')).toHaveTextContent(/valid email/i);
    expect(auth.sendLoginCode).not.toHaveBeenCalled();
  });

  it('accepts a pasted code with spaces and keeps six digits', async () => {
    auth.sendLoginCode.mockResolvedValue(undefined);
    render(<LoginPageClient />);

    openEmailLogin();
    fill(/email address/i, 'guest@example.com');
    click(/email me a code/i);
    const input = await screen.findByLabelText(/verification code/i);

    fill(/verification code/i, ' 123 456 7');
    expect(input).toHaveValue('123456');
    expect(input).toHaveAttribute('inputmode', 'numeric');
    expect(input).toHaveAttribute('autocomplete', 'one-time-code');
  });

  it('redirects to Google with the safe next path', async () => {
    auth.startGoogleSignIn.mockResolvedValueOnce('https://accounts.google.com/o/oauth2/auth?x=1');
    render(<LoginPageClient />);

    click(/continue with google/i);
    await waitFor(() => {
      expect(assign).toHaveBeenCalledWith('https://accounts.google.com/o/oauth2/auth?x=1');
    });
    expect(auth.startGoogleSignIn).toHaveBeenCalledWith('/explore');
  });

  it('reports when Google sign-in is unavailable', async () => {
    auth.startGoogleSignIn.mockRejectedValue(new Error('unavailable'));
    render(<LoginPageClient />);

    click(/continue with google/i);
    expect(await screen.findByRole('alert')).toHaveTextContent(/google sign-in is not available/i);
    expect(assign).not.toHaveBeenCalled();
  });

  it('redirects to Apple with the safe next path, once', async () => {
    search.value = 'next=%2Ftickets';
    auth.startAppleSignIn.mockResolvedValueOnce('https://appleid.apple.com/auth/authorize?x=1');
    render(<LoginPageClient />);

    click(/continue with apple/i);
    click(/connecting/i);
    await waitFor(() => {
      expect(assign).toHaveBeenCalledWith('https://appleid.apple.com/auth/authorize?x=1');
    });
    expect(auth.startAppleSignIn).toHaveBeenCalledTimes(1);
    expect(auth.startAppleSignIn).toHaveBeenCalledWith('/tickets');
    expect(auth.startGoogleSignIn).not.toHaveBeenCalled();
  });

  it('reports when Apple sign-in is unavailable', async () => {
    auth.startAppleSignIn.mockRejectedValue(new Error('unavailable'));
    render(<LoginPageClient />);

    click(/continue with apple/i);
    expect(await screen.findByRole('alert')).toHaveTextContent(/apple sign-in is not available/i);
    expect(screen.getByRole('button', { name: /continue with apple/i })).toBeEnabled();
  });

  it.each([
    ['google', /google sign-in was not completed/i],
    ['apple', /apple sign-in failed\. please try again/i],
  ])('explains a failed %s sign-in from ?reason=', (reason, message) => {
    search.value = `reason=${reason}`;
    render(<LoginPageClient />);
    expect(screen.getByRole('alert')).toHaveTextContent(message);
  });
});

describe('LoginPage — registration', () => {
  it('opens registration directly for ?mode=register, without password fields', () => {
    search.value = 'mode=register';
    render(<LoginPageClient />);

    expect(screen.getByLabelText(/^name$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /email/i })).toBeChecked();
    expect(screen.queryByLabelText(/mobile number/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/password/i)).not.toBeInTheDocument();
  });

  it('shows only the mobile number (no email field) on the mobile path', () => {
    render(<LoginPageClient />);

    openRegister();
    fireEvent.click(screen.getByRole('radio', { name: /mobile/i }));

    expect(screen.getByLabelText(/^name$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/mobile number/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/email address/i)).not.toBeInTheDocument();
  });

  it('registers with an email code and continues to the next path', async () => {
    search.value = 'next=%2Ftickets';
    auth.sendSignupCode.mockResolvedValue(undefined);
    auth.signupWithCode.mockResolvedValue(signedUpUser);
    render(<LoginPageClient />);

    openRegister();
    await sendRegistrationCode('email');

    expect(auth.sendSignupCode).toHaveBeenCalledWith({
      method: 'email',
      email: 'new@example.com',
    });
    expect(screen.getByRole('status')).toHaveTextContent(/code sent to new@example.com/i);
    expect(screen.getByRole('button', { name: /resend code in 60s/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /change email/i })).toBeInTheDocument();

    fill(/verification code/i, '123456');
    click(/^create account$/i);

    await waitFor(() => {
      expect(assign).toHaveBeenCalledWith('/tickets');
    });
    expect(auth.signupWithCode).toHaveBeenCalledWith({
      method: 'email',
      email: 'new@example.com',
      displayName: 'Aayush',
      code: '123456',
    });
  });

  it('registers with a mobile code in E.164 and never sends an email', async () => {
    auth.sendSignupCode.mockResolvedValue(undefined);
    auth.signupWithCode.mockResolvedValue({ phoneVerified: true });
    render(<LoginPageClient />);

    openRegister();
    expect(screen.queryByLabelText(/mobile number/i)).not.toBeInTheDocument();
    // An email typed on the email tab first must not leak into the mobile request.
    fill(/email address/i, 'typed-first@example.com');
    await sendRegistrationCode('phone');

    expect(auth.sendSignupCode).toHaveBeenCalledWith({
      method: 'phone',
      phoneNumber: '+919876543210',
    });
    expect(screen.getByRole('button', { name: /change number/i })).toBeInTheDocument();

    fill(/verification code/i, '222333');
    click(/^create account$/i);

    await waitFor(() => {
      expect(assign).toHaveBeenCalledWith('/explore');
    });
    expect(auth.signupWithCode).toHaveBeenCalledWith({
      method: 'phone',
      phoneNumber: '+919876543210',
      displayName: 'Aayush',
      code: '222333',
    });
    for (const [request] of [
      ...auth.sendSignupCode.mock.calls,
      ...auth.signupWithCode.mock.calls,
    ] as [object][]) {
      expect(request).not.toHaveProperty('email');
    }
  });

  it('uses the selected country code for the mobile number', async () => {
    auth.sendSignupCode.mockResolvedValue(undefined);
    render(<LoginPageClient />);

    openRegister();
    fireEvent.click(screen.getByRole('radio', { name: /mobile/i }));
    fill(/^name$/i, 'Aayush');
    expect(screen.getByLabelText(/country/i)).toHaveValue('IN');
    fireEvent.change(screen.getByLabelText(/country/i), { target: { value: 'AE' } });
    fill(/mobile number/i, '050 123 4567');
    click(/^send code$/i);

    await screen.findByLabelText(/verification code/i);
    expect(auth.sendSignupCode).toHaveBeenCalledWith({
      method: 'phone',
      phoneNumber: '+971501234567',
    });
  });

  it('validates the email path before sending a code', () => {
    render(<LoginPageClient />);

    openRegister();
    fill(/^name$/i, 'A');
    fill(/email address/i, 'not-an-email');
    click(/^send code$/i);

    expect(screen.getByText(/tell us what we should call you/i)).toBeInTheDocument();
    expect(screen.getByText(/enter a valid email address/i)).toBeInTheDocument();
    expect(auth.sendSignupCode).not.toHaveBeenCalled();
  });

  it('validates the mobile path without asking for an email', () => {
    render(<LoginPageClient />);

    openRegister();
    fireEvent.click(screen.getByRole('radio', { name: /mobile/i }));
    fill(/^name$/i, 'Aayush');
    fill(/mobile number/i, '123');
    click(/^send code$/i);

    expect(screen.getByText(/enter a valid mobile number/i)).toBeInTheDocument();
    expect(screen.queryByText(/enter a valid email address/i)).not.toBeInTheDocument();
    expect(auth.sendSignupCode).not.toHaveBeenCalled();
  });

  it('requires exactly six digits before creating the account', async () => {
    auth.sendSignupCode.mockResolvedValue(undefined);
    render(<LoginPageClient />);

    openRegister();
    await sendRegistrationCode('email');
    fill(/verification code/i, '12a34-5');
    expect(screen.getByLabelText(/verification code/i)).toHaveValue('12345');
    click(/^create account$/i);

    expect(await screen.findByText(/enter the six-digit code/i)).toBeInTheDocument();
    expect(auth.signupWithCode).not.toHaveBeenCalled();
  });

  it('shows a wrong code inline on the code field and allows a retry', async () => {
    auth.sendSignupCode.mockResolvedValue(undefined);
    auth.signupWithCode
      .mockRejectedValueOnce(apiError(400, 'Invalid or expired code.'))
      .mockResolvedValueOnce(signedUpUser);
    render(<LoginPageClient />);

    openRegister();
    await sendRegistrationCode('email');
    fill(/verification code/i, '000000');
    click(/^create account$/i);

    expect(await screen.findByRole('alert')).toHaveTextContent(/invalid or expired code/i);
    expect(screen.getByLabelText(/verification code/i)).toHaveAttribute('aria-invalid', 'true');

    fill(/verification code/i, '123456');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    click(/^create account$/i);
    await waitFor(() => {
      expect(assign).toHaveBeenCalledWith('/explore');
    });
  });

  it('offers "sign in instead" when the email is already registered', async () => {
    auth.sendSignupCode.mockRejectedValue(apiError(409, 'Email already registered.'));
    render(<LoginPageClient />);

    openRegister();
    fill(/^name$/i, 'Aayush');
    fill(/email address/i, 'taken@example.com');
    click(/^send code$/i);

    expect(await screen.findByRole('alert')).toHaveTextContent(/email already registered/i);
    click(/sign in instead/i);

    expect(screen.getByRole('button', { name: /email me a code/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/email address/i)).toHaveValue('taken@example.com');
  });

  it('shows the phone conflict message from account creation', async () => {
    auth.sendSignupCode.mockResolvedValue(undefined);
    auth.signupWithCode.mockRejectedValue(
      apiError(409, 'This phone number is already linked to another account.'),
    );
    render(<LoginPageClient />);

    openRegister();
    await sendRegistrationCode('phone');
    fill(/verification code/i, '123456');
    click(/^create account$/i);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/already linked to another account/i);
    expect(screen.getByRole('button', { name: /sign in instead/i })).toBeInTheDocument();
  });

  it('maps 422 field errors back onto the details form', async () => {
    auth.sendSignupCode.mockResolvedValue(undefined);
    auth.signupWithCode.mockRejectedValue(
      apiError(422, 'Validation failed', { displayName: ['Name is too long'] }),
    );
    render(<LoginPageClient />);

    openRegister();
    await sendRegistrationCode('email');
    fill(/verification code/i, '123456');
    click(/^create account$/i);

    expect(await screen.findByText(/name is too long/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^name$/i)).toHaveAttribute('aria-invalid', 'true');
  });

  it('asks the guest to wait when rate limited', async () => {
    auth.sendSignupCode.mockRejectedValue(apiError(429));
    render(<LoginPageClient />);

    openRegister();
    fill(/^name$/i, 'Aayush');
    fill(/email address/i, 'new@example.com');
    click(/^send code$/i);

    expect(await screen.findByRole('alert')).toHaveTextContent(/too many attempts/i);
  });

  it('shows the server message when SMS is unavailable and offers email', async () => {
    auth.sendSignupCode
      .mockRejectedValueOnce(apiError(503, 'SMS delivery is not available.'))
      .mockResolvedValueOnce(undefined);
    render(<LoginPageClient />);

    openRegister();
    fireEvent.click(screen.getByRole('radio', { name: /mobile/i }));
    fill(/^name$/i, 'Aayush');
    fill(/mobile number/i, '9876543210');
    click(/^send code$/i);

    expect(await screen.findByRole('alert')).toHaveTextContent(/sms delivery is not available/i);
    click(/use email instead/i);
    expect(screen.getByRole('radio', { name: /email/i })).toBeChecked();
    expect(screen.queryByLabelText(/mobile number/i)).not.toBeInTheDocument();

    fill(/email address/i, 'new@example.com');
    click(/^send code$/i);
    await screen.findByLabelText(/verification code/i);
    expect(auth.sendSignupCode).toHaveBeenLastCalledWith({
      method: 'email',
      email: 'new@example.com',
    });
  });

  it('shows the server message when email delivery is unavailable', async () => {
    auth.sendSignupCode.mockRejectedValue(apiError(503, 'Email delivery is not configured.'));
    render(<LoginPageClient />);

    openRegister();
    fill(/^name$/i, 'Aayush');
    fill(/email address/i, 'new@example.com');
    click(/^send code$/i);

    expect(await screen.findByRole('alert')).toHaveTextContent(/email delivery is not configured/i);
    expect(screen.queryByLabelText(/verification code/i)).not.toBeInTheDocument();
  });

  it('resets the code step when switching method, and creates with the new method', async () => {
    auth.sendSignupCode.mockResolvedValue(undefined);
    auth.signupWithCode.mockResolvedValue(signedUpUser);
    render(<LoginPageClient />);

    openRegister();
    await sendRegistrationCode('phone');
    fill(/verification code/i, '123456');
    click(/change number/i);

    expect(screen.queryByLabelText(/verification code/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: /email/i }));
    fill(/email address/i, 'new@example.com');
    click(/^send code$/i);

    // A fresh, empty code step for the new method.
    expect(await screen.findByLabelText(/verification code/i)).toHaveValue('');
    expect(auth.sendSignupCode).toHaveBeenLastCalledWith({
      method: 'email',
      email: 'new@example.com',
    });
    fill(/verification code/i, '654321');
    click(/^create account$/i);

    await waitFor(() => {
      expect(auth.signupWithCode).toHaveBeenCalledWith({
        method: 'email',
        email: 'new@example.com',
        displayName: 'Aayush',
        code: '654321',
      });
    });
    expect(auth.signupWithCode.mock.calls[0]?.[0]).not.toHaveProperty('phoneNumber');
  });

  it('lets the guest change the email after a code was sent', async () => {
    auth.sendSignupCode.mockResolvedValue(undefined);
    render(<LoginPageClient />);

    openRegister();
    await sendRegistrationCode('email');
    click(/change email/i);

    expect(screen.queryByLabelText(/verification code/i)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/email address/i)).toHaveValue('new@example.com');
  });

  it('enables "Resend code" after 60 seconds and resends', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    auth.sendSignupCode.mockResolvedValue(undefined);
    render(<LoginPageClient />);

    openRegister();
    await sendRegistrationCode('email');
    expect(screen.getByRole('button', { name: /resend code in 60s/i })).toBeDisabled();

    for (let i = 0; i < 60; i += 1) {
      await act(() => vi.advanceTimersByTimeAsync(1000));
    }
    const resend = await screen.findByRole('button', { name: /^resend code$/i });
    expect(resend).toBeEnabled();
    fireEvent.click(resend);

    await waitFor(() => {
      expect(auth.sendSignupCode).toHaveBeenCalledTimes(2);
    });
    expect(auth.sendSignupCode).toHaveBeenLastCalledWith({
      method: 'email',
      email: 'new@example.com',
    });
    expect(await screen.findByRole('button', { name: /resend code in 60s/i })).toBeDisabled();
  });

  it('does not double-submit while a request is in flight', async () => {
    let resolveSend: () => void = () => undefined;
    auth.sendSignupCode.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveSend = resolve;
      }),
    );
    render(<LoginPageClient />);

    openRegister();
    fill(/^name$/i, 'Aayush');
    fill(/email address/i, 'new@example.com');
    const submit = screen.getByRole('button', { name: /^send code$/i });
    fireEvent.click(submit);
    fireEvent.click(submit);

    expect(await screen.findByRole('button', { name: /sending code/i })).toBeDisabled();
    expect(auth.sendSignupCode).toHaveBeenCalledTimes(1);
    resolveSend();
    await screen.findByLabelText(/verification code/i);
  });
});

describe('LoginPage — phone verification required', () => {
  it('sends a signed-in guest without a verified phone to the phone step', async () => {
    auth.sendLoginCode.mockResolvedValue(undefined);
    auth.loginWithEmailCode.mockResolvedValue({ phoneVerified: false });
    render(<LoginPageClient requirePhone />);

    openEmailLogin();
    fill(/email address/i, 'guest@example.com');
    click(/email me a code/i);
    await screen.findByLabelText(/verification code/i);
    fill(/verification code/i, '654321');
    click(/^sign in$/i);

    expect(await screen.findByLabelText(/mobile number/i)).toBeInTheDocument();
    expect(assign).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: /go back/i })).not.toBeInTheDocument();
  });

  it('asks a new email-registered guest for a phone, then continues', async () => {
    auth.sendSignupCode.mockResolvedValue(undefined);
    auth.signupWithCode.mockResolvedValue(signedUpUser);
    auth.sendPhoneCode.mockResolvedValue(undefined);
    auth.verifyPhoneCode.mockResolvedValue(undefined);
    render(<LoginPageClient requirePhone />);

    openRegister();
    await sendRegistrationCode('email');
    fill(/verification code/i, '123456');
    click(/^create account$/i);

    expect(await screen.findByLabelText(/mobile number/i)).toBeInTheDocument();
    fill(/mobile number/i, '98765 43210');
    click(/send code/i);
    await screen.findByLabelText(/verification code/i);
    expect(auth.sendPhoneCode).toHaveBeenCalledWith('+919876543210');

    fill(/verification code/i, '111222');
    click(/verify phone/i);
    await waitFor(() => {
      expect(assign).toHaveBeenCalledWith('/explore');
    });
  });

  it('skips the phone step for a guest who registered with their mobile', async () => {
    auth.sendSignupCode.mockResolvedValue(undefined);
    auth.signupWithCode.mockResolvedValue({ phoneVerified: true });
    render(<LoginPageClient requirePhone />);

    openRegister();
    await sendRegistrationCode('phone');
    fill(/verification code/i, '123456');
    click(/^create account$/i);

    await waitFor(() => {
      expect(assign).toHaveBeenCalledWith('/explore');
    });
  });

  it('opens the phone step for ?step=phone and validates the number locally', () => {
    search.value = 'step=phone&next=%2Ftickets';
    render(<LoginPageClient requirePhone />);

    fill(/mobile number/i, '123');
    click(/send code/i);

    expect(screen.getByRole('alert')).toHaveTextContent(/valid mobile number/i);
    expect(auth.sendPhoneCode).not.toHaveBeenCalled();
  });

  it('explains when phone verification is not available yet', async () => {
    search.value = 'step=phone';
    auth.sendPhoneCode.mockRejectedValue(apiError(503));
    render(<LoginPageClient requirePhone />);

    fill(/mobile number/i, '9876543210');
    click(/send code/i);

    expect(await screen.findByRole('alert')).toHaveTextContent(/not available yet/i);
  });

  it('ignores ?step=phone when phone verification is off', () => {
    search.value = 'step=phone';
    render(<LoginPageClient />);
    expect(screen.queryByLabelText(/mobile number/i)).not.toBeInTheDocument();
  });
});
