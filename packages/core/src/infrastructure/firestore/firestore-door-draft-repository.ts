import type { DoorDraft, DoorDraftKey } from '../../domain/models/door-draft.js';
import type { DoorDraftRepository } from '../../domain/ports/repositories.js';
import type { Firestore } from 'firebase-admin/firestore';

const COLLECTION = 'v2_door_drafts';

function documentId(key: DoorDraftKey): string {
  return [key.organizationId, key.eventId, key.userId, key.deviceId]
    .map((part) => encodeURIComponent(part))
    .join('__');
}

export class FirestoreDoorDraftRepository implements DoorDraftRepository {
  constructor(private readonly db: Firestore) {}

  async get(key: DoorDraftKey) {
    const snapshot = await this.db.collection(COLLECTION).doc(documentId(key)).get();
    return (snapshot.data() as DoorDraft | undefined) ?? null;
  }

  async save(draft: DoorDraft) {
    await this.db.collection(COLLECTION).doc(documentId(draft)).set(draft);
  }

  async delete(key: DoorDraftKey) {
    await this.db.collection(COLLECTION).doc(documentId(key)).delete();
  }
}
