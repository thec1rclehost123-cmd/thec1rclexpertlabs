import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { clearSession, useSessionStore } from '@c1rcle/auth';

import { ProfileLoggedOutView } from '@/features/profile/components/ProfileLoggedOutView';

import ProfilePage from './page';

import type * as GuestAuth from '@/lib/auth/guest-auth';

vi.mock('next/image', () => ({
  default: ({ alt, fill: _fill, ...props }: React.ComponentProps<'img'> & { fill?: boolean }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} {...props} />
  ),
}));

const { navigateTo } = vi.hoisted(() => ({ navigateTo: vi.fn<(href: string) => void>() }));

vi.mock('@/lib/auth/guest-auth', async (importOriginal) => ({
  ...(await importOriginal<typeof GuestAuth>()),
  navigateTo,
}));

const CSRF_COOKIE = 'guest.c1rcle.csrf';

/** Opens account settings and confirms sign-out against a stubbed BFF. */
async function confirmSignOut(respond: (path: string) => Response) {
  const calls: { path: string; csrf: string | null }[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const request = new Request(input, init);
      const path = new URL(request.url).pathname;
      calls.push({ path, csrf: request.headers.get('x-csrf-token') });
      return Promise.resolve(respond(path));
    }),
  );
  useSessionStore.setState({ status: 'authenticated' });
  render(
    await ProfilePage({
      searchParams: Promise.resolve({ section: 'account', view: 'settings' }),
    }),
  );
  fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
  expect(screen.getByRole('dialog', { name: 'End this session?' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Confirm sign out' }));
  return calls;
}

vi.mock('@/lib/auth/require-session', () => ({
  requireGuestSession: vi.fn(() => Promise.resolve({ user: { id: 'test-user' } })),
}));

const { refresh } = vi.hoisted(() => ({ refresh: vi.fn() }));

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));

vi.mock('@/lib/account/account-data', async () => {
  const { profileFixture } = await import('@/features/profile/fixtures/profile.fixture');
  return { getProfile: () => Promise.resolve(profileFixture) };
});

describe('ProfilePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearSession();
    vi.stubEnv('NEXT_PUBLIC_APP_ID', 'guest');
    document.cookie = `${CSRF_COOKIE}=; path=/; max-age=0`;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('renders the fixture owner overview without fake authentication controls', async () => {
    render(await ProfilePage());

    expect(screen.getByRole('heading', { level: 1, name: 'Riya Kapoor' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Profile sections' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Your C1RCLE at a glance' })).toBeInTheDocument();
    expect(screen.queryByText(/UI PREVIEW|FIXTURE DATA/i)).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /logged in|guest showcase/i }),
    ).not.toBeInTheDocument();
  });

  it('renders upcoming and attended event views from explicit query state', async () => {
    const { rerender } = render(
      await ProfilePage({ searchParams: Promise.resolve({ view: 'events' }) }),
    );

    expect(screen.getByRole('heading', { name: 'Rooftop Jazz' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Art Collective' })).toBeInTheDocument();

    rerender(
      await ProfilePage({
        searchParams: Promise.resolve({ filter: 'attended', view: 'events' }),
      }),
    );
    expect(screen.getByRole('heading', { name: 'Neon Nights' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Rooftop Jazz' })).not.toBeInTheDocument();
  });

  it('supports local personal-setting validation and reset without claiming persistence', async () => {
    render(
      await ProfilePage({
        searchParams: Promise.resolve({ section: 'personal', view: 'settings' }),
      }),
    );

    const nameInput = screen.getByLabelText('Full name');
    fireEvent.change(nameInput, { target: { value: 'R' } });
    fireEvent.blur(nameInput);
    expect(screen.getByText('Enter at least two characters.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Reset changes' }));
    expect(nameInput).toHaveValue('Riya Kapoor');
    expect(screen.queryByText('Enter at least two characters.')).not.toBeInTheDocument();
    expect(screen.queryByText(/saved successfully/i)).not.toBeInTheDocument();
  });

  it.each([
    [200, 'status', 'Your profile is saved.'],
    [500, 'alert', 'Your profile could not be saved. Please try again.'],
  ])('reports a %i response when saving personal settings', async (code, role, message) => {
    const saved = {
      displayName: 'Riya K.',
      city: 'Pune',
      instagram: 'riyaoffline',
      gender: 'Woman',
      phoneNumber: null,
      memberSince: null,
    };
    const fetchMock = vi.fn((_input: RequestInfo | URL, _init?: RequestInit) =>
      Promise.resolve(
        code === 200
          ? Response.json(saved)
          : Response.json({ code: 'server', message: 'x' }, { status: code }),
      ),
    );
    vi.stubGlobal('fetch', fetchMock);
    render(
      await ProfilePage({
        searchParams: Promise.resolve({ section: 'personal', view: 'settings' }),
      }),
    );
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();
    expect(screen.getByLabelText('Phone number')).toHaveAttribute('readonly');
    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Riya K' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole(role)).toHaveTextContent(message);
    expect(JSON.parse(fetchMock.mock.calls[0]?.[1]?.body as string)).toEqual({
      displayName: 'Riya K',
      city: 'Pune',
      instagram: 'riyaoffline',
      gender: 'Woman',
    });
    expect(refresh).toHaveBeenCalledTimes(code === 200 ? 1 : 0);
    // The form shows what was stored; a failed save keeps what was typed.
    expect(screen.getByLabelText('Full name')).toHaveValue(code === 200 ? 'Riya K.' : 'Riya K');
  });

  it('ends the server session before returning to login', async () => {
    document.cookie = `${CSRF_COOKIE}=token-1; path=/`;
    const calls = await confirmSignOut(() => new Response(null, { status: 204 }));

    await waitFor(() => {
      expect(navigateTo).toHaveBeenCalledWith('/login?next=/profile');
    });
    expect(calls).toEqual([{ path: '/api/auth/logout', csrf: 'token-1' }]);
    expect(useSessionStore.getState().status).toBe('anonymous');
  });

  it('gets a new CSRF token first when the browser was restarted', async () => {
    const calls = await confirmSignOut((path) => {
      if (path !== '/api/auth/session') return new Response(null, { status: 204 });
      document.cookie = `${CSRF_COOKIE}=token-2; path=/`;
      return Response.json({
        user: {
          id: 'user_1',
          email: 'guest@example.test',
          displayName: 'Guest',
          role: 'guest',
          avatarUrl: null,
        },
        expiresAt: 1_900_000_000_000,
      });
    });

    await waitFor(() => {
      expect(navigateTo).toHaveBeenCalledWith('/login?next=/profile');
    });
    expect(calls).toEqual([
      { path: '/api/auth/session', csrf: null },
      { path: '/api/auth/logout', csrf: 'token-2' },
    ]);
  });

  it('says so when the sign-out fails instead of pretending it worked', async () => {
    document.cookie = `${CSRF_COOKIE}=token-1; path=/`;
    await confirmSignOut(() =>
      Response.json(
        { code: 'forbidden', message: 'CSRF check failed.', status: 403, requestId: 'r' },
        { status: 403 },
      ),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent('We could not sign you out.');
    expect(navigateTo).not.toHaveBeenCalled();
    expect(useSessionStore.getState().status).toBe('authenticated');
  });

  it('provides a pure logged-out view with a safe return target', () => {
    render(<ProfileLoggedOutView />);

    expect(screen.getByRole('link', { name: 'Continue to login' })).toHaveAttribute(
      'href',
      '/login?next=/profile',
    );
  });
});
