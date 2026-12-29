import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import HelpPage from './page';

const requireGuestSession = vi.hoisted(() =>
  vi.fn(() => Promise.resolve({ user: { id: 'test-user' } })),
);
vi.mock('@/lib/auth/require-session', () => ({ requireGuestSession }));

describe('HelpPage intake', () => {
  beforeEach(() => {
    requireGuestSession.mockClear();
  });

  it('renders the questions, the form and the requests section for a guest session', async () => {
    render(await HelpPage());

    expect(requireGuestSession).toHaveBeenCalledWith('/help');
    expect(screen.getByRole('heading', { level: 1, name: 'How can we help?' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'How refunds work' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Write to us' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Your requests' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Send' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Refresh' })).toBeInTheDocument();
    expect(screen.getByLabelText('What it’s about')).toHaveValue('door');
    expect(screen.getByLabelText('What happened')).toHaveValue('');
  });

  it('opens a support-mediated account deletion request with the correct topic and guidance', async () => {
    render(await HelpPage({ searchParams: Promise.resolve({ request: 'account-deletion' }) }));

    expect(requireGuestSession).toHaveBeenCalledWith('/help?request=account-deletion');
    expect(screen.getByLabelText('What it’s about')).toHaveValue('account');
    expect(screen.getByLabelText('What happened')).toHaveValue(
      'I would like to request deletion of my C1RCLE account. Please verify my identity and let me know the next steps.',
    );
    expect(screen.getByText(/your account is not deleted by sending it/i)).toBeInTheDocument();
  });

  it('starts from the booking or topic in the link, and ignores anything odd in it', async () => {
    const { unmount } = render(
      await HelpPage({ searchParams: Promise.resolve({ booking: 'C1-4821', topic: 'payment' }) }),
    );
    expect(requireGuestSession).toHaveBeenCalledWith('/help?topic=payment&booking=C1-4821');
    expect(screen.getByLabelText('What it’s about')).toHaveValue('payment');
    expect(screen.getByLabelText('Which night')).toHaveValue('C1-4821');
    unmount();

    render(
      await HelpPage({ searchParams: Promise.resolve({ booking: '<b>x</b>', topic: 'nope' }) }),
    );
    expect(requireGuestSession).toHaveBeenLastCalledWith('/help');
    expect(screen.queryByLabelText('Which night')).not.toBeInTheDocument();
  });
});
