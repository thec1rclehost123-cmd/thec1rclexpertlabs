import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { sendSignInCode } from '@/lib/auth/email-code-sign-in';

import { AuthEntryClient } from './AuthEntryClient';

let search = '';
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(search) }));
vi.mock('@/app/login/login-page-client', () => ({
  LoginPageClient: ({ email, onChangeEmail }: { email: string; onChangeEmail: () => void }) => (
    <button onClick={onChangeEmail}>Code for {email}</button>
  ),
}));
vi.mock('@/app/signup/signup-client', () => ({
  SignupClient: ({
    suggestedEmail,
    onSignIn,
  }: {
    suggestedEmail: string;
    onSignIn: () => void;
  }) => <button onClick={onSignIn}>Create account for {suggestedEmail || 'anyone'}</button>,
}));
vi.mock('@/lib/auth/email-code-sign-in', async (original) => ({
  // eslint-disable-next-line @typescript-eslint/consistent-type-imports -- typed Vitest mock factory
  ...(await original<typeof import('@/lib/auth/email-code-sign-in')>()),
  sendSignInCode: vi.fn(),
}));
const mockSend = vi.mocked(sendSignInCode);
const sendButton = () => screen.getByRole('button', { name: 'Continue' });

beforeEach(() => {
  vi.resetAllMocks();
  search = '';
});

describe('auth entry', () => {
  it('offers Google and an email code, with Apple hidden while its flag is off', () => {
    render(<AuthEntryClient />);
    expect(screen.getByRole('button', { name: 'Continue with Google' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Continue with Apple' })).not.toBeInTheDocument();
    expect(sendButton()).toBeInTheDocument();
  });

  it('shows an inline email error instead of the browser popup and clears it on edit', () => {
    render(<AuthEntryClient />);
    const input = screen.getByLabelText('Email');
    expect(input.closest('form')).toHaveAttribute('novalidate');

    fireEvent.click(sendButton());
    expect(screen.getByRole('alert')).toHaveTextContent('Enter your email.');

    fireEvent.change(input, { target: { value: 'not-an-email' } });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    fireEvent.click(sendButton());
    expect(screen.getByRole('alert')).toHaveTextContent('Enter an email like name@example.com.');
    expect(input).toHaveFocus();
    expect(mockSend).not.toHaveBeenCalled();
  });

  it('sends the code, then asks for it, and can return to change the email', async () => {
    render(<AuthEntryClient />);
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'g@x.com' } });
    fireEvent.click(sendButton());
    fireEvent.click(await screen.findByRole('button', { name: 'Code for g@x.com' }));
    expect(mockSend).toHaveBeenCalledExactlyOnceWith('g@x.com');
    expect(screen.getByLabelText('Email')).toHaveValue('g@x.com');
  });

  it('stays on the email step when the code cannot be sent', async () => {
    mockSend.mockRejectedValue(new Error('down'));
    render(<AuthEntryClient />);
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'g@x.com' } });
    fireEvent.click(sendButton());
    expect(await screen.findByRole('alert')).toHaveTextContent(/could not send a code/i);
    expect(sendButton()).toBeEnabled();
  });

  it('opens account creation without sending a code', () => {
    render(<AuthEntryClient />);
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'n@x.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'New here? Create an account' }));
    fireEvent.click(screen.getByRole('button', { name: 'Create account for n@x.com' }));
    expect(screen.getByLabelText('Email')).toHaveValue('n@x.com');
    expect(mockSend).not.toHaveBeenCalled();
  });

  it('opens account creation without an email, for Guests who use a mobile number', () => {
    render(<AuthEntryClient />);
    fireEvent.click(screen.getByRole('button', { name: 'New here? Create an account' }));
    expect(screen.getByRole('button', { name: 'Create account for anyone' })).toBeInTheDocument();
  });

  it.each([
    ['google', 'Google log-in didn’t finish'],
    ['apple', 'Apple log-in didn’t finish'],
  ])('explains an unfinished %s sign-in', (reason, message) => {
    search = `reason=${reason}`;
    render(<AuthEntryClient />);
    expect(screen.getByRole('alert')).toHaveTextContent(message);
  });

  it('explains an expired session', () => {
    search = 'reason=expired';
    render(<AuthEntryClient />);
    expect(screen.getByRole('status')).toHaveTextContent(/you were logged out/i);
  });
});
