// FIXTURE_ONLY: Test data for the public-profile pages.
// The live pages read the same content from the API; it is never an API failure fallback.

import {
  SAMPLE_COLLABORATORS,
  buildHostPublicProfile,
  buildVenuePublicProfile,
} from '../public-profile-builders';

import { hostDirectoryFixtures, venueDirectoryFixtures } from './directory.fixture';

import type { HostPublicProfile, VenuePublicProfile } from '../types/directory.types';

const facilities = [
  'House sound and lighting',
  'Artist green room',
  'Accessible entrance',
  'Full-service bar',
  'Production support',
  'Late-night license',
];

const menu = [
  {
    items: [
      {
        name: 'Charred cut, green pepper',
        description: 'Live-fire preparation, smoked jus, fresh herb relish.',
        pricePaise: 125000,
      },
    ],
  },
];

export const venuePublicProfileFixtures: readonly VenuePublicProfile[] = venueDirectoryFixtures.map(
  (venue) =>
    buildVenuePublicProfile(venue, {
      capacity: 180,
      facilities,
      menu,
      collaborators: hostDirectoryFixtures.filter((host) =>
        SAMPLE_COLLABORATORS[venue.id]?.includes(host.id),
      ),
    }),
);

export const hostPublicProfileFixtures: readonly HostPublicProfile[] =
  hostDirectoryFixtures.map(buildHostPublicProfile);

export function findVenuePublicProfileFixture(venueId: string) {
  return venuePublicProfileFixtures.find((profile) => profile.id === venueId);
}

export function findHostPublicProfileFixture(hostId: string) {
  return hostPublicProfileFixtures.find((profile) => profile.id === hostId);
}
