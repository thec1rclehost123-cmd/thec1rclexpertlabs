import { describe, expect, it, vi } from 'vitest';

import { FirestoreEventRepository } from './firestore-event-repository.js';
import { FirestoreOrganizationRepository } from './firestore-organization-repository.js';
import { FirestoreUserAccountRepository } from './firestore-user-account-repository.js';
import { FirestoreVenueRepository } from './firestore-venue-repository.js';

import type { Firestore } from 'firebase-admin/firestore';

function fakeDb(docs: { id: string; data: Record<string, unknown> }[]) {
  const limit = vi.fn((_limit: number) => ({
    get: async () => ({ docs: docs.map(({ id, data }) => ({ id, data: () => data })) }),
  }));
  const db = { collection: () => ({ select: () => ({ limit }) }) } as unknown as Firestore;
  return { db, limit };
}

describe('Firestore listLookupCandidates', () => {
  it('maps each collection to searchable text and passes the full limit through', async () => {
    const venues = fakeDb([
      {
        id: 'v1',
        data: { public: { name: 'Sky Bar', slug: 'sky-bar', address: { city: 'Mumbai' } } },
      },
      { id: 'v2', data: {} },
    ]);
    await expect(
      new FirestoreVenueRepository(venues.db).listLookupCandidates(1001),
    ).resolves.toEqual([
      { id: 'v1', label: 'Sky Bar', searchText: ['Sky Bar', 'sky-bar', 'Mumbai'] },
      { id: 'v2', label: '', searchText: ['', '', ''] },
    ]);
    expect(venues.limit).toHaveBeenCalledWith(1001);

    const events = fakeDb([{ id: 'e1', data: { title: 'New Year', slug: 'new-year' } }]);
    await expect(new FirestoreEventRepository(events.db).listLookupCandidates(10)).resolves.toEqual(
      [{ id: 'e1', label: 'New Year', searchText: ['New Year', 'new-year'] }],
    );

    const orgs = fakeDb([
      {
        id: 'o1',
        data: {
          name: 'Blue Pvt Ltd',
          slug: 'blue',
          settings: { partnerProfile: { displayName: 'Blue Room' } },
        },
      },
    ]);
    await expect(
      new FirestoreOrganizationRepository(orgs.db).listLookupCandidates(10),
    ).resolves.toEqual([
      { id: 'o1', label: 'Blue Pvt Ltd', searchText: ['Blue Pvt Ltd', 'Blue Room', 'blue'] },
    ]);

    const users = fakeDb([{ id: 'u1', data: { name: 'Priya', email: 'priya@example.com' } }]);
    await expect(
      new FirestoreUserAccountRepository(users.db).listLookupCandidates(10),
    ).resolves.toEqual([
      { id: 'u1', label: 'priya@example.com', searchText: ['Priya', 'priya@example.com'] },
    ]);
  });
});
