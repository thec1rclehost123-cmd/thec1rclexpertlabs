import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { HelpClient } from './help-client';

const { get, post } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('@c1rcle/api-client', () => ({
  createApiClient: () => ({ get, post }),
  isApiClientError: () => false,
}));

const ticket = (id: string, subject: string) => ({
  id,
  subject,
  description: `Description of ${subject}`,
  category: 'technical',
  priority: 'medium',
  status: 'open',
  messages: [],
  updatedAt: '2026-12-07T00:00:00.000Z',
});
const first = ticket('t1', 'First');
const second = ticket('t2', 'Second');

describe('support tickets', () => {
  beforeEach(() => {
    get.mockReset();
    post.mockReset();
    get.mockImplementation(({ path }: { path: string }) =>
      Promise.resolve(
        path.endsWith('/t1') ? first : path.endsWith('/t2') ? second : { items: [first, second] },
      ),
    );
  });

  it('lists existing tickets without pressing Refresh, and a ticket opens and closes', async () => {
    render(<HelpClient />);
    const row = await screen.findByRole('button', { name: /^First/ });
    fireEvent.click(row);
    expect(await screen.findByText('Description of First')).toBeInTheDocument();
    fireEvent.click(row);
    expect(screen.queryByText('Description of First')).not.toBeInTheDocument();
  });

  it('keeps the last opened ticket when an earlier one answers late, with its own draft', async () => {
    let answerFirst: (value: unknown) => void = () => undefined;
    get.mockImplementation(({ path }: { path: string }) =>
      path.endsWith('/t1')
        ? new Promise((resolve) => {
            answerFirst = resolve;
          })
        : Promise.resolve(path.endsWith('/t2') ? second : { items: [first, second] }),
    );
    render(<HelpClient />);
    fireEvent.click(await screen.findByRole('button', { name: /^First/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Second/ }));
    expect(await screen.findByText('Description of Second')).toBeInTheDocument();
    answerFirst(first);
    await waitFor(() => {
      expect(screen.getByPlaceholderText('Add a reply…')).toHaveValue('');
    });
    expect(screen.getByText('Description of Second')).toBeInTheDocument();
    expect(screen.queryByText('Description of First')).not.toBeInTheDocument();
  });

  it('says why a ticket could not be opened', async () => {
    get.mockImplementation(({ path }: { path: string }) =>
      path.endsWith('/t1')
        ? Promise.reject(new Error('offline'))
        : Promise.resolve({ items: [first] }),
    );
    render(<HelpClient />);
    fireEvent.click(await screen.findByRole('button', { name: /^First/ }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to load the ticket.');
  });
});
