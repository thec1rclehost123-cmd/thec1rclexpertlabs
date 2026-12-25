import { randomUUID } from 'node:crypto';

import { Firestore } from 'firebase-admin/firestore';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createTicketTier } from '../../domain/models/event-catalog.js';

import { FirestoreEventCatalogRepository } from './firestore-event-catalog-repository.js';

describe.runIf(process.env.FIRESTORE_EMULATOR_HOST)('Unique tier names (emulator)', () => {
  let db: Firestore;
  let catalog: FirestoreEventCatalogRepository;
  beforeAll(() => {
    db = new Firestore({ projectId: 'demo-c1rcle', ignoreUndefinedProperties: true });
    catalog = new FirestoreEventCatalogRepository(db);
  });
  afterAll(() => db.terminate());

  const tier = (eventId: string, name: string) =>
    createTicketTier({
      id: randomUUID(),
      eventId,
      organizationId: 'host',
      name,
      priceInPaise: 50_000,
      quantity: 50,
    });

  it('keeps exactly one tier when many creates race for the same name', async () => {
    const eventId = randomUUID();
    const names = ['General Entry', 'general entry', ' General  Entry ', 'GENERAL ENTRY'];
    const results = await Promise.allSettled(
      names.map((name) => catalog.createTier(tier(eventId, name))),
    );
    expect(results.filter(({ status }) => status === 'fulfilled')).toHaveLength(1);
    for (const result of results) {
      if (result.status === 'rejected') {
        expect(result.reason).toMatchObject({
          code: 'conflict',
          fieldErrors: { name: ['Each ticket type needs a different name.'] },
        });
      }
    }
    expect(await catalog.listTiers(eventId)).toHaveLength(1);
  }, 45_000);

  it('accepts different names together, and the same name on another event', async () => {
    const eventId = randomUUID();
    await Promise.all(
      ['General Entry', 'VIP', 'Couple'].map((name) => catalog.createTier(tier(eventId, name))),
    );
    expect(await catalog.listTiers(eventId)).toHaveLength(3);
    await expect(catalog.createTier(tier(randomUUID(), 'VIP'))).resolves.toBeUndefined();
  }, 45_000);

  it('leaves the hold sequence number untouched', async () => {
    const eventId = randomUUID();
    const sequence = db.collection('v2_hold_sequences').doc(eventId);
    await sequence.set({ eventId, last: 7 });
    await catalog.createTier(tier(eventId, 'VIP'));
    expect((await sequence.get()).data()).toEqual({ eventId, last: 7 });
  }, 45_000);
});
