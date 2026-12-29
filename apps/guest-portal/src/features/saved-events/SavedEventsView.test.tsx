import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

import { SavedEventsView } from './SavedEventsView';

const mocks = vi.hoisted(() => ({ put: vi.fn(), get: vi.fn() }));
vi.mock('./client', () => ({ savedClient: mocks }));
vi.mock('@/lib/bff/csrf', () => ({ csrfHeaders: () => ({ 'x-csrf-token': 'synthetic' }) }));
const page = {
  items: [
    {
      eventId: 'event-a',
      savedAt: '2026-11-04T00:00:00Z',
      event: {
        id: 'event-a',
        slug: 'night-a',
        title: 'Synthetic Night',
        startAt: '2099-12-01T18:00:00Z',
        status: 'published' as const,
        imageUrl: null,
      },
    },
  ],
  nextCursor: null,
};
const NOW = Date.parse('2026-11-05T00:00:00Z');
beforeEach(() => {
  mocks.put.mockReset();
  mocks.get.mockReset();
});
it('keeps the event when removing fails, removes it only once confirmed, and can put it back', async () => {
  render(<SavedEventsView initial={page} now={NOW} />);
  mocks.put.mockRejectedValueOnce(new Error('offline'));
  fireEvent.click(screen.getByRole('button', { name: 'Remove Synthetic Night from saved' }));
  expect(await screen.findByText(/couldn’t remove this/)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Synthetic Night/ })).toHaveAttribute(
    'href',
    '/event/night-a',
  );
  mocks.put.mockResolvedValueOnce({ saved: false });
  fireEvent.click(screen.getByRole('button', { name: 'Remove Synthetic Night from saved' }));
  expect(await screen.findByText('Removed')).toBeInTheDocument();
  mocks.put.mockResolvedValueOnce({ saved: true });
  fireEvent.click(screen.getByRole('button', { name: 'Put Synthetic Night back' }));
  expect(
    await screen.findByRole('button', { name: 'Remove Synthetic Night from saved' }),
  ).toBeInTheDocument();
  expect(mocks.put).toHaveBeenLastCalledWith(expect.objectContaining({ body: { saved: true } }));
});
it('shows no copied event details when the canonical event becomes inaccessible', () => {
  render(
    <SavedEventsView
      initial={{
        items: [{ eventId: 'event-a', savedAt: page.items[0]!.savedAt, event: null }],
        nextCursor: null,
      }}
      now={NOW}
    />,
  );
  expect(screen.getByText('This event isn’t available any more')).toBeInTheDocument();
  expect(screen.queryByText('Synthetic Night')).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Remove this event from saved' })).toBeInTheDocument();
});
