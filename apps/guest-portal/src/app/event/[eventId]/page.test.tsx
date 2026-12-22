import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';


import { EventDetailView } from '@/features/event-detail/components/EventDetailView';
import {
  eventDetailFixtures,
  findEventDetailFixture,
} from '@/features/event-detail/fixtures/event-detail.fixture';
import { exploreFixture } from '@/features/explore/fixtures/explore.fixture';

vi.mock('next/image', () => ({
  default: ({
    alt,
    preload: _preload,
    fill: _fill,
    ...props
  }: React.ComponentProps<'img'> & { preload?: boolean; fill?: boolean }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} {...props} />
  ),
}));

describe('EventDetailView', () => {
  it('resolves every Explore destination fixture', () => {
    for (const event of eventDetailFixtures) {
      expect(findEventDetailFixture(event.slug)?.id).toBe(event.id);
    }
    expect(findEventDetailFixture('missing-event')).toBeUndefined();
  });

  it('renders the screenshot-led event detail structure', () => {
    const event = eventDetailFixtures[2];
    expect(event).toBeDefined();
    if (!event) return;

    render(<EventDetailView event={event} />);

    expect(screen.getByRole('heading', { level: 1, name: 'Techno Bunker' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Event poster' })).toBeInTheDocument();
    expect(screen.getByText('About the event')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View host High Spirits Collective' })).toHaveAttribute(
      'href',
      '/host/high-spirits-collective',
    );
    expect(screen.getByRole('link', { name: 'Sector 9 · Bengaluru' })).toHaveAttribute(
      'href',
      '/venue/sector-9',
    );
    expect(screen.getByLabelText('Verified host')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Riya and 155 others going' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Guest list' })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'View Riya profile' })[0]).toHaveAttribute(
      'href',
      '/profile/riya',
    );
    fireEvent.click(screen.getByRole('button', { name: 'View all guests' }));
    const dialog = screen.getByRole('dialog', { name: '156 going' });
    for (const guest of event.guests) {
      expect(within(dialog).getByText(guest.name)).toBeInTheDocument();
    }
    expect(within(dialog).getByRole('link', { name: 'Get THE C1RCLE app' })).toHaveAttribute(
      'href',
      '/app',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Close guest list' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'View all guests' }));
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByText(/preview|fixture/i)).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Sector 9' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Get tickets' })).toHaveAttribute(
      'href',
      '/checkout/techno-bunker',
    );
    expect(screen.getByRole('link', { name: 'Buy tickets from ₹1,799' })).toHaveAttribute(
      'href',
      '/checkout/techno-bunker',
    );
  });

  it('selects a tier and quantity and links into checkout', () => {
    const event = eventDetailFixtures[0];
    expect(event).toBeDefined();
    if (!event) return;

    render(<EventDetailView event={event} />);
    expect(screen.getByRole('button', { name: 'Select a ticket type' })).toBeDisabled();

    const tier = screen.getByRole('button', { name: /General Admission/i });
    fireEvent.click(tier);
    expect(tier).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByRole('button', { name: 'Increase quantity' }));
    expect(screen.getByRole('link', { name: 'Continue to checkout' })).toHaveAttribute(
      'href',
      '/checkout/neon-nights?tier=general&qty=2',
    );

    for (let step = 0; step < 10; step += 1) {
      fireEvent.click(screen.getByRole('button', { name: 'Increase quantity' }));
    }
    expect(screen.getByRole('link', { name: 'Continue to checkout' })).toHaveAttribute(
      'href',
      '/checkout/neon-nights?tier=general&qty=6',
    );
    expect(screen.getByRole('button', { name: 'Increase quantity' })).toBeDisabled();
  });

  it('shows the same starting price as the Explore card for every event', () => {
    for (const card of exploreFixture.events) {
      const detail = findEventDetailFixture(card.slug);
      expect(detail?.startsAt).toBe(card.startsAt);
      expect(detail?.venue).toBe(card.venue);
      expect(detail?.city).toBe(card.city);
      const lowest = Math.min(...(detail?.ticketTiers ?? []).map((t) => t.price?.amountPaise ?? 0));
      expect(lowest).toBe(card.price?.amountPaise ?? 0);
    }
  });

  it('offers free passes for a free event', () => {
    const event = findEventDetailFixture('art-collective');
    expect(event).toBeDefined();
    if (!event) return;

    render(<EventDetailView event={event} />);
    expect(screen.getByRole('link', { name: 'Get free passes' })).toBeInTheDocument();
  });

  it('does not sell tickets for an event that has already ended', () => {
    const baseEvent = eventDetailFixtures[0];
    expect(baseEvent).toBeDefined();
    if (!baseEvent) return;

    render(
      <EventDetailView
        event={{
          ...baseEvent,
          startsAt: '2020-01-01T20:00:00+05:30',
          endsAt: '2020-01-01T23:00:00+05:30',
        }}
      />,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Event completed' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Get on the list' })).not.toBeInTheDocument();
  });

  it.each([
    ['paused', 'Ticket sales paused'],
    ['cancelled', 'Event cancelled'],
    ['completed', 'Event completed'],
  ] as const)('renders the %s lifecycle without purchase controls', (lifecycle, heading) => {
    const baseEvent = eventDetailFixtures[0];
    expect(baseEvent).toBeDefined();
    if (!baseEvent) return;

    render(<EventDetailView event={{ ...baseEvent, lifecycle }} />);
    expect(screen.getByRole('heading', { level: 1, name: heading })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Get on the list' })).not.toBeInTheDocument();
  });

  it('keeps presentation accents precomputed and excludes backend authority', () => {
    const serialized = JSON.stringify(eventDetailFixtures);
    expect(eventDetailFixtures.every((event) => event.accentTone.length > 0)).toBe(true);
    expect(serialized).not.toMatch(/firebase|firestore|razorpay|checkoutSuccess|paymentSuccess/i);
  });
});
