import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

import { isNews, useEventChanges, type EventNotice } from '../use-event-changes';

import { NoticeCard } from './NoticeCard';

const { get, post } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('@/lib/bff/bff-client', () => ({ bffClient: { get, post } }));
vi.mock('@/lib/bff/csrf', () => ({ csrfHeaders: () => ({ 'x-csrf-token': 'csrf' }) }));

const at = '2026-10-28T15:05:00.000Z';
const notice: EventNotice = {
  id: 'notice_1',
  type: 'event.material_change',
  title: 'Event details changed',
  body: 'Night One was updated.',
  link: '/tickets',
  subjectId: 'EMC-version-2',
  createdAt: at,
  readAt: null,
  eventChange: { eventVersion: 2, entitlementId: 'ENT-1', canAccept: true, canRequestRefund: true },
  eventChangeResponse: null,
};
let served: EventNotice[];

function Notices() {
  const changes = useEventChanges();
  return changes.notices
    .slice(0, 1)
    .map((item) => (
      <NoticeCard
        key={item.id}
        notice={item}
        accepting={changes.notices}
        title={item.title}
        text={item.body}
        passName="your pass"
        changes={changes}
      />
    ));
}

beforeEach(() => {
  served = [notice];
  get.mockReset().mockImplementation(() => Promise.resolve({ items: served }));
  post
    .mockReset()
    .mockImplementation((request: { path: string; body: { response?: string } }) =>
      Promise.resolve(
        request.path.endsWith('/read')
          ? { updated: 1 }
          : { response: request.body.response, respondedAt: at },
      ),
    );
});

it('confirms before asking for a refund, and never calls it a refund', async () => {
  render(<Notices />);
  fireEvent.click(await screen.findByRole('button', { name: 'Ask for a refund' }));
  expect(post).not.toHaveBeenCalled();
  expect(screen.getByText(/doesn’t send money back yet/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Send request' }));
  expect(await screen.findByRole('status')).toHaveTextContent('No money has been sent back yet.');
  expect(post).toHaveBeenCalledWith(
    expect.objectContaining({
      path: '/api/tickets/ENT-1/event-changes/2/respond',
      body: { response: 'refund_requested' },
    }),
  );
});

it('accepts for every pass in the order', async () => {
  served = [
    notice,
    { ...notice, id: 'notice_2', eventChange: { ...notice.eventChange!, entitlementId: 'ENT-2' } },
  ];
  render(<Notices />);
  fireEvent.click(await screen.findByRole('button', { name: 'That works for all my passes' }));
  expect(await screen.findByText('Thanks. You’re still going.')).toBeInTheDocument();
  await waitFor(() => {
    expect(post).toHaveBeenCalledTimes(2);
  });
});

it('only offers what the server allows, and reading is not accepting', async () => {
  served = [
    {
      ...notice,
      eventChange: { ...notice.eventChange!, canAccept: false, canRequestRefund: false },
    },
  ];
  render(<Notices />);
  fireEvent.click(await screen.findByRole('button', { name: 'Got it' }));
  expect(screen.queryByRole('button', { name: 'That works' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Ask for a refund' })).not.toBeInTheDocument();
  await waitFor(() => {
    expect(post).toHaveBeenCalledWith(
      expect.objectContaining({
        path: '/api/notifications/me/read',
        body: { ids: ['notice_1'] },
      }),
    );
  });
  expect(post).toHaveBeenCalledOnce();
});

it('says so when an answer isn’t saved', async () => {
  post.mockRejectedValue(new Error('offline'));
  render(<Notices />);
  fireEvent.click(await screen.findByRole('button', { name: 'That works' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Your pass hasn’t changed.');
  expect(screen.getByRole('button', { name: 'That works' })).toBeEnabled();
});

it('stops being news once accepted, but a refund request stays in view', () => {
  expect(isNews(notice)).toBe(true);
  const answered = (response: 'accepted' | 'refund_requested') =>
    isNews({ ...notice, eventChangeResponse: { response, respondedAt: at } });
  expect(answered('accepted')).toBe(false);
  expect(answered('refund_requested')).toBe(true);
});
