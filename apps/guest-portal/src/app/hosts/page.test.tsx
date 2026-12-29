import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import HostsPage from './page';

const { loadExploreEvents } = vi.hoisted(() => ({ loadExploreEvents: vi.fn() }));

vi.mock('@/features/explore/explore-data', () => ({ loadExploreEvents }));

const { refresh } = vi.hoisted(() => ({ refresh: vi.fn() }));

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));

vi.mock('next/image', () => ({
  default: ({
    alt,
    fill: _fill,
    preload: _preload,
    unoptimized: _unoptimized,
    ...props
  }: React.ComponentProps<'img'> & {
    fill?: boolean;
    preload?: boolean;
    unoptimized?: boolean;
  }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} {...props} />
  ),
}));

const event = {
  id: 'event-1',
  slug: 'late-night',
  title: 'Late Night Sessions',
  category: 'Live Music',
  image: 'https://images.example.test/event.jpg',
  startsAt: '2026-11-01T20:00:00.000Z',
  venueId: 'venue-1',
  venueSlug: 'the-loft',
  venue: 'The Loft',
  city: 'Pune',
  cityKey: 'pune',
  price: null,
  availability: 'available' as const,
  availableQuantity: 8,
};

describe('HostsPage', () => {
  it('builds the venue directory from real public events and keeps host data honest', async () => {
    loadExploreEvents.mockResolvedValue([event, { ...event, id: 'event-2', slug: 'after-hours' }]);

    render(await HostsPage());

    expect(
      screen.getByRole('heading', { level: 1, name: 'Discover hosts & venues' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('searchbox', { name: 'Search venues, cities or events' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'The Loft, Pune, 2 events' })).toHaveAttribute(
      'href',
      '/venue/the-loft',
    );

    fireEvent.click(screen.getByRole('tab', { name: 'Hosts' }));
    expect(screen.getByText('No hosts to show yet')).toBeInTheDocument();
    expect(screen.queryByText(/TABLES AVAILABLE/i)).not.toBeInTheDocument();
  });

  it('filters venues on the same page by venue, city, or event', async () => {
    loadExploreEvents.mockResolvedValue([
      event,
      { ...event, id: 'event-2', slug: 'after-hours', title: 'After Hours' },
      {
        ...event,
        id: 'event-3',
        title: 'Sunset Set',
        venueId: 'venue-2',
        venueSlug: 'sea-room',
        venue: 'Sea Room',
        city: 'Mumbai',
      },
    ]);

    render(await HostsPage());
    const search = screen.getByRole('searchbox', { name: 'Search venues, cities or events' });
    const loft = () => screen.queryByRole('link', { name: /The Loft/ });
    const seaRoom = () => screen.queryByRole('link', { name: /Sea Room/ });

    fireEvent.change(search, { target: { value: ' sea ' } });
    expect(seaRoom()).toBeInTheDocument();
    expect(loft()).not.toBeInTheDocument();

    fireEvent.change(search, { target: { value: 'PUNE' } });
    expect(loft()).toBeInTheDocument();
    expect(seaRoom()).not.toBeInTheDocument();

    fireEvent.change(search, { target: { value: 'after hours' } });
    expect(loft()).toHaveTextContent('After Hours');
    expect(seaRoom()).not.toBeInTheDocument();

    fireEvent.change(search, { target: { value: 'nowhere' } });
    expect(screen.getByText('No venues for “nowhere”')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(loft()).toBeInTheDocument();
    expect(seaRoom()).toBeInTheDocument();
  });

  it('shows a retry-friendly feed state instead of inventing venues when discovery fails', async () => {
    loadExploreEvents.mockRejectedValue(new Error('offline'));

    render(await HostsPage());

    expect(
      screen.getByRole('heading', { name: 'We couldn’t load the venues' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(refresh).toHaveBeenCalledOnce();
  });

  it('says so when there are no venues, and never shows a follow button', async () => {
    loadExploreEvents.mockResolvedValue([]);
    const { unmount } = render(await HostsPage());
    expect(screen.getByRole('heading', { name: 'No venues yet' })).toBeInTheDocument();
    unmount();

    loadExploreEvents.mockResolvedValue([event]);
    render(await HostsPage());
    expect(screen.queryByRole('button', { name: /follow/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/followers/i)).not.toBeInTheDocument();
  });

  it('moves between the tabs with the arrow keys', async () => {
    loadExploreEvents.mockResolvedValue([event]);
    render(await HostsPage());
    fireEvent.keyDown(screen.getByRole('tab', { name: 'Venues' }), { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { name: 'Hosts' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Hosts' })).toHaveFocus();
  });
});
