import { Suspense } from 'react';

import { CheckoutFlowClient } from './CheckoutFlowClient';

import type { BookingEventFixture } from '../types/booking.types';

/** Tickets, then the order. A full page of its own, or laid over the event page with `onClose`. */
export function CheckoutView({
  event,
  initialTierId,
  eventSlug = event.eventId,
  onClose,
}: {
  event: BookingEventFixture;
  initialTierId?: string | undefined;
  eventSlug?: string;
  onClose?: (() => void) | undefined;
}) {
  return (
    <div className="relative isolate min-h-dvh bg-black text-white">
      <Suspense fallback={<div role="status" aria-label="Loading tickets" className="min-h-dvh" />}>
        <CheckoutFlowClient
          event={event}
          initialTierId={initialTierId}
          eventSlug={eventSlug}
          onClose={onClose}
        />
      </Suspense>
    </div>
  );
}
