import { isApiClientError } from '@c1rcle/api-client';

import { apiClient } from '@/lib/api/client';

import { isEventLocked, partnerEventDtoSchema } from './event-editability';

export const EVENT_NOT_EDITABLE_CODE = 'event_not_editable';
export const EVENT_NOT_EDITABLE_FALLBACK =
  'This event was cancelled or archived, so it can no longer be changed.';

function hasNotEditableCode(error: unknown): boolean {
  return isApiClientError(error) && (error.code as string) === EVENT_NOT_EDITABLE_CODE;
}

/**
 * Decides whether a failed save means the event became read-only while the
 * editor was open. The API client currently folds `event_not_editable` into a
 * generic 409 `conflict`, so for a 409 without that code the event is re-read
 * (once, never retrying the save) to tell it apart from a stale-version clash.
 */
export async function isEventNotEditableError(
  error: unknown,
  organizationId: string,
  eventId: string,
): Promise<boolean> {
  if (hasNotEditableCode(error)) return true;
  if (!isApiClientError(error) || error.status !== 409) return false;
  try {
    const latest = await apiClient.get({
      path: `/api/v2/events/${encodeURIComponent(eventId)}`,
      schema: partnerEventDtoSchema,
      headers: { 'x-organization-id': organizationId },
    });
    return isEventLocked(latest) || latest.status === 'cancelled' || latest.status === 'archived';
  } catch {
    return false;
  }
}
