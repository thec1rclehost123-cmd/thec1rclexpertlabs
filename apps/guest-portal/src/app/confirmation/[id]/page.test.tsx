import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ConfirmationView } from '@/features/booking/components/ConfirmationView';
import {
  bookingConfirmationFixtures,
  findBookingEventFixture,
} from '@/features/booking/fixtures/booking.fixture';

vi.mock('next/image', () => ({
  default: ({
    alt,
    preload: _preload,
    fill: _fill,
    unoptimized: _unoptimized,
    priority: _priority,
    ...props
  }: React.ComponentProps<'img'> & {
    preload?: boolean;
    fill?: boolean;
    unoptimized?: boolean;
    priority?: boolean;
  }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} {...props} />
  ),
}));

const refresh = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));

describe('ConfirmationView', () => {
  it('uses existing artwork fallback for a valid confirmation without a poster', () => {
    const confirmation = bookingConfirmationFixtures[0];
    if (!confirmation) throw new Error('Missing fixture');
    const event = findBookingEventFixture(confirmation.eventId);
    if (!event) throw new Error('Missing event');
    const { container } = render(
      <ConfirmationView confirmation={confirmation} event={{ ...event, image: '' }} />,
    );
    for (const image of container.querySelectorAll('img'))
      expect(image.getAttribute('src')).toBeTruthy();
  });

  it('renders booking confirmation header, details, and navigation CTAs', () => {
    const confirmation = bookingConfirmationFixtures[0];
    expect(confirmation).toBeDefined();
    if (!confirmation) return;

    const event = findBookingEventFixture(confirmation.eventId);
    expect(event).toBeDefined();
    if (!event) return;

    render(<ConfirmationView confirmation={confirmation} event={event} />);
    expect(screen.getByRole('heading', { name: 'You’re going' })).toBeInTheDocument();
    expect(screen.getAllByText('Neon Nights')[0]).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View ticket' })).toHaveAttribute('href', '/tickets');
    expect(screen.getByRole('link', { name: 'Find another event' })).toHaveAttribute(
      'href',
      '/explore',
    );
    expect(screen.getByText('Confirmed')).toBeInTheDocument();
    expect(screen.getByText(/total paid/i)).toBeInTheDocument();
    expect(screen.queryByText(/receipt is sent by email/i)).not.toBeInTheDocument();
  });

  it('does not present a failed payment as a confirmed ticket', () => {
    const confirmation = bookingConfirmationFixtures[0];
    expect(confirmation).toBeDefined();
    if (!confirmation) return;
    const event = findBookingEventFixture(confirmation.eventId);
    expect(event).toBeDefined();
    if (!event) return;

    render(<ConfirmationView confirmation={{ ...confirmation, status: 'failed' }} event={event} />);

    expect(screen.getByRole('heading', { name: 'Payment didn’t go through' })).toBeInTheDocument();
    expect(screen.getByText('Failed')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /^View ticket/ })).not.toBeInTheDocument();
    expect(screen.queryByText('Confirmed')).not.toBeInTheDocument();
  });

  it('keeps a captured pending booking processing without ticket access', () => {
    const confirmation = bookingConfirmationFixtures[0];
    if (!confirmation) throw new Error('Missing fixture');
    const event = findBookingEventFixture(confirmation.eventId);
    if (!event) throw new Error('Missing event');
    render(
      <ConfirmationView
        confirmation={{ ...confirmation, status: 'paid', fulfillmentState: 'pending' }}
        event={event}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Getting your ticket ready' })).toBeInTheDocument();
    expect(
      screen.getByText(/Your QR code will be in Tickets as soon as it’s ready/),
    ).toBeInTheDocument();
    expect(screen.queryByText('Confirmed')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /^View ticket/ })).not.toBeInTheDocument();
  });

  it('renders original server receipt paise and policy facts without recomputing fees', () => {
    const confirmation = bookingConfirmationFixtures[0];
    if (!confirmation) throw new Error('Missing fixture');
    const event = findBookingEventFixture(confirmation.eventId);
    if (!event) throw new Error('Missing event');
    render(
      <ConfirmationView
        confirmation={{
          ...confirmation,
          receiptFacts: {
            version: 'm4-paid-receipt-v1',
            orderId: confirmation.id,
            bookingReference: confirmation.bookingReference,
            currency: 'INR',
            subtotalPaise: 10000,
            discountPaise: 0,
            discountedSubtotalPaise: 10000,
            admissionPaise: 10000,
            coverPaise: 0,
            addOnPaise: 0,
            platformFeePaise: 501,
            paymentFeePaise: 252,
            feeTaxPaise: 135,
            grandTotalPaise: 10888,
            providerOrderId: 'order_test_reference',
            providerPaymentId: 'pay_test_reference',
            paidAt: '2026-11-04T00:00:00Z',
            bookingFeePolicyVersion: 'test-original-v1',
            accountingPolicyVersion: 'accounting-original-v1',
          },
        }}
        event={event}
      />,
    );
    expect(screen.getByRole('region', { name: 'Payment receipt' })).toHaveTextContent('₹5.01');
    expect(screen.getByText('Payment number: pay_test_reference')).toBeInTheDocument();
    expect(screen.getByText('Fee rules used: test-original-v1')).toBeInTheDocument();
    expect(screen.getByText('₹108.88')).toBeInTheDocument();
  });

  it('shows all admissions refunded with the actual retained balance instead of Confirmed', () => {
    const confirmation = bookingConfirmationFixtures[0];
    if (!confirmation) throw new Error('Missing fixture');
    const event = findBookingEventFixture(confirmation.eventId);
    if (!event) throw new Error('Missing event');
    render(
      <ConfirmationView
        confirmation={{
          ...confirmation,
          status: 'paid',
          fulfillmentState: 'complete',
          admissionRefundState: 'all',
          refundedPaise: 10000,
          total: { amountPaise: 10888, currency: 'INR' },
        }}
        event={event}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Your tickets were refunded' })).toBeInTheDocument();
    expect(screen.queryByText('Confirmed')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /^View ticket/ })).not.toBeInTheDocument();
    expect(screen.getByText('Refunded so far')).toBeInTheDocument();
    expect(screen.getByText('Not refunded')).toBeInTheDocument();
    expect(screen.getByText('₹8.88')).toBeInTheDocument();
  });
  it('explains a partial admission refund and retains access only to unaffected admissions', () => {
    const confirmation = bookingConfirmationFixtures[0];
    if (!confirmation) throw new Error('Missing fixture');
    const event = findBookingEventFixture(confirmation.eventId);
    if (!event) throw new Error('Missing event');
    render(
      <ConfirmationView
        confirmation={{
          ...confirmation,
          status: 'paid',
          admissionRefundState: 'partial',
          refundedPaise: 5000,
        }}
        event={event}
      />,
    );
    expect(screen.getByText('Partly refunded')).toBeInTheDocument();
    expect(screen.getByText(/The others still do/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View tickets' })).toBeInTheDocument();
    expect(screen.queryByText('Confirmed')).not.toBeInTheDocument();
  });

  it('asks the server again while a payment is still being checked, and never offers to pay', () => {
    const confirmation = bookingConfirmationFixtures[0];
    if (!confirmation) throw new Error('Missing fixture');
    const event = findBookingEventFixture(confirmation.eventId);
    if (!event) throw new Error('Missing event');
    render(
      <ConfirmationView
        confirmation={{ ...confirmation, status: 'awaiting_payment' }}
        event={event}
      />,
    );
    expect(screen.getByText(/Please don’t pay again/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Check again' }));
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('link', { name: /^View ticket/ })).not.toBeInTheDocument();
  });

  it('says the night is off, and that a private address is private', () => {
    const confirmation = bookingConfirmationFixtures[0];
    if (!confirmation) throw new Error('Missing fixture');
    const event = findBookingEventFixture(confirmation.eventId);
    if (!event) throw new Error('Missing event');
    render(
      <ConfirmationView
        confirmation={{ ...confirmation, status: 'cancelled' }}
        event={{ ...event, address: '' }}
        eventCancelled
        addressPrivate
      />,
    );
    expect(screen.getByRole('heading', { name: 'This night is cancelled' })).toBeInTheDocument();
    expect(screen.getByText('Kept private by the host')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /^View ticket/ })).not.toBeInTheDocument();
  });

  it('keeps fixture confirmations isolated from backend authority', () => {
    const serialized = JSON.stringify(bookingConfirmationFixtures);
    expect(bookingConfirmationFixtures).toHaveLength(6);
    expect(serialized).not.toMatch(
      /firebase|firestore|razorpay|paymentSuccess|ticketJwt|qrPayload/i,
    );
  });
});
