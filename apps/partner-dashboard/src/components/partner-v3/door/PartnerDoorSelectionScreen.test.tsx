import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { PartnerDoorSelectionScreen } from './PartnerDoorSelectionScreen';

import type { PartnerEventsData } from '@/data/partner-data-source';
import type { ComponentProps } from 'react';

const data: PartnerEventsData = {
  dataStatus: 'api',
  pendingRequestCount: null,
  nextCursor: null,
  events: [
    {
      id: 'published-event',
      name: 'Published event',
      tag: 'Music',
      status: 'Live',
      party: 'venue',
      venue: 'The Hall',
      host: 'Host',
      hostInitials: 'H',
      dateLabel: '12 Nov',
      timeLabel: '8:00 pm',
      dayLabel: '12',
      monthLabel: 'NOV',
      priceLabel: '₹500',
      sold: 12,
      capacity: 100,
      revenueLabel: 'Unavailable',
      artwork: { type: 'gradient', value: 'orange' },
    },
    {
      id: 'draft-event',
      name: 'Draft event',
      tag: 'Music',
      status: 'Draft',
      party: 'venue',
      venue: 'The Hall',
      host: 'Host',
      hostInitials: 'H',
      dateLabel: '13 Nov',
      timeLabel: '8:00 pm',
      dayLabel: '13',
      monthLabel: 'NOV',
      priceLabel: '₹500',
      sold: 0,
      capacity: 100,
      revenueLabel: 'Unavailable',
      artwork: { type: 'gradient', value: 'orange' },
    },
  ],
};

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: ComponentProps<'a'>) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

describe('PartnerDoorSelectionScreen', () => {
  it('links published event rows to their existing Door Mode route', () => {
    render(<PartnerDoorSelectionScreen data={data} />);

    expect(screen.getByRole('link', { name: /Published event/ })).toHaveAttribute(
      'href',
      '/partner/venue/events/published-event/door',
    );
    expect(screen.queryByText('Draft event')).not.toBeInTheDocument();
  });

  it('sends Host-owned events to the event page instead of Door Mode', () => {
    const hostEvent = {
      ...data.events[0]!,
      id: 'host-event',
      name: 'Host event',
      party: 'hosts' as const,
    };
    render(<PartnerDoorSelectionScreen data={{ ...data, events: [hostEvent] }} />);

    const link = screen.getByRole('link', { name: /Host event/ });
    expect(link).toHaveAttribute('href', '/partner/venue/events/host-event');
    expect(link).toHaveTextContent('View event');
    expect(link).toHaveTextContent('Host manages the door');
  });

  it('does not offer Door Mode for an event the Host owns', () => {
    const [ownEvent] = data.events;
    if (!ownEvent) throw new Error('fixture event missing');
    render(
      <PartnerDoorSelectionScreen
        data={{ ...data, events: [{ ...ownEvent, id: 'host-event', party: 'hosts' }] }}
      />,
    );

    expect(screen.getByRole('link', { name: /Host manages the door/ })).toHaveAttribute(
      'href',
      '/partner/venue/events/host-event',
    );
    expect(screen.queryByText('Open Door Mode')).not.toBeInTheDocument();
  });

  it('provides a useful empty state when no published event is available', () => {
    render(<PartnerDoorSelectionScreen data={{ ...data, events: [] }} />);

    expect(screen.getByText('No upcoming published events')).toBeInTheDocument();
  });
});
