import { randomUUID } from 'node:crypto';

import { Firestore } from 'firebase-admin/firestore';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { FirestoreDoorDraftRepository } from './firestore-door-draft-repository.js';

import type { DoorDraft } from '../../domain/models/door-draft.js';

const EMULATOR = process.env.FIRESTORE_EMULATOR_HOST;

describe.runIf(EMULATOR)('Door Mode draft storage (emulator)', () => {
  let db: Firestore;
  beforeAll(() => {
    db = new Firestore({ projectId: 'demo-c1rcle', ignoreUndefinedProperties: true });
  });
  afterAll(async () => {
    await db.terminate();
  });

  it('stores one document per device and survives a new connection', async () => {
    const draft: DoorDraft = {
      schemaVersion: 1,
      organizationId: `org_${randomUUID()}`,
      eventId: 'evt_1',
      userId: 'staff/1',
      deviceId: randomUUID(),
      sessionId: 'SESS-1',
      qrPayload: 'ticket-1',
      expiresAt: '2030-01-01T00:00:00.000Z',
      updatedAt: '2029-12-31T20:00:00.000Z',
    };
    const other = { ...draft, deviceId: randomUUID(), qrPayload: 'ticket-2' };
    const repository = new FirestoreDoorDraftRepository(db);
    await repository.save(draft);
    await repository.save(other);
    await repository.save({ ...draft, qrPayload: 'ticket-1b' });

    const stored = await db
      .collection('v2_door_drafts')
      .where('organizationId', '==', draft.organizationId)
      .get();
    expect(stored.size).toBe(2);

    const reopened = new Firestore({ projectId: 'demo-c1rcle' });
    const later = new FirestoreDoorDraftRepository(reopened);
    expect(await later.get(draft)).toEqual({ ...draft, qrPayload: 'ticket-1b' });
    expect(await later.get(other)).toEqual(other);

    await later.delete(draft);
    expect(await later.get(draft)).toBeNull();
    expect(await later.get(other)).toEqual(other);
    await later.delete(other);
    await reopened.terminate();
  });
});
