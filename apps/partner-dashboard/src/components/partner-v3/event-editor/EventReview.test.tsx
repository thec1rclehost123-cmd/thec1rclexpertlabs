import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { EventReview } from './EventEditorParts';

import type { EventEditorDraft } from '@/data/partner-data-source';

const draft = {
  name: 'Midnight Skyline Sessions',
  description: '',
  venueId: 'venue-1',
  visibilityMode: 'unlisted',
  date: '2026-12-26',
  dateLabel: 'Sat, Dec 26, 2026',
  time: '9:00 PM',
  endTime: '2:00 AM',
  genres: [],
  artists: [],
  artwork: {} as EventEditorDraft['artwork'],
  ticketTiers: [
    {
      id: 'tier-1',
      name: 'General',
      price: 999,
      quantity: 100,
      doorPrice: 1499,
      pricingPhases: [
        {
          id: 'phase-1',
          name: 'Early bird',
          priceInPaise: 79900,
          startDate: '01-12',
          endDate: '15-12',
          quantity: 40,
        },
      ],
    },
    { id: 'tier-2', name: 'Guestlist', price: 0, quantity: 40, accessType: 'RSVP' },
  ],
  selectedPromoterIds: [],
  tableType: 'none',
  promoCodes: [],
  pricingRule: '',
  compensation: 'standard',
  commissionRate: 10,
  salaryNotes: '',
} satisfies EventEditorDraft;

describe('EventReview', () => {
  it('shows end time, visibility, door price and price phases before publish', () => {
    render(
      <EventReview draft={draft} venueName="Venue" editMode={false} errors={[]} studio="venue" />,
    );

    expect(screen.getByText('End time').nextSibling).toHaveTextContent('2:00 AM');
    expect(screen.getByText('Visibility').nextSibling).toHaveTextContent(
      'Unlisted · direct link only',
    );
    const tiers = screen.getByLabelText('Ticket tier details');
    expect(within(tiers).getByText('Door price').nextSibling).toHaveTextContent('₹1,499');
    expect(within(tiers).getByText('Price phases').nextSibling).toHaveTextContent('1 phase');
    expect(within(tiers).getByText('Early bird').nextSibling).toHaveTextContent(
      '₹799 · 01-12 → 15-12 · 40 qty',
    );
    expect(within(tiers).getByText('Free RSVP · 40 qty')).toBeInTheDocument();
  });
});
