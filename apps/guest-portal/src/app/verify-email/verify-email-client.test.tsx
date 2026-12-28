import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { sendEmailVerification, verifyEmail } from '@/lib/auth/email-verification';

import { VerifyEmailClient } from './verify-email-client';

const { replace, query } = vi.hoisted(() => ({
  replace: vi.fn(),
  query: { next: 'https://attacker.example' },
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace, refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(query),
}));
vi.mock('@c1rcle/auth', () => ({ fetchSession: vi.fn() }));
vi.mock('@/lib/auth/email-verification', () => ({
  sendEmailVerification: vi.fn(),
  verifyEmail: vi.fn(),
}));
const send = () => {
  fireEvent.click(screen.getByRole('button', { name: 'Send verification code' }));
};

describe('email verification for an existing account', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    query.next = 'https://attacker.example';
    document.cookie = 'c1rcle_guest_email_skipped=; path=/; max-age=0';
  });

  it('lets the Guest retry when delivery fails', async () => {
    vi.mocked(sendEmailVerification).mockRejectedValueOnce(new Error('offline'));
    render(<VerifyEmailClient email="existing@example.invalid" userId="guest" />);
    send();
    expect(await screen.findByRole('alert')).toHaveTextContent('could not send a code');
    send();
    expect(await screen.findByLabelText('Verification code')).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it('verifies before redirecting and rejects an external return destination', async () => {
    render(<VerifyEmailClient email="existing@example.invalid" userId="guest" />);
    send();
    fireEvent.change(await screen.findByLabelText('Verification code'), {
      target: { value: '123456' },
    });
    expect(replace).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Verify email' }));
    await vi.waitFor(() => {
      expect(replace).toHaveBeenCalledWith('/auth/continue?next=%2Fexplore');
    });
    expect(verifyEmail).toHaveBeenCalledWith('existing@example.invalid', '123456');
  });

  it('remembers a skip for this account and continues without verifying', () => {
    render(<VerifyEmailClient email="existing@example.invalid" userId="guest" />);
    fireEvent.click(screen.getByRole('button', { name: 'Skip for now' }));
    expect(document.cookie).toContain('c1rcle_guest_email_skipped=guest');
    expect(replace).toHaveBeenCalledWith('/auth/continue?next=%2Fexplore');
    expect(sendEmailVerification).not.toHaveBeenCalled();
  });

  it('offers no skip on the way to checkout, which needs a verified email', () => {
    query.next = '/checkout?eventId=fixture';
    render(<VerifyEmailClient email="existing@example.invalid" userId="guest" />);
    expect(screen.queryByRole('button', { name: 'Skip for now' })).not.toBeInTheDocument();
  });
});
