import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiClientError, statusToErrorCode } from '@c1rcle/api-client';

import { sendSignInCode, signInWithEmailCode } from '@/lib/auth/email-code-sign-in';

import { LoginPageClient } from './login-page-client';

const assignDocument = vi.fn();
const changeEmail = vi.fn();
let search = '';

vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(search) }));
vi.mock('@c1rcle/auth', () => ({
  setSession: vi.fn(),
  useSessionStore: { getState: () => ({ session: { user: { id: 'synthetic-guest' } } }) },
}));
vi.mock('@/lib/auth/email-code-sign-in', async (original) => ({
  // eslint-disable-next-line @typescript-eslint/consistent-type-imports -- typed Vitest mock factory
  ...(await original<typeof import('@/lib/auth/email-code-sign-in')>()),
  sendSignInCode: vi.fn(),
  signInWithEmailCode: vi.fn(),
}));

const mockSignIn = vi.mocked(signInWithEmailCode);
const mockSend = vi.mocked(sendSignInCode);

function apiError(status: number | undefined, code = statusToErrorCode(status ?? 500)) {
  return new ApiClientError({
    status,
    code,
    message: 'x',
    requestId: undefined,
    fieldErrors: undefined,
  });
}
function show() {
  render(<LoginPageClient email="g@x.com" onChangeEmail={changeEmail} />);
}
function enter(code: string) {
  fireEvent.change(screen.getByLabelText('Sign-in code'), { target: { value: code } });
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
}

describe('email code sign-in', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    search = '';
    sessionStorage.clear();
    vi.stubGlobal('location', { assign: assignDocument, href: 'http://localhost:3000/login' });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('asks only for the emailed code, never a password', () => {
    show();
    expect(screen.getByText('g@x.com')).toBeInTheDocument();
    expect(screen.getByLabelText('Sign-in code')).toHaveFocus();
    expect(screen.queryByLabelText(/password/i)).not.toBeInTheDocument();
  });

  it('signs in with a pasted code and returns to the validated next path', async () => {
    search = 'next=/tickets';
    show();
    enter('123 456');
    await waitFor(() => {
      expect(assignDocument).toHaveBeenCalledWith('/auth/continue?next=%2Ftickets');
    });
    expect(mockSignIn).toHaveBeenCalledWith('g@x.com', '123456');
  });

  it('ignores an open-redirect next target', async () => {
    search = 'next=https://evil.example';
    show();
    enter('123456');
    await waitFor(() => {
      expect(assignDocument).toHaveBeenCalledWith('/auth/continue?next=%2Fexplore');
    });
  });

  it('does not send an incomplete code', () => {
    show();
    enter('123');
    expect(screen.getByRole('alert')).toHaveTextContent(/6-digit code/i);
    expect(mockSignIn).not.toHaveBeenCalled();
  });

  it.each([
    [apiError(400), /incorrect or has expired/i],
    [apiError(429), /too many attempts/i],
    [apiError(502), /temporarily unavailable/i],
    [apiError(undefined, 'parse'), /temporarily unavailable/i],
    [apiError(undefined, 'network'), /check your connection/i],
  ])('explains a failed sign-in and stays on the page', async (error, message) => {
    mockSignIn.mockRejectedValue(error);
    show();
    enter('123456');
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(assignDocument).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled();
  });

  it('allows a new code only after the wait', async () => {
    vi.useFakeTimers();
    mockSend.mockResolvedValue(undefined);
    show();
    expect(screen.getByRole('button', { name: /send a new code in 30s/i })).toBeDisabled();
    for (let second = 0; second < 30; second += 1) {
      act(() => {
        vi.advanceTimersByTime(1000);
      });
    }
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Send a new code' }));
      await Promise.resolve();
    });
    expect(mockSend).toHaveBeenCalledExactlyOnceWith('g@x.com');
    expect(screen.getByRole('status')).toHaveTextContent(/new code sent/i);
    expect(screen.getByRole('button', { name: /send a new code in 30s/i })).toBeDisabled();
  });

  it('lets the guest go back to a different email', () => {
    show();
    fireEvent.click(screen.getByRole('button', { name: 'Use a different email' }));
    expect(changeEmail).toHaveBeenCalledOnce();
  });

  it('keeps the private return fragment across sign-in', async () => {
    search = 'next=%2Fconfirmation%2Forder_integration';
    vi.stubGlobal('location', {
      assign: assignDocument,
      href: 'http://localhost:3000/login#private-ticket-claim',
      hash: '#private-ticket-claim',
    });
    show();
    enter('123456');
    await waitFor(() => {
      expect(assignDocument).toHaveBeenCalledExactlyOnceWith(
        '/auth/continue?next=%2Fconfirmation%2Forder_integration',
      );
    });
    expect(JSON.parse(sessionStorage.getItem('guest.auth.return-fragment') ?? 'null')).toEqual({
      userId: 'synthetic-guest',
      path: '/confirmation/order_integration',
      fragment: '#private-ticket-claim',
    });
  });
});
