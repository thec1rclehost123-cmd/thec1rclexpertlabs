import type { EntityId } from '../identity.js';

/**
 * One draft per operator, event and device. The device is part of the key
 * because door staff often share one login across several phones.
 */
export interface DoorDraftKey {
  readonly organizationId: EntityId;
  readonly eventId: EntityId;
  readonly userId: EntityId;
  readonly deviceId: string;
}

/** Never holds the door code or the scanner-session token. */
export interface DoorDraft extends DoorDraftKey {
  readonly schemaVersion: 1;
  readonly sessionId: EntityId;
  readonly qrPayload: string;
  /** The shift's own expiry. A draft is never returned after this. */
  readonly expiresAt: string;
  readonly updatedAt: string;
}
