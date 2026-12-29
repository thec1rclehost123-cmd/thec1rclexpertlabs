import { expect, it } from 'vitest';

import { MANAGEMENT, TICKET } from './fixtures/ticket-management.test-fixtures';
import { deadlineText, holderOf, orderChip, passCount, whenOf } from './order-view';

import type { UserTicketItem } from './types/tickets.types';
import type { ManagedTicket } from '@c1rcle/contracts';

const pass = (
  status: UserTicketItem['status'],
  management: Partial<ManagedTicket> = {},
): UserTicketItem => ({ ...TICKET, status, management: { ...MANAGEMENT, ...management } });
const review = { id: 'r', status: 'open' as const, requestedAt: '2026-11-04T00:00:00.000Z' };

it('gives an order one honest status', () => {
  expect(orderChip([pass('active')]).label).toBe('Confirmed');
  expect(orderChip([pass('active')], { changed: true }).label).toBe('Details changed');
  expect(orderChip([pass('postponed')]).label).toBe('Postponed');
  expect(orderChip([pass('active', { eventStatus: 'postponed' })]).label).toBe('Postponed');
  expect(orderChip([pass('processing')]).tone).toBe('wait');
  expect(orderChip([pass('active', { refundReview: review })]).label).toBe('Refund requested');
  expect(orderChip([pass('active', { ownership: 'transferred' })]).label).toBe('Sent');
  expect(orderChip([pass('used')], { past: true }).label).toBe('Checked in');
  expect(orderChip([pass('active')], { past: true }).label).toBe('Finished');
});

it('looks past refunded passes until none are left', () => {
  expect(orderChip([pass('active'), pass('refunded')]).label).toBe('Confirmed');
  expect(orderChip([pass('refunded')], { past: true }).label).toBe('Refunded');
  expect(orderChip([pass('refunded', { eventStatus: 'cancelled' })]).label).toBe(
    'Cancelled, refunded',
  );
  // Cancelled alone never claims that money came back.
  expect(orderChip([pass('cancelled', { eventStatus: 'cancelled' })]).label).toBe('Cancelled');
  expect(orderChip([pass('refund_pending')]).label).toBe('Refund on its way');
});

it('counts passes that still work', () => {
  expect(passCount([pass('active'), pass('active')])).toBe('2 passes');
  expect(passCount([pass('active'), pass('refunded')])).toBe('1 pass');
  expect(passCount([pass('active', { unitKind: 'free_rsvp' })])).toBe('Free entry');
});

it('writes dates in India time, and none for a postponed night', () => {
  expect(whenOf('2026-12-10T16:30:00.000Z').time).toBe('10 PM');
  expect(whenOf('2026-12-10T16:30:00.000Z', true)).toMatchObject({ known: false, time: '' });
  expect(whenOf(null).known).toBe(false);
  const now = Date.parse('2026-12-10T06:00:00.000Z');
  expect(deadlineText('2026-12-10T15:30:00.000Z', now)).toBe('9 PM today');
  expect(deadlineText('2026-12-11T15:30:00.000Z', now)).toMatch(/^9 PM, Fri/);
});

it('never puts a name on a pass nobody holds', () => {
  expect(holderOf({ ...TICKET, custody: 'unassigned' })).toBe('No name yet');
  expect(holderOf(pass('active', { ownership: 'transferred', holderName: 'Tara' }))).toBe('Tara');
});
