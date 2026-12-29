import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { OfflineNotice } from './OfflineNotice';

const push = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

let connected = true;
function connection(on: boolean) {
  connected = on;
  act(() => {
    window.dispatchEvent(new Event(on ? 'online' : 'offline'));
  });
}

const elsewhere = '/explore?city=pune';
const page = (
  <>
    <a href={elsewhere}>Explore</a>
    <a href="#refunds">Same page</a>
    <OfflineNotice />
  </>
);

describe('OfflineNotice', () => {
  beforeEach(() => {
    connected = true;
    push.mockReset();
    vi.spyOn(navigator, 'onLine', 'get').mockImplementation(() => connected);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows while offline and leaves by itself', () => {
    render(page);
    expect(screen.queryByText('You’re offline')).not.toBeInTheDocument();
    connection(false);
    expect(screen.getByRole('status')).toHaveTextContent('You’re offline');
    connection(true);
    expect(screen.queryByText('You’re offline')).not.toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  it('stops a tap on another page, then opens it once the connection is back', () => {
    render(page);
    connection(false);
    expect(fireEvent.click(screen.getByText('Explore'))).toBe(false);
    expect(screen.getByRole('dialog', { name: 'You’re offline' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.getByText(/Still no connection/)).toBeInTheDocument();
    connection(true);
    expect(push).toHaveBeenCalledExactlyOnceWith('/explore?city=pune');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('goes back to the page as it was, and forgets the tap', () => {
    render(page);
    connection(false);
    fireEvent.click(screen.getByText('Explore'));
    fireEvent.click(screen.getByRole('button', { name: 'Go back' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    connection(true);
    expect(push).not.toHaveBeenCalled();
  });

  it('leaves links alone when online, and links within the page always', () => {
    render(page);
    fireEvent.click(screen.getByText('Explore'));
    connection(false);
    fireEvent.click(screen.getByText('Same page'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
