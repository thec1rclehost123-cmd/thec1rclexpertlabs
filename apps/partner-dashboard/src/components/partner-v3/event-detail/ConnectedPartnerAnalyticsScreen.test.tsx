import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ConnectedPartnerAnalyticsScreen } from './ConnectedPartnerAnalyticsScreen';

describe('ConnectedPartnerAnalyticsScreen', () => {
  it('renders lifetime totals separately from the bounded trend window', () => {
    render(
      <ConnectedPartnerAnalyticsScreen
        studio="venue"
        analytics={{
          overview: {
            organizationId: 'org_1',
            totalEvents: 4,
            publishedEvents: 3,
            totalRevenuePaise: 125_000,
            totalTicketsSold: 125,
            totalCheckIns: 80,
            topEvents: [
              {
                eventId: 'evt_1',
                title: 'Connected event',
                revenuePaise: 100_000,
                tickets: 100,
                date: '2026-10-20T18:30:00.000Z',
              },
            ],
            lastEventAt: null,
          },
          salesBreakdown: {
            totalTicketsIssued: 110,
            paidTickets: 100,
            freeRsvpTickets: 10,
            paidOrderCount: 50,
            guestGrossCollectedPaise: 125_000,
            ticketRevenuePaise: 100_000,
          },
          partnerPayable: {
            availablePaise: 8_000,
            pendingPaise: 2_000,
            reservedPaise: 1_000,
            heldPaise: 500,
            paidPaise: 3_000,
            lifetimePaise: 14_500,
            holds: {
              reservePaise: 0,
              cancellationPaise: 0,
              chargebackPaise: 0,
              reconciliationPaise: 0,
            },
            readModel: 'legacy_ledger_v1',
          },
          lastThirtyDays: {
            organizationId: 'org_1',
            granularity: 'day',
            from: '2026-10-01',
            to: '2026-10-30',
            buckets: [
              {
                key: '2026-10-20',
                revenuePaise: 10_000,
                tickets: 10,
                checkIns: 8,
                totalTicketsIssued: 10,
                paidTickets: 8,
                freeRsvpTickets: 2,
                paidOrderCount: 4,
                guestGrossCollectedPaise: 12_000,
                ticketRevenuePaise: 10_000,
              },
            ],
            totals: {
              revenuePaise: 10_000,
              tickets: 10,
              checkIns: 8,
              totalTicketsIssued: 10,
              paidTickets: 8,
              freeRsvpTickets: 2,
              paidOrderCount: 4,
              guestGrossCollectedPaise: 12_000,
              ticketRevenuePaise: 10_000,
            },
          },
        }}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Analytics' })).toBeInTheDocument();
    expect(
      screen.getAllByText('Gross revenue')[0]?.parentElement?.querySelector('strong'),
    ).toHaveAttribute('data-tone', 'positive');
    expect(screen.getByText('Tickets issued')).toBeInTheDocument();
    expect(screen.getByText('Free RSVP tickets')).toBeInTheDocument();
    expect(screen.getByText('Revenue breakdown')).toBeInTheDocument();
    expect(screen.getByText('Net captured after refunds')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /tickets All trend/i })).toBeInTheDocument();
    expect(screen.getByText('Connected event')).toBeInTheDocument();
    expect(screen.getByText('Recent activity')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Time' })).toHaveTextContent('Recorded history');
    expect(document.querySelector('input[type="hidden"][name="range"]')).toHaveValue('all');
    expect(screen.queryByText('₹145')).not.toBeInTheDocument();
  });
});
