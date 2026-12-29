'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

import { eventDtoSchema } from '@c1rcle/contracts';

import {
  EventMessage,
  EventMessageActions,
  messageActionClass,
  messageQuietActionClass,
} from '@/features/event-detail/components/EventMessage';
import { useTicketAccessGrantId } from '@/lib/access/use-ticket-access-grant-id';
import { bffClient } from '@/lib/bff/bff-client';

import { toBookingEventFixture } from '../booking-mapping';

import { CheckoutView } from './CheckoutView';

import type { BookingEventFixture } from '../types/booking.types';

export function PrivateCheckoutBootstrap(props: { eventId: string; initialTierId?: string }) {
  const grantId = useTicketAccessGrantId();
  return (
    <PrivateCheckoutBootstrapState
      key={grantId ?? 'missing'}
      {...props}
      {...(grantId ? { grantId } : {})}
    />
  );
}

function PrivateCheckoutBootstrapState({
  eventId,
  initialTierId,
  grantId,
}: {
  eventId: string;
  initialTierId?: string;
  grantId?: string;
}) {
  const [event, setEvent] = useState<BookingEventFixture | null>(null);
  const [status, setStatus] = useState<'loading' | 'unavailable'>('loading');

  useEffect(() => {
    if (!grantId) return;
    void bffClient
      .get({
        path: `/api/public/events/${encodeURIComponent(eventId)}`,
        headers: { 'x-ticket-access-grant-id': grantId },
        schema: eventDtoSchema,
      })
      .then((detail) => {
        setEvent(toBookingEventFixture(detail, null, []));
      })
      .catch(() => {
        setStatus('unavailable');
      });
  }, [eventId, grantId]);

  if (event) {
    return <CheckoutView event={event} eventSlug={event.eventId} initialTierId={initialTierId} />;
  }

  const checking = grantId !== undefined && status === 'loading';
  return (
    <div role={checking ? 'status' : 'alert'}>
      <EventMessage
        title={
          checking
            ? 'Opening your tickets'
            : grantId
              ? 'We couldn’t open these tickets'
              : 'This night is private'
        }
        text={
          checking
            ? 'Checking that you’re on the list.'
            : grantId
              ? 'Go back to the event and enter your code again.'
              : 'Open the event and enter your code first.'
        }
      >
        {checking ? null : (
          <EventMessageActions>
            <Link href={`/event/${encodeURIComponent(eventId)}`} className={messageActionClass}>
              Go to the event
            </Link>
            <Link href="/explore" className={messageQuietActionClass}>
              Browse events
            </Link>
          </EventMessageActions>
        )}
      </EventMessage>
    </div>
  );
}
