import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { HelpClient } from './help-client';

const { get, post } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('@c1rcle/api-client', () => ({
  createApiClient: () => ({ get, post }),
  isApiClientError: () => false,
}));

const ticket = (id: string, subject: string, status = 'open') => ({
  id,
  subject,
  description: `Description of ${subject}`,
  category: 'technical',
  priority: 'medium',
  status,
  messages: [],
  createdAt: '2026-12-06T00:00:00.000Z',
  updatedAt: '2026-12-07T00:00:00.000Z',
});
const first = ticket('t1', 'First');
const second = ticket('t2', 'Second');
const booked = {
  orderId: 'ord_1',
  eventTitle: 'Red Lamp',
  startsAt: '2026-12-26T16:30:00.000Z',
  bookingReference: 'C1-4821',
};

type Answers = Partial<Record<'list' | 't1' | 't2' | 'nights', () => Promise<unknown>>>;
function answer(answers: Answers = {}) {
  get.mockImplementation(({ path }: { path: string }) => {
    if (path.endsWith('/booking-tickets'))
      return (answers.nights ?? (() => Promise.resolve({ items: [booked, booked] })))();
    if (path.endsWith('/t1')) return (answers.t1 ?? (() => Promise.resolve(first)))();
    if (path.endsWith('/t2')) return (answers.t2 ?? (() => Promise.resolve(second)))();
    return (answers.list ?? (() => Promise.resolve({ items: [first, second] })))();
  });
}

const openFirst = async () => {
  fireEvent.click(await screen.findByRole('button', { name: /^First/ }));
};
const goBack = () => {
  fireEvent.click(screen.getByRole('button', { name: 'Back to your requests' }));
};

describe('support requests', () => {
  beforeEach(() => {
    get.mockReset();
    post.mockReset();
    answer();
  });

  it('lists existing requests without pressing Refresh, and a request opens and closes', async () => {
    render(<HelpClient />);
    await openFirst();
    expect(await screen.findByText('Description of First')).toBeInTheDocument();
    goBack();
    expect(screen.queryByText('Description of First')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Write to us' })).toBeInTheDocument();
  });

  it('keeps the last opened request when an earlier one answers late, with its own draft', async () => {
    let answerFirst: (value: unknown) => void = () => undefined;
    answer({
      t1: () =>
        new Promise((resolve) => {
          answerFirst = resolve;
        }),
    });
    render(<HelpClient />);
    await openFirst();
    goBack();
    fireEvent.click(screen.getByRole('button', { name: /^Second/ }));
    expect(await screen.findByText('Description of Second')).toBeInTheDocument();
    answerFirst(first);
    await waitFor(() => {
      expect(screen.getByLabelText('Reply')).toHaveValue('');
    });
    expect(screen.getByText('Description of Second')).toBeInTheDocument();
    expect(screen.queryByText('Description of First')).not.toBeInTheDocument();
  });

  it('says why a request could not be opened, and tries again', async () => {
    answer({ t1: () => Promise.reject(new Error('offline')) });
    render(<HelpClient />);
    await openFirst();
    expect(await screen.findByRole('alert')).toHaveTextContent('We couldn’t open this request.');
    answer();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Description of First')).toBeInTheDocument();
  });

  it('says when the requests could not be loaded, and keeps the form', async () => {
    answer({ list: () => Promise.reject(new Error('down')) });
    render(<HelpClient />);
    expect(await screen.findByText('We couldn’t load your requests.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Send' })).toBeEnabled();
    answer();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('button', { name: /^First/ })).toBeInTheDocument();
  });

  it('asks for a few words before sending anything', async () => {
    render(<HelpClient />);
    await screen.findByRole('button', { name: /^First/ });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Tell us what happened first.');
    fireEvent.change(screen.getByLabelText('What happened'), { target: { value: 'Help' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Tell us a little more');
    expect(post).not.toHaveBeenCalled();
  });

  it('sends the topic, night and booking number, then opens the request', async () => {
    post.mockResolvedValue(ticket('t3', 'Payments and refunds, Red Lamp'));
    render(<HelpClient />);
    fireEvent.change(await screen.findByLabelText('Which night'), { target: { value: 'ord_1' } });
    fireEvent.change(screen.getByLabelText('What it’s about'), { target: { value: 'payment' } });
    fireEvent.change(screen.getByLabelText('What happened'), {
      target: { value: ' I paid but got no ticket. ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));

    expect(await screen.findByText('Sent. We’ll reply here.')).toBeInTheDocument();
    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith(
      expect.objectContaining({
        path: '/api/help/tickets',
        body: {
          subject: 'Payments and refunds, Red Lamp',
          description: 'I paid but got no ticket.\n\nBooking: Red Lamp, Sat, 26 Dec, C1-4821',
          category: 'billing',
          priority: 'medium',
        },
      }),
    );
  });

  it('keeps the message when sending fails', async () => {
    post.mockRejectedValue(new Error('down'));
    render(<HelpClient requestType="account-deletion" />);
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(await screen.findByText(/We couldn’t send your message/)).toBeInTheDocument();
    expect(screen.getByLabelText('What happened')).not.toHaveValue('');
    expect(post).toHaveBeenCalledWith(
      expect.objectContaining({
        body: expect.objectContaining({
          subject: 'Account deletion request',
          category: 'account',
        }) as unknown,
      }),
    );
  });

  it('keeps the draft when a reply fails, and offers no reply once a request is closed', async () => {
    post.mockRejectedValue(new Error('down'));
    answer({ t2: () => Promise.resolve(ticket('t2', 'Second', 'closed')) });
    render(<HelpClient />);
    await openFirst();
    fireEvent.change(await screen.findByLabelText('Reply'), { target: { value: 'Any news?' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send reply' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('We couldn’t send your reply.');
    expect(screen.getByLabelText('Reply')).toHaveValue('Any news?');
    goBack();
    fireEvent.click(screen.getByRole('button', { name: /^Second/ }));
    expect(await screen.findByText(/This request is closed/)).toBeInTheDocument();
    expect(screen.queryByLabelText('Reply')).not.toBeInTheDocument();
  });
});

describe('help questions', () => {
  beforeEach(() => {
    answer();
  });

  it('finds answers by any word in them, and says when nothing matches', async () => {
    render(<HelpClient />);
    await screen.findByRole('button', { name: /^First/ });
    const search = screen.getByLabelText('Search help');
    fireEvent.change(search, { target: { value: 'BOOKING FEE' } });
    expect(screen.getByRole('button', { name: 'How refunds work' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'What ID do I need?' })).not.toBeInTheDocument();
    fireEvent.change(search, { target: { value: 'spaceship' } });
    expect(screen.getByText('Nothing on “spaceship”')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(screen.getByRole('button', { name: 'What ID do I need?' })).toBeInTheDocument();
  });
});
