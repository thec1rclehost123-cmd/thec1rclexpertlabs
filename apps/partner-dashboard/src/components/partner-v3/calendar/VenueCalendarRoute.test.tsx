import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiClientError } from '@c1rcle/api-client';

import { VenueCalendarRoute } from './VenueCalendarRoute';

import type { CreateVenueBlockInput } from '@/lib/calendar/venue-calendar-repository';

type Block = (input: CreateVenueBlockInput) => Promise<void>;

const mocks = vi.hoisted(() => {
  const screen: { block?: Block } = {};
  return {
    blockVenueDate: vi.fn<(options: { idempotencyKey: string }) => Promise<void>>(),
    screen,
  };
});

vi.mock('@/lib/calendar/use-venue-calendar', () => ({
  useVenueCalendar: () => ({
    data: { venue: { id: 'venue-1' }, calendar: {} },
    loading: false,
    error: null,
    retry: vi.fn(),
  }),
}));
vi.mock('@/lib/calendar/venue-calendar-repository', () => ({
  blockVenueDate: mocks.blockVenueDate,
  currentMonthKey: () => '2026-12',
}));
vi.mock('./VenueCalendarScreen', () => ({
  VenueCalendarScreen: ({ onBlockDate }: { onBlockDate: Block }) => {
    mocks.screen.block = onBlockDate;
    return null;
  },
}));

const input = {} as CreateVenueBlockInput;
const failure = (code: ApiClientError['code'], status: number) =>
  new ApiClientError({
    code,
    message: 'No',
    status,
    requestId: undefined,
    fieldErrors: undefined,
  });

async function blockTwice(firstFailure: Error): Promise<(string | undefined)[]> {
  mocks.blockVenueDate.mockRejectedValueOnce(firstFailure).mockResolvedValueOnce(undefined);
  render(<VenueCalendarRoute organizationId="org-1" />);
  const { block } = mocks.screen;
  if (!block) throw new Error('The calendar screen did not render');
  await expect(block(input)).rejects.toBe(firstFailure);
  await block(input);
  return mocks.blockVenueDate.mock.calls.map(([options]) => options.idempotencyKey);
}

describe('VenueCalendarRoute block date', () => {
  beforeEach(() => {
    mocks.blockVenueDate.mockReset();
  });

  it('sends a corrected date as a new request after a refusal', async () => {
    const [first, second] = await blockTwice(failure('validation', 400));
    expect(second).not.toBe(first);
  });

  it('repeats the same request after a network failure, so nothing is blocked twice', async () => {
    const [first, second] = await blockTwice(failure('network', 0));
    expect(second).toBe(first);
  });
});
