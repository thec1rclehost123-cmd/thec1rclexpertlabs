import type {
  EventAccentTone,
  EventDetailGuest,
} from '@/features/event-detail/types/event-detail.types';

/**
 * Presentation for the sample catalog that the API has no field for. Only the
 * seeded sample records are listed: a real partner's page never shows made-up
 * guests, roles or room details.
 */
const sampleGuests: readonly EventDetailGuest[] = [
  { id: 'riya', name: 'Riya', initials: 'RI', tone: 'yellow' },
  { id: 'ishika', name: 'Ishika', initials: 'IS', tone: 'red' },
  { id: 'ajay', name: 'Ajay', initials: 'AJ', tone: 'purple' },
  { id: 'maya', name: 'Maya', initials: 'M', tone: 'yellow' },
  { id: 'dev', name: 'Dev', initials: 'D', tone: 'purple' },
  { id: 'harsh', name: 'Harsh', initials: 'H', tone: 'red' },
  { id: 'nia', name: 'Nia', initials: 'N', tone: 'yellow' },
  { id: 'kabir', name: 'Kabir', initials: 'K', tone: 'purple' },
];

export function guestPresentation(eventId: string): {
  guests: readonly EventDetailGuest[];
  interestedCount: number;
} {
  return eventId.startsWith('sample-event-')
    ? { guests: sampleGuests, interestedCount: 156 }
    : { guests: [], interestedCount: 0 };
}

const sampleHosts: Readonly<
  Record<string, { role: string; neighborhood: string; verified: boolean }>
> = {
  'high-spirits-collective': {
    role: 'Event collective',
    neighborhood: 'Koregaon Park',
    verified: true,
  },
  'underground-studio': {
    role: 'Independent curator',
    neighborhood: 'Lower Parel',
    verified: true,
  },
  'sunday-service': { role: 'Day-party series', neighborhood: 'Lavelle Road', verified: false },
};

export function hostPresentation(slug: string) {
  return sampleHosts[slug] ?? { role: 'Host', neighborhood: '', verified: false };
}

/** The order the directory was designed in; every other entry follows it. */
const directoryOrder = [
  'high-spirits-collective',
  'underground-studio',
  'sunday-service',
  'the-glass-house-mumbai',
  'skyline-social',
  'sector-9',
  'the-mill-mumbai',
  'the-courtyard-pune',
  'garden-city-club',
];

export function directoryRank(slug: string): number {
  const index = directoryOrder.indexOf(slug);
  return index === -1 ? directoryOrder.length : index;
}

const accentByCategory: Readonly<Record<string, EventAccentTone>> = {
  nightlife: 'pink',
  music: 'purple',
  community: 'orange',
};

export function accentToneFor(category: string): EventAccentTone {
  return accentByCategory[category.toLowerCase()] ?? 'red';
}
