import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiClientError, statusToErrorCode } from '@c1rcle/api-client';

import { confirmPhoneCode, type PhoneConfirmation } from '@/features/onboarding/phone';
import { createGuestAccount, sendSignupCode } from '@/lib/auth/guest-signup';

import { SignupClient } from './signup-client';

const assign = vi.fn();
let search = '';
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(search) }));
vi.mock('@c1rcle/auth', () => ({
  setSession: vi.fn(),
  useSessionStore: { getState: () => ({ session: { user: { id: 'synthetic-guest' } } }) },
}));
vi.mock('@/lib/auth/guest-signup', async (original) => ({
  // eslint-disable-next-line @typescript-eslint/consistent-type-imports -- typed Vitest mock factory
  ...(await original<typeof import('@/lib/auth/guest-signup')>()),
  sendSignupCode: vi.fn(),
  createGuestAccount: vi.fn(),
}));
vi.mock('@/features/onboarding/phone', async (original) => ({
  // eslint-disable-next-line @typescript-eslint/consistent-type-imports -- typed Vitest mock factory
  ...(await original<typeof import('@/features/onboarding/phone')>()),
  confirmPhoneCode: vi.fn(),
}));
const mockConfirm = vi.mocked(confirmPhoneCode);
const mockSend = vi.mocked(sendSignupCode);
const mockCreate = vi.mocked(createGuestAccount);

const CONFIRMATION = { verificationId: 'sent' } as PhoneConfirmation;
const apiError = (status: number, takenField?: string) =>
  new ApiClientError({
    status,
    code: statusToErrorCode(status),
    message: 'x',
    requestId: undefined,
    fieldErrors: takenField ? { [takenField]: ['x'] } : undefined,
  });
const type = (label: string, value: string) => {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
};
const press = (name: string) => {
  fireEvent.click(screen.getByRole('button', { name }));
};
const fillForm = () => {
  type('Full name, as on your ID', 'Synthetic');
  type('Email', 'g@x.com');
  type('Phone number', '98765 43210');
};
const CONTACT = { email: 'g@x.com', phoneNumber: '+919876543210' };

describe('Guest signup', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mockSend.mockResolvedValue(CONFIRMATION);
    mockConfirm.mockResolvedValue('proof');
    search = '';
    sessionStorage.clear();
    vi.stubGlobal('location', { assign, href: 'http://localhost:3000/signup' });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('creates the account only after the code sent to the mobile, with no password', async () => {
    search = 'next=https://attacker.example';
    render(<SignupClient />);
    expect(screen.queryByLabelText(/password/i)).not.toBeInTheDocument();
    fillForm();
    type('Full name, as on your ID', ' Synthetic ');
    press('Send code');
    await screen.findByLabelText('Code');
    expect(screen.getByText('+919876543210')).toBeInTheDocument();
    expect(mockSend).toHaveBeenCalledExactlyOnceWith(CONTACT);

    press('Create account');
    expect(screen.getByRole('alert')).toHaveTextContent('Enter all 6 digits.');
    expect(mockCreate).not.toHaveBeenCalled();

    type('Code', '123 456');
    press('Create account');
    await waitFor(() => {
      expect(assign).toHaveBeenCalledWith('/auth/continue?next=%2Fexplore');
    });
    expect(mockCreate).toHaveBeenCalledExactlyOnceWith(CONTACT, 'Synthetic', 'proof');
    expect(mockConfirm).toHaveBeenCalledExactlyOnceWith(CONFIRMATION, '123456');
  });

  it('needs a name, an email and a mobile number before sending anything', () => {
    render(<SignupClient />);
    press('Send code');
    expect(screen.getByRole('alert')).toHaveTextContent('Enter your name.');
    expect(screen.getByLabelText('Full name, as on your ID')).toHaveFocus();
    fillForm();
    for (const bad of ['', 'nope']) {
      type('Email', bad);
      press('Send code');
      expect(screen.getByRole('alert')).toHaveTextContent('Enter an email like name@example.com.');
      expect(screen.getByLabelText('Email')).toHaveFocus();
    }
    type('Email', 'g@x.com');
    for (const bad of ['', '12345', '+91 12345 67890', '4155550100']) {
      type('Phone number', bad);
      press('Send code');
      expect(screen.getByRole('alert')).toHaveTextContent('Enter a 10-digit phone number');
      expect(screen.getByLabelText('Phone number')).toHaveFocus();
    }
    expect(mockSend).not.toHaveBeenCalled();
  });

  it.each([
    ['email', 'Email', 'This email already has an account. Log in instead.'],
    ['phoneNumber', 'Phone number', 'This phone number already has an account. Log in instead.'],
  ])('points at a taken %s', async (field, label, message) => {
    mockSend.mockRejectedValue(apiError(409, field));
    render(<SignupClient />);
    fillForm();
    press('Send code');
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(screen.getByLabelText(label)).toHaveFocus();
    expect(screen.getByLabelText(label)).toBeInvalid();
  });

  it.each([
    [429, 'Too many attempts'],
    [503, 'temporarily unavailable'],
    [502, 'temporarily unavailable'],
  ])('explains a %s when sending the code', async (status, message) => {
    mockSend.mockRejectedValue(apiError(status));
    render(<SignupClient />);
    fillForm();
    press('Send code');
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(screen.queryByLabelText('Code')).not.toBeInTheDocument();
  });

  it('explains a code Firebase could not send', async () => {
    mockSend.mockRejectedValue({ code: 'auth/too-many-requests' });
    render(<SignupClient />);
    fillForm();
    press('Send code');
    expect(await screen.findByRole('alert')).toHaveTextContent('Too many attempts');
    expect(screen.queryByLabelText('Code')).not.toBeInTheDocument();
  });

  it.each([
    // The proof is still good after an outage; a refused one needs a new check.
    [502, 1],
    [400, 2],
  ])('after a %s creating the account, confirms the code %s time(s)', async (status, times) => {
    mockCreate.mockRejectedValueOnce(apiError(status));
    render(<SignupClient />);
    fillForm();
    press('Send code');
    await screen.findByLabelText('Code');
    type('Code', '123456');
    press('Create account');
    await screen.findByRole('alert');
    press('Create account');
    await waitFor(() => {
      expect(assign).toHaveBeenCalled();
    });
    expect(mockConfirm).toHaveBeenCalledTimes(times);
    expect(mockCreate).toHaveBeenCalledTimes(2);
  });

  it('keeps the Guest on the code step after a wrong code, and lets them change details', async () => {
    mockConfirm.mockRejectedValue({ code: 'auth/invalid-verification-code' });
    render(<SignupClient suggestedEmail="g@x.com" />);
    type('Full name, as on your ID', 'Synthetic');
    type('Phone number', '9876543210');
    press('Send code');
    await screen.findByLabelText('Code');
    type('Code', '000000');
    press('Create account');
    expect(await screen.findByRole('alert')).toHaveTextContent('That code is incorrect');
    expect(mockCreate).not.toHaveBeenCalled();
    expect(assign).not.toHaveBeenCalled();
    press('Change your details');
    expect(screen.getByLabelText('Full name, as on your ID')).toHaveValue('Synthetic');
    expect(screen.getByLabelText('Email')).toHaveValue('g@x.com');
    expect(screen.getByLabelText('Phone number')).toHaveValue('9876543210');
  });

  it('returns to sign-in on the same page when opened from it', () => {
    const onSignIn = vi.fn();
    render(<SignupClient onSignIn={onSignIn} />);
    press('Have an account? Log in');
    expect(onSignIn).toHaveBeenCalledOnce();
  });
});
