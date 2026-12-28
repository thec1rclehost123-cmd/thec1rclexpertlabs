import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ApiClientError } from '@c1rcle/api-client';
import { requestPasswordReset } from '@c1rcle/auth';
import { forgotPasswordRequestSchema } from '@c1rcle/contracts';

import { ForgotPasswordPageClient } from './PageClient';

vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams() }));
vi.mock('@c1rcle/auth', () => ({ requestPasswordReset: vi.fn() }));

describe('Partner recovery failures', () => {
  it('offers retry guidance for a network failure with a valid email', async () => {
    vi.mocked(requestPasswordReset).mockRejectedValueOnce(new TypeError('Failed to fetch'));
    render(<ForgotPasswordPageClient />);
    fireEvent.change(screen.getByLabelText('Email Address'), {
      target: { value: 'synthetic@example.invalid' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send reset link' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/try again shortly/i);
  });

  it('does not blame the email when the gateway refuses this site', async () => {
    vi.mocked(requestPasswordReset).mockRejectedValueOnce(
      new ApiClientError({
        code: 'validation',
        message: 'Invalid recovery origin.',
        status: 400,
        requestId: undefined,
        fieldErrors: undefined,
      }),
    );
    render(<ForgotPasswordPageClient />);
    fireEvent.change(screen.getByLabelText('Email Address'), {
      target: { value: 'synthetic@example.invalid' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send reset link' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/could not send the email/i);
  });

  it('asks for a valid email when the address is malformed', async () => {
    vi.mocked(requestPasswordReset).mockImplementationOnce((email) => {
      forgotPasswordRequestSchema.parse({ email });
      return Promise.resolve();
    });
    render(<ForgotPasswordPageClient />);
    fireEvent.change(screen.getByLabelText('Email Address'), { target: { value: 'not-an-email' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send reset link' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Enter a valid email address.');
  });
});
