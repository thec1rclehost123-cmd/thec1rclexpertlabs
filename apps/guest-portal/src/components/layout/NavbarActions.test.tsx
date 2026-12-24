import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { NavbarActions } from './NavbarActions';

const mocks = vi.hoisted(() => ({
  hasGuestSession: vi.fn<() => Promise<boolean>>(),
  csrfHeaders: vi.fn<() => Record<string, string>>(),
}));

vi.mock('next/navigation', () => ({ usePathname: () => '/explore' }));
vi.mock('@/lib/auth/guest-auth', () => ({ hasGuestSession: mocks.hasGuestSession }));
vi.mock('@/lib/bff/csrf', () => ({ csrfHeaders: mocks.csrfHeaders }));

describe('NavbarActions account link', () => {
  beforeEach(() => {
    mocks.csrfHeaders.mockReturnValue({});
  });

  it('links to the profile when the guest is signed in', async () => {
    mocks.hasGuestSession.mockResolvedValue(true);
    render(<NavbarActions />);

    expect(await screen.findByRole('link', { name: 'PROFILE' })).toHaveAttribute(
      'href',
      '/profile',
    );
    expect(screen.queryByRole('link', { name: 'LOGIN' })).not.toBeInTheDocument();
  });

  it('shows login when signed out, even with a leftover sign-in cookie', async () => {
    mocks.csrfHeaders.mockReturnValue({ 'x-csrf-token': 'stale' });
    mocks.hasGuestSession.mockResolvedValue(false);
    render(<NavbarActions />);

    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'LOGIN' })).toHaveAttribute('href', '/login');
    });
  });

  it('keeps the profile link when the session check cannot reach the server', async () => {
    mocks.csrfHeaders.mockReturnValue({ 'x-csrf-token': 'token' });
    mocks.hasGuestSession.mockRejectedValue(new Error('offline'));
    render(<NavbarActions />);

    await waitFor(() => {
      expect(mocks.hasGuestSession).toHaveBeenCalled();
    });
    expect(screen.getByRole('link', { name: 'PROFILE' })).toBeInTheDocument();
  });
});
