import { z } from 'zod';

import { opaqueIdSchema } from './shared.js';

/**
 * ─── Door Mode draft ────────────────────────────────────────────────────────
 * The unfinished ticket check of one operator on one device, so a page refresh
 * does not lose it. The door code and the scanner-session token are
 * credentials: neither has a field here, and `.strict()` refuses extra ones.
 */

/** Same limit as `scanRequestSchema.qrPayload`; empty means "no open ticket". */
const draftQrPayloadSchema = z.string().max(512);

export const doorDraftQuerySchema = z.object({ deviceId: z.string().min(1).max(128) });

export const doorDraftSaveBodySchema = z
  .object({ sessionId: opaqueIdSchema, qrPayload: draftQrPayloadSchema })
  .strict();
export type DoorDraftSaveBody = z.infer<typeof doorDraftSaveBodySchema>;

export const doorDraftDtoSchema = z
  .object({
    sessionId: opaqueIdSchema,
    /** False once the shift is revoked: the ticket is kept, the shift is not. */
    shiftActive: z.boolean(),
    gate: z.string().nullable(),
    qrPayload: draftQrPayloadSchema,
    sessionExpiresAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
  })
  .strict();
export type DoorDraftDto = z.infer<typeof doorDraftDtoSchema>;

export const doorDraftResponseSchema = z.object({ draft: doorDraftDtoSchema.nullable() }).strict();
export type DoorDraftResponse = z.infer<typeof doorDraftResponseSchema>;
