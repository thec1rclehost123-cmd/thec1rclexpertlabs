import 'server-only';

import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';

import { isApiClientError } from '@c1rcle/api-client';

import { createServerApiClient } from '@/lib/api/server-client';
import { partnerEventDtoSchema } from '@/lib/events/event-editability';
import { getActiveOrgIdFromCookieHeader } from '@/lib/org/active-org-cookie';

import type { PartnerEventDto } from '@/lib/events/event-editability';

export async function loadPartnerEvent(eventId: string): Promise<PartnerEventDto> {
  const cookieHeader = (await cookies()).toString();
  const organizationId = getActiveOrgIdFromCookieHeader(cookieHeader);
  if (!organizationId) redirect('/partner/select-organization');
  try {
    return await createServerApiClient(cookieHeader).get({
      path: `/api/v2/events/${encodeURIComponent(eventId)}`,
      schema: partnerEventDtoSchema,
      headers: { 'x-organization-id': organizationId },
    });
  } catch (error) {
    if (isApiClientError(error) && error.status === 404) notFound();
    throw error;
  }
}
