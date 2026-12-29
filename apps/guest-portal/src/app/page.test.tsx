import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import HomePage, { revalidate } from '@/app/page';

import type { ExploreEvent } from '@/features/explore/types/explore.types';

const discovery = vi.hoisted(() => ({ events: [] as ExploreEvent[], error: false }));

vi.mock('@/features/explore/explore-data', () => ({
  loadExploreEvents: vi.fn(() =>
    discovery.error ? Promise.reject(new Error('gateway down')) : Promise.resolve(discovery.events),
  ),
}));

vi.mock('@/features/home/home-venue-photos', () => ({
  loadVenuePhotos: vi.fn(() => Promise.resolve(new Map())),
}));
vi.mock('@/features/home/scene-fonts', () => ({ sceneFontVariables: '' }));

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

const EVENT: ExploreEvent = {
  id: 'evt_1',
  slug: 'real-night',
  title: 'Real Night',
  category: 'Music',
  image: '/real-night.webp',
  startsAt: '2026-10-18T14:30:00.000Z',
  venueId: 'ven_1',
  venueSlug: 'skyline-social',
  venue: 'Skyline Social',
  city: 'Pune',
  cityKey: 'pune',
  price: { amountPaise: 99_900, currency: 'INR' },
  availability: 'available',
  availableQuantity: 20,
};

afterEach(() => {
  discovery.events = [];
  discovery.error = false;
});

describe('Home Page', () => {
  it('does not cache discovery content across event visibility changes', () => {
    expect(revalidate).toBe(0);
  });

  it('opens with a poster-first hero and connected discovery rail', async () => {
    discovery.events = [EVENT];
    render(await HomePage());

    expect(screen.getByRole('heading', { level: 1, name: 'THE C1RCLE' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Enter the C1RCLE' })).toHaveAttribute(
      'href',
      '/explore',
    );
    expect(screen.getByRole('heading', { name: 'Featured Events' })).toBeInTheDocument();
    expect(screen.getByText('Upcoming events')).toBeInTheDocument();
    expect(
      screen.queryByText('Explore upcoming events from C1RCLE venues and hosts.'),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/happening around you|your city's culture/i)).not.toBeInTheDocument();
    expect(
      screen
        .getAllByRole('link', { name: /^Real Night, / })
        .some((link) => link.getAttribute('href') === '/event/real-night'),
    ).toBe(true);
    expect(screen.queryByText('Neon Nights')).not.toBeInTheDocument();
  });

  it('orders scenes, nights, venues and moments, and links each to its page', async () => {
    discovery.events = [
      EVENT,
      ...[1, 2, 3].map((index) => ({
        ...EVENT,
        id: `evt_free_${String(index)}`,
        slug: `free-night-${String(index)}`,
        isFree: true,
      })),
    ];
    render(await HomePage());

    const momentsHeading = screen.getByRole('heading', { name: 'Moments we live for' });
    const venueHeading = screen.getByRole('heading', { name: 'Top venues' });
    const forYouHeading = screen.getByRole('heading', { name: 'For you' });
    const freeHeading = screen.getByRole('heading', { name: 'Free events' });
    const genreHeading = screen.getByRole('heading', { name: 'Choose your scene' });
    const eventsHeading = screen.getByRole('heading', { name: 'Featured Events' });
    const exploreVenue = screen.getByRole('link', {
      name: 'Explore events at Skyline Social, Pune',
    });

    const order = [
      eventsHeading,
      genreHeading,
      forYouHeading,
      freeHeading,
      venueHeading,
      momentsHeading,
    ];
    order.slice(1).forEach((heading, index) => {
      expect(
        (order[index] as Node).compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });
    expect(screen.getByRole('link', { name: 'Techno events' })).toHaveAttribute(
      'href',
      '/search?category=Techno',
    );
    expect(
      screen
        .getAllByRole('link', { name: /^Real Night, / })
        .some((link) => link.getAttribute('href') === '/event/real-night'),
    ).toBe(true);
    expect(exploreVenue).toHaveAttribute('href', '/venue/skyline-social');
  });

  it('shows an intentional empty state without fixture events', async () => {
    render(await HomePage());

    expect(screen.getByRole('heading', { name: 'No nights up yet' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Explore events' })).toHaveAttribute(
      'href',
      '/explore',
    );
    expect(screen.queryByText('Neon Nights')).not.toBeInTheDocument();
  });

  it('distinguishes an unavailable feed from an empty feed', async () => {
    discovery.error = true;
    render(await HomePage());

    expect(
      screen.getByRole('heading', { name: 'We can’t show events right now' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'No nights up yet' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
});
