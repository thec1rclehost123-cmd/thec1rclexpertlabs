'use client';

import { useCallback, useEffect, useState } from 'react';
import { z } from 'zod';

import { isApiClientError } from '@c1rcle/api-client';
import {
  eventDtoSchema,
  publicTicketTierListResponseSchema,
  venueDtoSchema,
} from '@c1rcle/contracts';

import { apiClient } from '@/lib/api/client';
import { bffClient } from '@/lib/bff/bff-client';

import type { EventDto } from '@c1rcle/contracts';

export const waitlistEntrySchema = z.object({
  id: z.string(),
  eventId: z.string(),
  tierId: z.string(),
  sequence: z.number().int().positive(),
  status: z.enum(['waiting', 'offered', 'accepted', 'expired', 'cancelled']),
  offerExpiresAt: z.iso.datetime().nullable(),
});
const entriesSchema = z.object({ items: z.array(waitlistEntrySchema) });

export type WaitlistEntry = z.infer<typeof waitlistEntrySchema>;
export interface WaitlistPlace {
  readonly entry: WaitlistEntry;
  readonly event: EventDto | null;
  readonly tierName: string | null;
  readonly venueName: string | null;
}

const LOOKUP_TIMEOUT_MS = 10_000;

/** A ticket is being kept for this guest right now. */
export function isOfferOpen(entry: WaitlistEntry, now = Date.now()): boolean {
  return (
    (entry.status === 'offered' || entry.status === 'accepted') &&
    (entry.offerExpiresAt === null || Date.parse(entry.offerExpiresAt) > now)
  );
}

async function describePlace(entry: WaitlistEntry): Promise<WaitlistPlace> {
  const path = `/api/v2/public/events/${encodeURIComponent(entry.eventId)}`;
  const options = { timeoutMs: LOOKUP_TIMEOUT_MS, retries: 0 };
  const [event, tiers] = await Promise.all([
    apiClient.get({ path, schema: eventDtoSchema, ...options }).catch(() => null),
    apiClient
      .get({ path: `${path}/tiers`, schema: publicTicketTierListResponseSchema, ...options })
      .catch(() => null),
  ]);
  const venue = event?.venueId
    ? await apiClient
        .get({
          path: `/api/v2/public/venues/by-id/${event.venueId}`,
          schema: venueDtoSchema,
          ...options,
        })
        .catch(() => null)
    : null;
  return {
    entry,
    event,
    venueName: event?.externalLocation?.name ?? venue?.name ?? null,
    tierName: tiers?.items.find((tier) => tier.id === entry.tierId)?.name ?? null,
  };
}

/** Lines the guest is standing in. An ended offer stays until its night has started. */
export function useWaitlist() {
  const [places, setPlaces] = useState<readonly WaitlistPlace[]>([]);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const reload = useCallback(() => {
    setAttempt((value) => value + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    void bffClient
      .get({ path: '/api/waitlist', schema: entriesSchema, retries: 0 })
      .then((response) =>
        Promise.all(
          response.items.filter((entry) => entry.status !== 'cancelled').map(describePlace),
        ),
      )
      .then((found) => {
        if (cancelled) return;
        const now = Date.now();
        setPlaces(
          found.filter(({ entry, event }) =>
            event ? Date.parse(event.startAt) > now : entry.status !== 'expired',
          ),
        );
        setFailed(false);
      })
      .catch((error: unknown) => {
        // A server without waitlists answers 404. That is an empty list, not a fault.
        if (!cancelled) setFailed(!(isApiClientError(error) && error.status === 404));
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  return { places, failed, reload };
}
