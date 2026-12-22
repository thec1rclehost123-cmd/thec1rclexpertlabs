import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiClientError } from '@c1rcle/api-client';

import { loginFixture } from '../../features/auth/fixtures/login.fixture';

import { LoginPageClient } from './login-page-client';

import type * as GuestAuth from '../../lib/auth/guest-auth';

const { auth, search } = vi.hoisted(() => ({
  auth: {
    loginWithEmail: vi.fn(),
    signupWithEmail: vi.fn(),
    sendEmailCode: vi.fn(),
    verifyEmailCode: vi.fn(),
    startGoogleSignIn: vi.fn(),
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

function openEmailLogin() {
  fireEvent.click(screen.getByRole('button', { name: /continue with email/i }));
}

function fill(label: RegExp, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

describe('LoginPage', () => {
  it('offers Google, email and guest access — no Apple or phone buttons', () => {
    render(<LoginPageClient />);

    expect(screen.getByText(loginFixture.hero.tagline)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /continue with google/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /continue with email/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /explore as guest/i })).toHaveAttribute(
      'href',
      '/explore',
    );
    expect(screen.queryByRole('button', { name: /apple/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /phone/i })).not.toBeInTheDocument();
  });

  it('signs in with email and password, then returns to the safe next path', async () => {
    search.value = 'next=%2Fcheckout%2Fneon-nights';
    auth.loginWithEmail.mockResolvedValue(undefined);
    render(<LoginPageClient />);

    openEmailLogin();
    fill(/email address/i, ' guest@example.com ');
    fill(/^password$/i, 'secret-pass');
    fireEvent.click(screen.getByRole('button', { name: /^sign in$/i }));

    await waitFor(() => {
      expect(assign).toHaveBeenCalledWith('/checkout/neon-nights');
    });
    expect(auth.loginWithEmail).toHaveBeenCalledWith('guest@example.com', 'secret-pass');
  });

  it('ignores an unsafe next path', async () => {
    search.value = 'next=https%3A%2F%2Fevil.example';
    auth.loginWithEmail.mockResolvedValue(undefined);
    render(<LoginPageClient />);

    openEmailLogin();
    fill(/email address/i, 'guest@example.com');
    fill(/^password$/i, 'secret-pass');
    fireEvent.click(screen.getByRole('button', { name: /^sign in$/i }));

    await waitFor(() => {
      expect(assign).toHaveBeenCalledWith('/explore');
    });
  });

  it('shows one generic message for wrong credentials', async () => {
    auth.loginWithEmail.mockRejectedValue(
      new ApiClientError({
        code: 'unauthorized',
        status: 401,
        message: 'x',
        requestId: undefined,
        fieldErrors: undefined,
      }),
    );
    render(<LoginPageClient />);

    openEmailLogin();
    fill(/email address/i, 'guest@example.com');
    fill(/^password$/i, 'wrong');
    fireEvent.click(screen.getByRole('button', { name: /^sign in$/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/incorrect email or password/i);
    expect(assign).not.toHaveBeenCalled();
  });

  it('validates the email form before calling the server', () => {
    render(<LoginPageClient />);

    openEmailLogin();
    fill(/email address/i, 'not-an-email');
    fireEvent.click(screen.getByRole('button', { name: /^sign in$/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/valid email/i);
    expect(auth.loginWithEmail).not.toHaveBeenCalled();
  });

  it('creates an account, emails a code and verifies it', async () => {
    auth.signupWithEmail.mockResolvedValue(undefined);
    auth.sendEmailCode.mockResolvedValue(undefined);
    auth.verifyEmailCode.mockResolvedValue(undefined);
    render(<LoginPageClient />);

    fireEvent.click(screen.getByRole('button', { name: /create an account/i }));
    fill(/^name$/i, 'Aayush');
    fill(/email address/i, 'new@example.com');
    fill(/^password$/i, 'long-enough');
    fill(/confirm password/i, 'long-enough');
    fireEvent.click(screen.getByRole('button', { name: /^create account$/i }));

    expect(await screen.findByLabelText(/verification code/i)).toBeInTheDocument();
    expect(auth.signupWithEmail).toHaveBeenCalledWith({
      displayName: 'Aayush',
      email: 'new@example.com',
      password: 'long-enough',
    });
    expect(auth.sendEmailCode).toHaveBeenCalledWith('new@example.com');

    fill(/verification code/i, '123456');
    fireEvent.click(screen.getByRole('button', { name: /verify email/i }));

    await waitFor(() => {
      expect(assign).toHaveBeenCalledWith('/explore');
    });
    expect(auth.verifyEmailCode).toHaveBeenCalledWith('new@example.com', '123456');
  });

  it('rejects mismatched passwords at sign-up', () => {
    render(<LoginPageClient />);

    fireEvent.click(screen.getByRole('button', { name: /create an account/i }));
    fill(/^name$/i, 'Aayush');
    fill(/email address/i, 'new@example.com');
    fill(/^password$/i, 'long-enough');
    fill(/confirm password/i, 'different');
    fireEvent.click(screen.getByRole('button', { name: /^create account$/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/do not match/i);
    expect(auth.signupWithEmail).not.toHaveBeenCalled();
  });

  it('opens sign-up directly for ?mode=register', () => {
    search.value = 'mode=register';
    render(<LoginPageClient />);
    expect(screen.getByLabelText(/confirm password/i)).toBeInTheDocument();
  });

  it('redirects to Google with the safe next path', async () => {
    auth.startGoogleSignIn.mockResolvedValueOnce('https://accounts.google.com/o/oauth2/auth?x=1');
    render(<LoginPageClient />);

    fireEvent.click(screen.getByRole('button', { name: /continue with google/i }));
    await waitFor(() => {
      expect(assign).toHaveBeenCalledWith('https://accounts.google.com/o/oauth2/auth?x=1');
    });
    expect(auth.startGoogleSignIn).toHaveBeenCalledWith('/explore');
  });

  it('reports when Google sign-in is unavailable', async () => {
    auth.startGoogleSignIn.mockRejectedValue(new Error('unavailable'));
    render(<LoginPageClient />);

    fireEvent.click(screen.getByRole('button', { name: /continue with google/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/google sign-in is not available/i);
    expect(assign).not.toHaveBeenCalled();
  });
});
