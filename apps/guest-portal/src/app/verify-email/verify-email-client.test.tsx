import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { sendEmailVerification, verifyEmail } from '@/lib/auth/email-verification';

import { VerifyEmailClient } from './verify-email-client';

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace, refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams('next=https://attacker.example'),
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
  beforeEach(() => vi.resetAllMocks());

  it('lets the Guest retry when delivery fails', async () => {
    vi.mocked(sendEmailVerification).mockRejectedValueOnce(new Error('offline'));
    render(<VerifyEmailClient email="existing@example.invalid" />);
    send();
    expect(await screen.findByRole('alert')).toHaveTextContent('could not send a code');
    send();
    expect(await screen.findByLabelText('Verification code')).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it('verifies before redirecting and rejects an external return destination', async () => {
    render(<VerifyEmailClient email="existing@example.invalid" />);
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
});
