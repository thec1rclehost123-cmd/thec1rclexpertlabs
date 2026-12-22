// FIXTURE_ONLY: Temporary frontend development data.
// Must never be used as an API failure fallback.

import { eventCatalog } from '@/features/events/event-catalog.fixture';

import type { EventDetailFixture, EventDetailGuest } from '../types/event-detail.types';

const guests: EventDetailGuest[] = [
  { id: 'riya', name: 'Riya', initials: 'RI', tone: 'yellow' },
  { id: 'ishika', name: 'Ishika', initials: 'IS', tone: 'red' },
  { id: 'ajay', name: 'Ajay', initials: 'AJ', tone: 'purple' },
  { id: 'maya', name: 'Maya', initials: 'M', tone: 'yellow' },
  { id: 'dev', name: 'Dev', initials: 'D', tone: 'purple' },
  { id: 'harsh', name: 'Harsh', initials: 'H', tone: 'red' },
  { id: 'nia', name: 'Nia', initials: 'N', tone: 'yellow' },
  { id: 'kabir', name: 'Kabir', initials: 'K', tone: 'purple' },
];

const sharedDetail = {
  hostId: 'high-spirits-collective',
  host: 'High Spirits Collective',
  summary:
    'A one-night gathering built around sound, art, and the people who keep the city moving.',
  description: [
    'Step into an intimate night of live culture, bold visuals, and a room designed for discovery.',
    'Arrive early, meet the community, and stay for the full experience.',
  ],
  doorNote: '21+ only. Carry a valid government ID.',
  lifecycle: 'scheduled' as const,
  guests,
  interestedCount: 156,
};

// Title, date, venue and tiers come from the shared catalog so the detail page
// always matches the Explore card and checkout.
export const eventDetailFixtures: readonly EventDetailFixture[] = eventCatalog.map((event) => ({
  ...sharedDetail,
  id: event.id,
  slug: event.slug,
  title: event.title,
  category: event.category,
  image: event.image,
  accentTone: event.accentTone,
  startsAt: event.startsAt,
  endsAt: event.endsAt,
  venue: event.venue,
  venueId: event.venueId,
  address: event.address,
  city: event.city,
  ticketTiers: event.tiers.map((tier) => ({
    id: tier.id,
    name: tier.name,
    description: tier.description,
    price: tier.pricePaise > 0 ? { amountPaise: tier.pricePaise, currency: 'INR' } : null,
    maximumQuantity: tier.maximumQuantity,
  })),
}));

export function findEventDetailFixture(eventId: string) {
  return eventDetailFixtures.find((event) => event.id === eventId || event.slug === eventId);
}
