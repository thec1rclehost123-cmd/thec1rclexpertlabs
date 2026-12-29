import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ExploreHeroCarouselClient } from './ExploreHeroCarouselClient';

const event = {
  id: 'evt_test',
  slug: 'test-event',
  title: 'Test event',
  category: 'Events',
  image: '/test-poster.jpg',
  startsAt: '2026-10-26T14:30:00.000Z',
  venue: 'Test venue',
  city: 'Pune',
  cityKey: 'pune',
  venueId: null,
  venueSlug: null,
  price: { amountPaise: 10_000, currency: 'INR' as const },
  availability: 'available' as const,
  availableQuantity: 3,
};

describe('ExploreHeroCarouselClient', () => {
  it('does not invent attendee interest or profile avatars', () => {
    const { container } = render(<ExploreHeroCarouselClient events={[event]} />);

    expect(screen.getByRole('heading', { name: 'Test event' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Test event event poster' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Get tickets' })).toHaveAttribute(
      'href',
      '/event/test-event',
    );
    expect(screen.queryByText(/interested/i)).not.toBeInTheDocument();
    expect(container.querySelector('[aria-label*="people interested"]')).toBeNull();
  });

  it('shows one night at a time and changes it with the pager', () => {
    render(
      <ExploreHeroCarouselClient
        events={[event, { ...event, id: 'evt_2', slug: 'second', title: 'Second night' }]}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Test event' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Second night' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Show Second night' }));
    expect(screen.getByRole('heading', { name: 'Second night' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Test event' })).not.toBeInTheDocument();
  });
});
