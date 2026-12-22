import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { fixturePartnerDataSource } from '@/data/fixture-partner-data-source';

import { PromoterEventsScreen } from './PromoterEventsScreen';

const replace = vi.fn();

vi.mock('next/navigation', () => ({
  usePathname: () => '/partner/promoter/events',
  useRouter: () => ({ replace }),
}));

vi.mock('@c1rcle/icons', () => {
  const Icon = () => <svg aria-hidden="true" />;
  return {
    CalendarIcon: Icon,
    CheckIcon: Icon,
    ChevronDownIcon: Icon,
    ForwardIcon: Icon,
    LinkIcon: Icon,
    LocationIcon: Icon,
    SearchIcon: Icon,
    TimeIcon: Icon,
  };
});

describe('PromoterEventsScreen', () => {
  beforeEach(() => {
    replace.mockReset();
  });

  it('renders Discover as the default view with promoter-only access actions', async () => {
    const data = await fixturePartnerDataSource.getPromoterEvents();
    render(<PromoterEventsScreen data={data} />);

    expect(screen.getByRole('heading', { name: 'Events' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Discover/ })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: /Linked Events/ })).toHaveTextContent('4');
    expect(screen.getByPlaceholderText('Search events, venues, or categories')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Event city' })).toHaveTextContent('All Cities');
    expect(screen.getByRole('region', { name: 'Discover events' })).toBeInTheDocument();
    expect(screen.getByText('Eclipse Royale')).toBeInTheDocument();
    expect(screen.getByText('Request Pending')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Explore event/ }).length).toBeGreaterThan(0);
    expect(screen.queryByRole('link', { name: /create event/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /slot requests/i })).not.toBeInTheDocument();
  });

  it('supports linked-event tabs, search, and city filtering with URL-backed state', async () => {
    const user = userEvent.setup();
    const data = await fixturePartnerDataSource.getPromoterEvents();
    render(<PromoterEventsScreen data={data} />);

    await user.click(screen.getByRole('tab', { name: /Linked Events/ }));
    expect(screen.getByRole('region', { name: 'Linked events' })).toBeInTheDocument();
    expect(screen.getByText('Nova Nexus')).toBeInTheDocument();
    expect(replace).toHaveBeenLastCalledWith('/partner/promoter/events?tab=linked', {
      scroll: false,
    });

    await user.type(screen.getByPlaceholderText('Search events, venues, or categories'), 'Nova');
    expect(screen.getByText('Nova Nexus')).toBeInTheDocument();
    expect(screen.queryByText('Event - 297')).not.toBeInTheDocument();
    expect(replace).toHaveBeenLastCalledWith('/partner/promoter/events?tab=linked&search=Nova', {
      scroll: false,
    });

    await user.click(screen.getByRole('tab', { name: /Discover/ }));
    await user.clear(screen.getByPlaceholderText('Search events, venues, or categories'));
    await user.click(screen.getByRole('combobox', { name: 'Event city' }));
    await user.click(screen.getByRole('option', { name: 'Mumbai' }));
    expect(screen.getByText('Retro Fridays')).toBeInTheDocument();
    expect(screen.queryByText('Eclipse Royale')).not.toBeInTheDocument();
    expect(replace).toHaveBeenLastCalledWith('/partner/promoter/events?city=Mumbai', {
      scroll: false,
    });
  });

  it('does not invent promotion access or referral metrics for API-backed events', async () => {
    const data = {
      dataStatus: 'api' as const,
      discoverCount: 1,
      linkedCount: 1,
      discoverTotal: 1,
      discoverHasMore: false,
      discoverEvents: [
        {
          id: 'evt_public',
          name: 'Public event',
          venue: 'Venue details unavailable',
          city: '',
          dateLabel: '20 Sep 2026',
          timeLabel: '11:30 PM',
          accessState: 'public' as const,
          artwork: { type: 'gradient' as const, value: 'placeholder' },
        },
      ],
      linkedEvents: [
        {
          id: 'evt_assigned',
          name: 'Assigned event',
          venue: 'Venue details unavailable',
          city: '',
          clicks: null,
          sales: null,
          commissionLabel: '15% commission',
          artwork: { type: 'gradient' as const, value: 'placeholder' },
        },
      ],
      invitations: [],
      referralLinks: [],
      referralLinksHaveMore: true,
    };
    render(<PromoterEventsScreen data={data} />);

    expect(screen.queryByRole('combobox', { name: 'Event city' })).not.toBeInTheDocument();
    expect(screen.getByText('Public listing')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Explore event/ })).toHaveAttribute(
      'href',
      '/partner/promoter/events/evt_public',
    );
    expect(
      screen.queryByRole('link', { name: /request promotion access/i }),
    ).not.toBeInTheDocument();

    await userEvent.setup().click(screen.getByRole('tab', { name: /Linked Events/ }));
    expect(screen.getByText(/first 100 referral links only/)).toBeInTheDocument();
    expect(screen.getByText(/Clicks unavailable/)).toBeInTheDocument();
    expect(screen.getByText(/sales unavailable/)).toBeInTheDocument();
    expect(screen.getByText('15% commission')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Assigned event linked event' })).toHaveAttribute(
      'href',
      '/partner/promoter/events/evt_assigned',
    );
  });
});
