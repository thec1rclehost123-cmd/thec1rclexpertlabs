import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { TicketsGuestView } from '../../features/tickets/components/TicketsGuestView';
import { ticketsFixture } from '../../features/tickets/fixtures/tickets.fixture';

import TicketsPage from './page';

vi.mock('@/lib/auth/require-session', () => ({
  requireGuestSession: vi.fn(() => Promise.resolve({ user: { id: 'test-user' } })),
}));

vi.mock('@/lib/account/account-data', async () => {
  const fixture = await import('../../features/tickets/fixtures/tickets.fixture');
  return { getTicketWallet: () => Promise.resolve(fixture.ticketsFixture.userWallet) };
});

describe('TicketsPage fixture wallet', () => {
  it('renders the logged-out guest ticket showcase without wallet passes', () => {
    render(
      <TicketsGuestView
        headline={ticketsFixture.headline}
        tagline={ticketsFixture.tagline}
        items={ticketsFixture.items}
      />,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'TICKETS' })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'YOUR PASS TO THE CIRCLE' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Select VIP ticket tier' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'LOGIN TO ACCESS' })).toHaveAttribute('href', '/login');
    expect(screen.queryByText('AFTER HOURS: TECHNO RITUAL')).not.toBeInTheDocument();
    expect(screen.queryByText('NEON RITUAL VOL. 3')).not.toBeInTheDocument();
  });

  it('shows the wallet to a signed-in guest right after a page load', async () => {
    render(await TicketsPage());

    expect(screen.queryByText('LOGIN TO ACCESS')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'CURRENT PASSES' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'HISTORY' })).toBeInTheDocument();
    expect(screen.getByText('AFTER HOURS: TECHNO RITUAL')).toBeInTheDocument();
    expect(screen.getByText('NEON RITUAL VOL. 3')).toBeInTheDocument();
  });

  it('switches to history tab and displays past tickets', async () => {
    render(await TicketsPage());

    const historyTab = screen.getByRole('button', { name: 'HISTORY' });
    fireEvent.click(historyTab);

    expect(screen.getByText('KINETIC NIGHTS VOL. 4')).toBeInTheDocument();
  });

  it('opens a deliberately non-scannable ticket preview', async () => {
    render(await TicketsPage());

    const viewPassButtons = screen.getAllByRole('button', { name: 'VIEW PASS PREVIEW' });
    const firstBtn = viewPassButtons[0];
    expect(firstBtn).toBeDefined();
    if (firstBtn) {
      fireEvent.click(firstBtn);
    }

    expect(screen.getByText(/DECORATIVE PASS PREVIEW/i)).toBeInTheDocument();
    expect(screen.getByText(/NOT VALID FOR ENTRY/i)).toBeInTheDocument();

    const closeBtn = screen.getByRole('button', { name: 'Close ticket view' });
    fireEvent.click(closeBtn);
  });
});
