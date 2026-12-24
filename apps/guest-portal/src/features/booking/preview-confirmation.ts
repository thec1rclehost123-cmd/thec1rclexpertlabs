import type { BookingConfirmationFixture, BookingEventFixture } from './types/booking.types';

/** Checkout does not take payment yet, so its last step shows a sample confirmation. */
export function buildPreviewConfirmation(event: BookingEventFixture): BookingConfirmationFixture {
  return {
    id: `preview-${event.id}`,
    eventId: event.id,
    attendeeName: 'Guest Preview',
    tierName: event.ticketTiers[0]?.name ?? 'Admission Preview',
    quantity: 1,
    total: event.ticketTiers[0]?.price ?? { amountPaise: 0, currency: 'INR' },
    referenceLabel: `PREVIEW-${event.id.toUpperCase()}`,
  };
}
