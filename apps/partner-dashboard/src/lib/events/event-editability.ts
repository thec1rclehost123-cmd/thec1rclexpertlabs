import { z } from 'zod';

import { eventOperationsDtoSchema } from '@c1rcle/contracts';

import type { EventOperationsDto } from '@c1rcle/contracts';

/**
 * The gateway marks cancelled and archived events with `editable: false`.
 * The shared contract does not declare the field yet, so the partner
 * dashboard extends the schema locally; otherwise zod would strip it.
 */
export const partnerEventDtoSchema = eventOperationsDtoSchema.extend({
  editable: z.boolean().optional(),
});
export type PartnerEventDto = EventOperationsDto & { readonly editable?: boolean | undefined };

/**
 * Only an explicit `false` locks an event. Older gateways omit the field, and
 * treating a missing value as locked would hide Edit on every event.
 */
export function isEventLocked(event: { readonly editable?: boolean | undefined }): boolean {
  return event.editable === false;
}
