import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

import { MANAGEMENT, TICKET, TRANSFER } from '../fixtures/ticket-management.test-fixtures';

import { passToSend, SendPass } from './SendPass';

import type { ManagedTicket } from '@c1rcle/contracts';

const { post } = vi.hoisted(() => ({ post: vi.fn<(...args: unknown[]) => Promise<unknown>>() }));
vi.mock('@/lib/bff/bff-client', () => ({
  bffClient: { post: (...args: unknown[]) => post(...args) },
}));
beforeEach(() => {
  post.mockReset();
});

function renderSend(change: Partial<ManagedTicket> = {}, readState: 'ready' | 'failed' = 'ready') {
  const management = { ...MANAGEMENT, ...change };
  const changed = vi.fn();
  render(
    <SendPass
      tickets={[{ ...TICKET, management }]}
      index={0}
      management={management}
      readState={readState}
      onPick={vi.fn()}
      onRetry={vi.fn()}
      onBack={vi.fn()}
      onChanged={changed}
    />,
  );
  return changed;
}
const pending = { pendingTransfer: TRANSFER, canTransfer: false };
function review() {
  fireEvent.change(screen.getByRole('textbox', { name: 'Who’s it for?' }), {
    target: { value: 'guest@example.test' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
}

it('shows the email again before it sends, and keeps the pass with its holder meanwhile', async () => {
  post.mockResolvedValue(TRANSFER);
  const changed = renderSend();
  review();
  expect(post).not.toHaveBeenCalled();
  expect(screen.getByRole('heading', { name: 'Is this email right?' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Send the pass' }));
  expect(
    await screen.findByRole('heading', { name: 'Waiting for them to claim it' }),
  ).toBeInTheDocument();
  expect(screen.getByText(/pass stays with you until they accept/i)).toBeInTheDocument();
  expect(screen.getByText(/can’t check that the email arrived/i)).toBeInTheDocument();
  expect(changed).toHaveBeenCalledOnce();
  const input = post.mock.calls[0]?.[0] as { headers: Record<string, string> };
  expect(input).toMatchObject({
    path: `/api/tickets/${MANAGEMENT.id}/transfers`,
    body: { recipientEmail: 'guest@example.test' },
  });
  expect(typeof input.headers['idempotency-key']).toBe('string');
});

it('reuses the key when the same send is tried again, and not for another address', async () => {
  post.mockRejectedValue(new Error('offline'));
  renderSend();
  const keys = () =>
    post.mock.calls.map(
      ([input]) => (input as { headers: Record<string, string> }).headers['idempotency-key'],
    );
  review();
  fireEvent.click(screen.getByRole('button', { name: 'Send the pass' }));
  await screen.findByRole('alert');
  fireEvent.click(screen.getByRole('button', { name: 'Send the pass' }));
  await screen.findByRole('alert');
  expect(keys()[1]).toBe(keys()[0]);
  fireEvent.click(screen.getByRole('button', { name: 'Change the email' }));
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'other@example.test' } });
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  fireEvent.click(screen.getByRole('button', { name: 'Send the pass' }));
  await screen.findByRole('alert');
  expect(keys()[2]).not.toBe(keys()[0]);
});

it('restores a pending invite without guessing who it was for', () => {
  renderSend(pending);
  expect(
    screen.getByRole('link', { name: new RegExp(`ticket-transfer/${TRANSFER.id}`) }),
  ).toHaveAttribute('href', `${window.location.origin}/ticket-transfer/${TRANSFER.id}`);
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
});

it('asks before taking a pass back', async () => {
  post.mockResolvedValue({ transfer: { ...TRANSFER, status: 'cancelled' } });
  renderSend(pending);
  fireEvent.click(screen.getByRole('button', { name: 'Take it back' }));
  expect(post).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Yes, take it back' }));
  expect(await screen.findByText('The pass is yours again.')).toBeInTheDocument();
});

it('never says a pass came back when it was already accepted', async () => {
  post.mockResolvedValue({ transfer: { ...TRANSFER, status: 'accepted' } });
  renderSend(pending);
  fireEvent.click(screen.getByRole('button', { name: 'Take it back' }));
  fireEvent.click(screen.getByRole('button', { name: 'Yes, take it back' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('already accepted');
  expect(screen.queryByText('The pass is yours again.')).not.toBeInTheDocument();
});

it('asks for the email again without claiming it arrived', async () => {
  post.mockResolvedValue({ requested: true });
  renderSend(pending);
  fireEvent.click(screen.getByRole('button', { name: 'Send the email again' }));
  expect(await screen.findByRole('status')).toHaveTextContent('can’t check that it arrived');
  const input = post.mock.calls[0]?.[0] as { headers: Record<string, string> };
  expect(typeof input.headers['idempotency-key']).toBe('string');
});

it('copies the invite link', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  renderSend(pending);
  fireEvent.click(screen.getByRole('button', { name: 'Copy link' }));
  expect(writeText).toHaveBeenCalledWith(
    `${window.location.origin}/ticket-transfer/${TRANSFER.id}`,
  );
  expect(await screen.findByRole('status')).toHaveTextContent('Link copied');
});

it('offers no form when a pass can’t be sent, or couldn’t be checked', () => {
  renderSend({
    canTransfer: false,
    transferUnavailableReason: 'Free RSVPs cannot be transferred.',
  });
  expect(screen.getByRole('status')).toHaveTextContent('Free RSVPs cannot be transferred');
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
});

it('waits for a fresh check before anything can be sent', () => {
  renderSend({}, 'failed');
  expect(screen.getByRole('alert')).toHaveTextContent('couldn’t check this pass');
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
});

it('picks a spare pass before the guest’s own', () => {
  const own = { ...TICKET, management: MANAGEMENT };
  const sent = { ...own, id: 'b', management: { ...MANAGEMENT, ...pending } };
  const spare = { ...own, id: 'c' };
  expect(passToSend([own], 0)).toBe(0);
  expect(passToSend([own, sent, spare], 0)).toBe(2);
  expect(passToSend([own, spare, { ...own, id: 'd' }], 2)).toBe(2);
});
