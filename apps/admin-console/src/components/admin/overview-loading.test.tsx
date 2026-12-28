import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { markAnonymous, useSessionStore } from '@c1rcle/auth';

import { LiveStatsCards } from '@/components/admin/overview-desk';
import { SessionProvider } from '@/components/providers/session-provider';
import { resolveAccessToken } from '@/lib/api';

import type { User } from '@c1rcle/contracts';

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn() }) }));

const GATEWAY = 'https://gateway.c1rcle.test';

const user: User = {
  id: 'admin_1',
  email: 'admin@example.com',
  displayName: 'Test Admin',
  role: 'guest',
  avatarUrl: null,
  mustChangePassword: false,
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });

interface GatewayCall {
  readonly path: string;
  readonly authorization: string | null;
}

let gatewayCalls: GatewayCall[];
let sessionCalls: number;
let refreshCalls: number;
let finishRefresh: (response: Response) => void;

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_API_BASE_URL', GATEWAY);
  vi.stubEnv('NEXT_PUBLIC_GUEST_PORTAL_URL', 'https://guest.c1rcle.test');
  vi.stubEnv('NEXT_PUBLIC_APP_NAME', 'C1RCLE Admin Console');
  vi.stubEnv('NEXT_PUBLIC_ENVIRONMENT', 'development');
  vi.stubEnv('NEXT_PUBLIC_APP_ID', 'admin');

  gatewayCalls = [];
  sessionCalls = 0;
  refreshCalls = 0;
  const pendingRefresh = new Promise<Response>((resolve) => {
    finishRefresh = resolve;
  });

  vi.stubGlobal(
    'fetch',
    vi.fn((input: string, init?: RequestInit) => {
      const url = new URL(input);
      if (url.pathname === '/api/auth/session') {
        sessionCalls += 1;
        return Promise.resolve(json({ user, expiresAt: Date.now() + 3_600_000 }));
      }
      if (url.pathname === '/api/auth/refresh') {
        // The session read sets the CSRF cookie this request needs.
        expect(sessionCalls).toBe(1);
        refreshCalls += 1;
        return pendingRefresh;
      }
      const authorization = new Headers(init?.headers).get('authorization');
      gatewayCalls.push({ path: url.pathname, authorization });
      return Promise.resolve(
        authorization === null
          ? json({ message: 'Unauthorized' }, 401)
          : json({
              items: [],
              pageInfo: { page: 1, pageSize: 100, total: 0, hasNextPage: false },
            }),
      );
    }),
  );

  useSessionStore.setState({
    accessToken: null,
    session: null,
    expiresAt: null,
    status: 'unknown',
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('overview after a full page load', () => {
  it('requests each figure once, only after the access token arrives', async () => {
    render(
      <SessionProvider initialUser={{ user }}>
        <LiveStatsCards />
      </SessionProvider>,
    );

    await waitFor(() => {
      expect(refreshCalls).toBe(1);
    });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(gatewayCalls).toEqual([]);

    finishRefresh(json({ user, accessToken: 'tok_1', expiresAt: Date.now() + 3_600_000 }));

    expect(await screen.findByText('Proposals')).toBeInTheDocument();
    expect(refreshCalls).toBe(1);
    expect(sessionCalls).toBe(1);
    expect(gatewayCalls).toHaveLength(4);
    expect(new Set(gatewayCalls.map((call) => call.path)).size).toBe(4);
    expect(gatewayCalls.every((call) => call.authorization === 'Bearer tok_1')).toBe(true);
  });
});

describe('resolveAccessToken', () => {
  it('returns the token already in memory without refreshing', async () => {
    useSessionStore.setState({ accessToken: 'tok_0', status: 'authenticated' });

    await expect(resolveAccessToken()).resolves.toBe('tok_0');
    expect(refreshCalls).toBe(0);
  });

  it('does not wait or refresh when signed out', async () => {
    markAnonymous();

    await expect(resolveAccessToken()).resolves.toBeNull();
    expect(refreshCalls).toBe(0);
  });

  it('resolves to null when the refresh is refused', async () => {
    const pending = resolveAccessToken();
    finishRefresh(json({ message: 'Unauthorized' }, 401));

    await expect(pending).resolves.toBeNull();
    expect(useSessionStore.getState().status).toBe('anonymous');
  });
});
