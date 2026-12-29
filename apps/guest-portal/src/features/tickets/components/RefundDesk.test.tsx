import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

import { MANAGEMENT, TICKET } from '../fixtures/ticket-management.test-fixtures';

import { RefundAsk, RefundAsked } from './RefundDesk';

const post = vi.hoisted(() => vi.fn());
vi.mock('@/lib/bff/bff-client', () => ({ bffClient: { post } }));
vi.mock('@/lib/bff/csrf', () => ({ csrfHeaders: () => ({ 'x-csrf-token': 'tok' }) }));
beforeEach(() => {
  post.mockReset();
});

function renderAsk() {
  const asked = vi.fn();
  render(
    <RefundAsk
      tickets={[{ ...TICKET, management: MANAGEMENT }]}
      index={0}
      management={MANAGEMENT}
      readState="ready"
      postponed={false}
      onPick={vi.fn()}
      onBack={vi.fn()}
      onAsked={asked}
    />,
  );
  return asked;
}
const why = (value: string) => {
  fireEvent.change(screen.getByLabelText('Why do you need a refund?'), { target: { value } });
  fireEvent.click(screen.getByRole('button', { name: 'Send request' }));
};

it('asks the team to review this exact pass, only once there is a reason', async () => {
  const review = { id: 'review-one', status: 'open', requestedAt: '2026-11-04T00:00:00.000Z' };
  post.mockResolvedValue(review);
  const asked = renderAsk();
  why('  ');
  expect(screen.getByRole('alert')).toHaveTextContent('Tell us why first.');
  expect(post).not.toHaveBeenCalled();
  why('Riya cannot attend');
  await waitFor(() => {
    expect(asked).toHaveBeenCalledWith(review);
  });
  expect(post).toHaveBeenCalledWith(
    expect.objectContaining({
      path: `/api/tickets/${MANAGEMENT.id}/refund-review`,
      body: { reason: 'Riya cannot attend' },
      headers: { 'x-csrf-token': 'tok' },
    }),
  );
});

it('keeps the form after a failed request and never claims it was sent', async () => {
  post.mockRejectedValue(new Error('network'));
  const asked = renderAsk();
  why('reason');
  await waitFor(() => {
    expect(screen.getByRole('alert')).toHaveTextContent('could not be sent');
  });
  expect(asked).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Send request' })).toBeEnabled();
});

it('shows a request in progress without promising money', () => {
  render(
    <RefundAsked
      review={{ id: 'r', status: 'in_progress', requestedAt: '2026-11-04T00:00:00.000Z' }}
      passName="your pass"
      onBack={vi.fn()}
    />,
  );
  expect(screen.getByRole('status')).toHaveTextContent('No money has been sent back yet.');
});
