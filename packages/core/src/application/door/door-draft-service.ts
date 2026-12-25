import { InvalidOperationError, NotFoundError } from '../../domain/errors.js';
import { isSessionValid } from '../../domain/models/event-code.js';

import type { ScannerService } from './scanner-service.js';
import type { EntityId } from '../../domain/identity.js';
import type { DoorDraft, DoorDraftKey } from '../../domain/models/door-draft.js';
import type { ActorContext, ServiceDeps } from '../context.js';

/**
 * ─── Door Mode draft ────────────────────────────────────────────────────────
 * Saves an operator's unfinished ticket check so a refresh can bring it back.
 * It is a convenience, never an authority: restoring a draft admits nobody, and
 * scanning still needs the scanner-session token, which is not stored here.
 */

export interface DoorDraftServiceDeps {
  scanner: ScannerService;
  doorDrafts: ServiceDeps['repositories']['doorDrafts'];
  scannerSessions: ServiceDeps['repositories']['scannerSessions'];
  eventCodes: ServiceDeps['repositories']['eventCodes'];
  config: ServiceDeps['config'];
}

export interface DoorDraftView {
  sessionId: EntityId;
  shiftActive: boolean;
  gate: string | null;
  qrPayload: string;
  sessionExpiresAt: string;
  updatedAt: string;
}

export interface DoorDraftService {
  get(eventId: EntityId, deviceId: string, actor: ActorContext): Promise<DoorDraftView | null>;
  save(
    command: { eventId: EntityId; sessionId: EntityId; qrPayload: string },
    actor: ActorContext,
  ): Promise<DoorDraftView>;
  discard(eventId: EntityId, deviceId: string, actor: ActorContext): Promise<void>;
}

export function createDoorDraftService(deps: DoorDraftServiceDeps): DoorDraftService {
  /** Always the caller's own identity, so nobody can name another person's draft. */
  function keyFor(eventId: EntityId, deviceId: string, actor: ActorContext): DoorDraftKey {
    return {
      organizationId: actor.organizationId,
      eventId,
      userId: actor.userId,
      deviceId,
    };
  }

  async function toView(draft: DoorDraft): Promise<DoorDraftView> {
    const session = await deps.scannerSessions.findById(draft.sessionId);
    const code = session ? await deps.eventCodes.findById(session.codeId) : null;
    return {
      sessionId: draft.sessionId,
      shiftActive: session !== null && isSessionValid(session),
      gate: code?.gate ?? null,
      qrPayload: draft.qrPayload,
      sessionExpiresAt: draft.expiresAt,
      updatedAt: draft.updatedAt,
    };
  }

  return {
    async get(eventId, deviceId, actor) {
      const key = keyFor(eventId, deviceId, actor);
      const draft = await deps.doorDrafts.get(key);
      if (!draft) return null;
      if (Date.parse(draft.expiresAt) <= deps.config.clock.now().getTime()) {
        await deps.doorDrafts.delete(key);
        return null;
      }
      return toView(draft);
    },

    async save(command, actor) {
      // Checks the tenant. The rest must match too: a draft belongs to the
      // person who opened the shift, on the device and event it was opened for.
      const session = await deps.scanner.getSession(command.sessionId, actor);
      if (
        session.eventId !== command.eventId ||
        session.createdBy !== actor.userId ||
        session.deviceId === null
      ) {
        throw new NotFoundError('Scanner session', command.sessionId);
      }
      if (!isSessionValid(session)) {
        throw new InvalidOperationError(
          'Your door shift has ended. Please enter the door code to start again.',
        );
      }
      const draft: DoorDraft = {
        ...keyFor(command.eventId, session.deviceId, actor),
        schemaVersion: 1,
        sessionId: session.id,
        qrPayload: command.qrPayload,
        expiresAt: session.expiresAt,
        updatedAt: deps.config.clock.now().toISOString(),
      };
      await deps.doorDrafts.save(draft);
      return toView(draft);
    },

    async discard(eventId, deviceId, actor) {
      await deps.doorDrafts.delete(keyFor(eventId, deviceId, actor));
    },
  };
}
