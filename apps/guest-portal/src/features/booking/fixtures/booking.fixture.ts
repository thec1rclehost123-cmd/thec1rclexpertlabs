// FIXTURE_ONLY: Temporary frontend development data.
// Must never be used as an API failure fallback.

import { eventCatalog } from '@/features/events/event-catalog.fixture';

import { buildPreviewConfirmation } from '../preview-confirmation';

import type {
  BookingConfirmationFixture,
  BookingEventFixture,
  BookingTicketTier,
} from '../types/booking.types';

// Derived from the shared catalog so checkout shows the same tiers and prices
// as the event detail page.
export const bookingEventFixtures: readonly BookingEventFixture[] = eventCatalog.map((event) => ({
  id: event.id,
  title: event.title,
  category: event.category,
  image: event.image,
  accentTone: event.accentTone,
  startsAt: event.startsAt,
  endsAt: event.endsAt,
  venue: event.venue,
  address: event.address,
  city: event.city,
  doorNote: '21+ only. Carry a valid government ID.',
  ticketTiers: event.tiers.map((tier): BookingTicketTier => ({
    id: tier.id,
    name: tier.name,
    description: tier.description,
    price: { amountPaise: tier.pricePaise, currency: 'INR' },
    maximumQuantity: tier.maximumQuantity,
  })),
}));

export const bookingConfirmationFixtures: readonly BookingConfirmationFixture[] =
  bookingEventFixtures.map(buildPreviewConfirmation);

export function findBookingEventFixture(eventId: string) {
  return bookingEventFixtures.find((event) => event.id === eventId);
}

export function findBookingConfirmationFixture(orderId: string) {
  return bookingConfirmationFixtures.find((order) => order.id === orderId);
}
