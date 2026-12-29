import { getOrderStatusPresentation } from '@/features/booking/status-presentation';

import { BookingDetails } from './BookingDetails';
import { BookingOutcome } from './BookingOutcome';
import { GoingScreen } from './GoingScreen';

import type { BookingConfirmationFixture, BookingEventFixture } from '../types/booking.types';
import type { EventDetailFixture } from '@/features/event-detail/types/event-detail.types';

/** One booking: the celebration when the tickets are ready, or a plain message for anything else. */
export function ConfirmationView({
  confirmation,
  event,
  details = null,
  eventCancelled = false,
  addressPrivate = false,
}: {
  confirmation: BookingConfirmationFixture;
  event: BookingEventFixture;
  /** The public event page's data. Null when the event can't be read, such as a private one. */
  details?: EventDetailFixture | null;
  /** The whole night is off, not only this booking. */
  eventCancelled?: boolean;
  /** The host keeps the address off the public page. */
  addressPrivate?: boolean;
}) {
  const status = getOrderStatusPresentation(
    confirmation.status,
    confirmation.fulfillmentState,
    confirmation.admissionRefundState,
  );
  const card = (
    <BookingDetails
      confirmation={confirmation}
      event={event}
      status={status}
      addressPrivate={addressPrivate}
    />
  );
  if (status.tone === 'success')
    return (
      <GoingScreen
        event={event}
        details={details}
        heading={details?.lifecycle === 'completed' ? 'This night is over' : status.heading}
      >
        {card}
      </GoingScreen>
    );
  return (
    <BookingOutcome
      confirmation={confirmation}
      event={event}
      status={
        eventCancelled && confirmation.status === 'cancelled'
          ? {
              ...status,
              heading: 'This night is cancelled',
              text: 'These tickets won’t work. Contact support if you need help with this booking.',
            }
          : status
      }
      eventPath={details ? `/event/${encodeURIComponent(details.slug)}` : null}
    >
      {card}
    </BookingOutcome>
  );
}
