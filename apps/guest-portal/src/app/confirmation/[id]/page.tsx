import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';

import { createApiClient, isApiClientError } from '@c1rcle/api-client';
import { withGatewaySessionCookieName } from '@c1rcle/auth/gateway-session-cookie';
import { eventPublicDetailDtoSchema, orderDtoSchema } from '@c1rcle/contracts';

import { toBookingEventFromPublicDetail } from '@/features/booking/booking-mapping';
import { ConfirmationView } from '@/features/booking/components/ConfirmationView';
import { FALLBACK_CITY, toEventDetailFixture } from '@/features/event-detail/event-detail-mapping';

import type { EventDetailFixture } from '@/features/event-detail/types/event-detail.types';
import type { Metadata } from 'next';
import type { ComponentProps } from 'react';

interface ConfirmationPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: ConfirmationPageProps): Promise<Metadata> {
  await params;
  return {
    title: 'Booking confirmation',
    description: 'Your current booking status and ticket access.',
    robots: { index: false, follow: false },
  };
}

function withoutPrivateAddress(event: EventDetailFixture, hide: boolean): EventDetailFixture {
  if (!hide && event.address !== FALLBACK_CITY) return event;
  const { mapUrl, ...rest } = event;
  return { ...rest, address: '', ...(hide || !mapUrl ? {} : { mapUrl }) };
}

/**
 * Real fulfilled orders (e.g. an RSVP just placed) render through the same
 * `ConfirmationView` as the fixtures. The order read is buyer-scoped and
 * cookie-authenticated, so strangers and logged-out guests land on `notFound`
 * — never on someone else's pass. The gateway asserts ownership (404, never
 * 403). When the server itself is down the error page offers another try, so a
 * guest who just paid isn't told the booking doesn't exist. Public event details may
 * disappear after purchase; the authorized order still supplies financial facts.
 */
async function getRealConfirmation(
  id: string,
): Promise<ComponentProps<typeof ConfirmationView> | null> {
  const cookieHeader = withGatewaySessionCookieName(
    (await cookies())
      .getAll()
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join('; '),
  );
  const client = createApiClient();
  const authed = cookieHeader.length > 0 ? { cookie: cookieHeader } : {};

  const order = await client
    .get({
      path: `/api/v2/orders/${encodeURIComponent(id)}`,
      schema: orderDtoSchema,
      headers: authed,
    })
    .catch((error: unknown) => {
      if (isApiClientError(error) && (error.status === undefined || error.status >= 500))
        throw error;
      return null;
    });
  if (!order) return null;

  // The same read as the event page. It already carries the venue, the artists and the lettering.
  const event = await client
    .get({
      path: `/api/v2/public/events/${encodeURIComponent(order.eventId)}`,
      schema: eventPublicDetailDtoSchema,
    })
    .catch(() => null);

  const eventCancelled = order.eventCancellation !== null || event?.status === 'cancelled';
  const addressPrivate = event !== null && event.addressDisclosure !== 'public';
  // An address the host keeps private never leaves the server.
  const details = event
    ? withoutPrivateAddress(toEventDetailFixture(event, []), addressPrivate)
    : null;
  const line = order.lines[0];
  return {
    confirmation: {
      id: order.id,
      bookingReference: order.bookingReference,
      status: eventCancelled && order.status === 'paid' ? 'cancelled' : order.status,
      fulfillmentState: order.fulfillmentState,
      admissionRefundState: order.admissionRefundState,
      refundedPaise: order.refundedPaise,
      receiptFacts: order.receiptFacts,
      eventId: order.eventId,
      attendeeName: 'Guest',
      tierName: line?.tierName ?? 'Admission',
      quantity: order.lines.reduce((total, entry) => total + entry.quantity, 0),
      total: { amountPaise: order.grandTotalPaise, currency: 'INR' },
    },
    details,
    eventCancelled,
    addressPrivate,
    event: event
      ? {
          ...toBookingEventFromPublicDetail(event, []),
          address: details?.address ?? '',
        }
      : {
          id: order.eventId,
          eventId: order.eventId,
          title: order.eventCancellation?.eventTitle ?? 'Your booking',
          category: 'Event update',
          image: '/c1rcle-logo.webp',
          accentTone: 'orange',
          startsAt: '',
          venue: 'Event details unavailable',
          address: '',
          city: '',
          doorNote: '',
          ticketTiers: [],
          detailsAvailable: false,
          purchasable: false,
        },
  };
}

export default async function ConfirmationPage({ params }: ConfirmationPageProps) {
  const { id } = await params;
  const decoded = decodeURIComponent(id);

  const real = await getRealConfirmation(decoded);
  if (!real) notFound();
  return <ConfirmationView {...real} />;
}
