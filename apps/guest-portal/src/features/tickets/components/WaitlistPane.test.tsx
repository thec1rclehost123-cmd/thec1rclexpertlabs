import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

import { WaitlistPane } from './WaitlistPane';

import type { WaitlistEntry, WaitlistPlace } from '../use-waitlist';

const { post, del, push } = vi.hoisted(() => ({ post: vi.fn(), del: vi.fn(), push: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
vi.mock('@/lib/bff/bff-client', () => ({ bffClient: { post, delete: del } }));
vi.mock('@/lib/bff/csrf', () => ({ csrfHeaders: () => ({ 'x-csrf-token': 'csrf' }) }));

const placeOf = (change: Partial<WaitlistEntry> = {}): WaitlistPlace => ({
  entry: {
    id: 'wait_1',
    eventId: 'evt_1',
    tierId: 'tier_1',
    sequence: 1,
    status: 'offered',
    offerExpiresAt: '2099-10-28T15:00:00.000Z',
    ...change,
  },
  event: null,
  tierName: 'General',
  venueName: null,
});
function renderPane(place: WaitlistPlace, canCheckout?: boolean) {
  const left = vi.fn();
  render(
    <WaitlistPane
      place={place}
      {...(canCheckout === undefined ? {} : { canCheckout })}
      onReload={vi.fn()}
      onLeft={left}
    />,
  );
  return left;
}

beforeEach(() => {
  sessionStorage.clear();
  post.mockReset().mockResolvedValue({});
  del.mockReset().mockResolvedValue({});
  push.mockReset();
});

it('never uses up an offer while the checkout can’t take waitlist tickets', () => {
  renderPane(placeOf());
  expect(screen.getByRole('heading', { name: 'A ticket is free for you' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Get the ticket' })).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Open Help' })).toHaveAttribute('href', '/help');
  expect(post).not.toHaveBeenCalled();
});

it('accepts the offer and hands the checkout only its id, once that is switched on', async () => {
  renderPane(placeOf(), true);
  fireEvent.click(screen.getByRole('button', { name: 'Get the ticket' }));
  await waitFor(() => {
    expect(push).toHaveBeenCalledWith('/checkout/evt_1?tier=tier_1&waitlist=1');
  });
  expect(post).toHaveBeenCalledWith(
    expect.objectContaining({ path: '/api/waitlist/wait_1/accept' }),
  );
  expect(sessionStorage.getItem('c1rcle.waitlist.accepted-entry-id')).toBe('wait_1');
  expect(sessionStorage.getItem('c1rcle.waitlist.accepted-offer')).toBeNull();
});

it('shows an offer that ran out as gone', () => {
  renderPane(placeOf({ offerExpiresAt: '2020-01-01T00:00:00.000Z' }), true);
  expect(screen.getByRole('heading', { name: 'This ticket has gone' })).toBeInTheDocument();
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
});

it('asks before leaving the line', async () => {
  const left = renderPane(placeOf({ status: 'waiting', offerExpiresAt: null }));
  fireEvent.click(screen.getByRole('button', { name: 'Leave the waitlist' }));
  expect(del).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Yes, leave' }));
  await waitFor(() => {
    expect(left).toHaveBeenCalledOnce();
  });
  expect(del).toHaveBeenCalledWith(expect.objectContaining({ path: '/api/waitlist/wait_1' }));
});
