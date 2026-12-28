import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiClientError } from '@c1rcle/api-client';

import { isEventLocked } from './event-editability';
import { isEventNotEditableError } from './event-not-editable-error';

const get = vi.hoisted(() => vi.fn());
vi.mock('@/lib/api/client', () => ({ apiClient: { get } }));

const conflict = () =>
  new ApiClientError({
    code: 'conflict',
    message: 'Conflict',
    status: 409,
    requestId: undefined,
    fieldErrors: undefined,
  });

describe('isEventLocked', () => {
  it('locks only on an explicit false so older gateways keep Edit', () => {
    expect(isEventLocked({ editable: false })).toBe(true);
    expect(isEventLocked({ editable: true })).toBe(false);
    expect(isEventLocked({})).toBe(false);
  });
});

describe('isEventNotEditableError', () => {
  beforeEach(() => {
    get.mockReset();
  });

  it('accepts the contracted code without re-reading the event', async () => {
    const error = new ApiClientError({
      code: 'event_not_editable' as never,
      message: 'Cancelled',
      status: 409,
      requestId: undefined,
      fieldErrors: undefined,
    });
    await expect(isEventNotEditableError(error, 'org', 'evt')).resolves.toBe(true);
    expect(get).not.toHaveBeenCalled();
  });

  it.each([
    [{ editable: false, status: 'published' }, true],
    [{ status: 'cancelled' }, true],
    [{ editable: true, status: 'published' }, false],
  ])('re-reads the event once after a generic conflict (%j)', async (latest, expected) => {
    get.mockResolvedValueOnce(latest);
    await expect(isEventNotEditableError(conflict(), 'org', 'evt')).resolves.toBe(expected);
    expect(get).toHaveBeenCalledOnce();
    expect(get).toHaveBeenCalledWith(
      expect.objectContaining({
        path: '/api/v2/events/evt',
        headers: { 'x-organization-id': 'org' },
      }),
    );
  });

  it('ignores non-conflict failures and failed re-reads', async () => {
    await expect(isEventNotEditableError(new Error('x'), 'org', 'evt')).resolves.toBe(false);
    get.mockRejectedValueOnce(new Error('offline'));
    await expect(isEventNotEditableError(conflict(), 'org', 'evt')).resolves.toBe(false);
  });
});
