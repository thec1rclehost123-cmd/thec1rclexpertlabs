import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { AuthoritativeHostView, AuthoritativeVenueView } from './AuthoritativePublicEntityView';

import type { ExploreEvent } from '@/features/explore/types/explore.types';
import type { VenuePublicDetailDto } from '@c1rcle/contracts';

const refresh = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));

const venue: VenuePublicDetailDto = {
  id: 'venue-1',
  organizationId: 'org-1',
  name: 'The Basement',
  slug: 'the-basement',
  status: 'active',
  description: 'Low ceiling, red room.',
  capacity: 1200,
  city: 'Pune',
  version: 1,
  createdAt: '2026-09-01T00:00:00.000Z',
  updatedAt: '2026-09-01T00:00:00.000Z',
  photoUrl: null,
  address: { street: 'Lane 7', city: 'Pune' },
  facilities: ['Parking'],
};
const night: ExploreEvent = {
  id: 'event-1',
  slug: 'red-lamp',
  title: 'Red Lamp',
  category: 'House',
  image: '/c1rcle-logo.webp',
  startsAt: '2027-01-02T16:30:00.000Z',
  venueId: 'venue-1',
  venueSlug: 'the-basement',
  venue: 'The Basement',
  city: 'Pune',
  cityKey: 'pune',
  price: { amountPaise: 89_950, currency: 'INR' },
  availability: 'available',
  availableQuantity: null,
};

describe('AuthoritativeVenueView', () => {
  it('shows only what the server gave, soonest night first', () => {
    const later = { ...night, id: 'event-2', slug: 'later', title: 'Later', isFree: true };
    render(
      <AuthoritativeVenueView
        venue={venue}
        events={[{ ...later, startsAt: '2027-02-02T16:30:00.000Z', price: null }, night]}
      />,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'The Basement' })).toBeInTheDocument();
    expect(screen.getByText('Pune. Low ceiling, red room.')).toBeInTheDocument();
    expect(screen.getByText('1,200')).toBeInTheDocument();
    expect(screen.getByText('Parking')).toBeInTheDocument();
    const nights = screen
      .getAllByRole('link')
      .filter((link) => link.getAttribute('href')?.startsWith('/event/'));
    expect(nights[0]).toHaveAccessibleName('Red Lamp, Sat, 2 Jan at 10 PM, Get tickets, ₹899.50');
    expect(nights[1]).toHaveAccessibleName('Later, Tue, 2 Feb at 10 PM, Free entry');
    expect(screen.queryByText(/follow/i)).not.toBeInTheDocument();
  });

  it('tells a failed list apart from an empty one', () => {
    const { rerender } = render(<AuthoritativeVenueView venue={venue} events={[]} />);
    expect(screen.getByText('No upcoming nights')).toBeInTheDocument();
    rerender(<AuthoritativeVenueView venue={venue} events={null} />);
    expect(screen.queryByText('No upcoming nights')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(refresh).toHaveBeenCalledOnce();
  });

  it('gives no directions without an address, and uses the exact point when there is one', () => {
    const { rerender } = render(
      <AuthoritativeVenueView venue={{ ...venue, city: null, address: {} }} events={[]} />,
    );
    expect(screen.queryByRole('link', { name: 'Directions' })).not.toBeInTheDocument();
    rerender(
      <AuthoritativeVenueView
        venue={{ ...venue, address: { city: 'Pune', lat: 18.5, lng: 73.8 } }}
        events={[]}
      />,
    );
    expect(screen.getAllByRole('link', { name: 'Directions' })[0]).toHaveAttribute(
      'href',
      'https://www.google.com/maps/dir/?api=1&destination=18.5%2C73.8',
    );
  });

  it('keeps the breadcrumb data for search engines', () => {
    const { container } = render(<AuthoritativeVenueView venue={venue} events={[]} />);
    const data = container.querySelector('script[type="application/ld+json"]')?.textContent;
    expect(data).toContain('BreadcrumbList');
    expect(data).toContain('/venue/the-basement');
  });
});

describe('AuthoritativeHostView', () => {
  const host = { id: 'org-1', name: 'Midnight Club', slug: 'midnight-club' };

  it('names the city only when every night is in it', () => {
    const { rerender } = render(<AuthoritativeHostView host={host} events={[night]} />);
    expect(screen.getByText('Host in Pune.')).toBeInTheDocument();
    expect(screen.getByText('The Basement, Pune')).toBeInTheDocument();
    rerender(
      <AuthoritativeHostView host={host} events={[night, { ...night, id: '2', city: 'Goa' }]} />,
    );
    expect(screen.queryByText('Host in Pune.')).not.toBeInTheDocument();
  });

  it('copies the plain page address', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    render(<AuthoritativeHostView host={host} events={[]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Copy link' }));
    await waitFor(() => {
      expect(screen.getByText('Link copied')).toBeInTheDocument();
    });
    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/host/midnight-club`);
    Reflect.deleteProperty(navigator, 'clipboard');
  });
});
