import type { DoorDraft, DoorDraftKey } from '../../domain/models/door-draft.js';
import type { DoorDraftRepository } from '../../domain/ports/repositories.js';

function mapKey(key: DoorDraftKey): string {
  return JSON.stringify([key.organizationId, key.eventId, key.userId, key.deviceId]);
}

export class MemoryDoorDraftRepository implements DoorDraftRepository {
  readonly drafts = new Map<string, DoorDraft>();

  async get(key: DoorDraftKey) {
    return this.drafts.get(mapKey(key)) ?? null;
  }

  async save(draft: DoorDraft) {
    this.drafts.set(mapKey(draft), structuredClone(draft));
  }

  async delete(key: DoorDraftKey) {
    this.drafts.delete(mapKey(key));
  }
}
