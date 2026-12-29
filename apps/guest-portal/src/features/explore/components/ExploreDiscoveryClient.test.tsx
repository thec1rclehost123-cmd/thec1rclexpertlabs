import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ExploreDiscoveryClient } from './ExploreDiscoveryClient';

vi.mock('next/navigation', () => ({
  usePathname: () => '/explore',
  useRouter: () => ({ refresh: vi.fn() }),
}));

const event = {
  id: 'evt_blue',
  slug: 'blue-room',
  title: 'Blue Room',
  category: 'House',
  image: '/blue-room.jpg',
  startsAt: '2026-10-26T14:30:00.000Z',
  venue: 'Blue Room',
  city: 'Pune',
  cityKey: 'pune',
  venueId: null,
  venueSlug: null,
  price: { amountPaise: 10_000, currency: 'INR' as const },
  availability: 'available' as const,
  availableQuantity: 3,
};

describe('ExploreDiscoveryClient URL state', () => {
  it('keeps deep-link search filtering while exposing only the visible filter controls', async () => {
    render(
      <ExploreDiscoveryClient
        events={[event]}
        cities={[
          { label: 'All Cities', value: '' },
          { label: 'Pune', value: 'pune' },
        ]}
        initialFilters={{ search: 'blue', city: '', category: '', date: 'any', sort: 'soonest' }}
      />,
    );

    expect(
      screen.getByRole('heading', { level: 1, name: 'What’s on in All cities' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('1 event');
    expect(screen.queryByText('Explore events', { selector: 'p' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^Blue Room/ })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Coming up' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'This weekend' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Free experiences' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Browse by venue' })).not.toBeInTheDocument();
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();

    fireEvent.change(screen.getByRole('combobox', { name: 'City' }), { target: { value: 'pune' } });

    await waitFor(() => {
      expect(window.location.pathname).toBe('/explore');
      expect(new URLSearchParams(window.location.search).get('q')).toBe('blue');
      expect(new URLSearchParams(window.location.search).get('city')).toBe('pune');
    });
  });

  const cities = [
    { label: 'All Cities', value: '' },
    { label: 'Pune', value: 'pune' },
  ];
  const filters = {
    search: '',
    city: '',
    category: '',
    date: 'any' as const,
    sort: 'soonest' as const,
  };

  it('shows a hidden search from the address bar and lets it be cleared', () => {
    render(
      <ExploreDiscoveryClient
        events={[event]}
        cities={cities}
        initialFilters={{ ...filters, search: 'nothing like it' }}
      />,
    );
    expect(screen.getByRole('heading', { name: 'No events match' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear search for nothing like it' }));
    expect(screen.getByRole('link', { name: /^Blue Room/ })).toBeInTheDocument();
  });

  it('says so when a city has no events, hides the featured nights, and offers the live city', () => {
    render(
      <ExploreDiscoveryClient
        events={[event]}
        cities={cities}
        initialFilters={{ ...filters, city: 'goa' }}
        hero={<p>Featured</p>}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Not in Goa yet' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'City' })).toHaveDisplayValue('Goa');
    expect(screen.queryByText('Featured')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'See Pune' }));
    expect(screen.getByRole('link', { name: /^Blue Room/ })).toBeInTheDocument();
    expect(screen.getByText('Featured')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
  });

  it('has a plain message when there are no events at all', () => {
    render(<ExploreDiscoveryClient events={[]} cities={[]} initialFilters={filters} />);
    expect(screen.getByRole('heading', { name: 'No events yet' })).toBeInTheDocument();
  });
});
