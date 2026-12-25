'use client';

import { useRef } from 'react';

import { isApiClientError } from '@c1rcle/api-client';

import { PartnerDashboardSkeleton } from '@/components/partner-v3/PartnerDashboardSkeleton';
import { EmptyState, ErrorState } from '@/components/partner-v3/States';
import { useVenueCalendar } from '@/lib/calendar/use-venue-calendar';
import {
  blockVenueDate,
  currentMonthKey,
  publishVenueAvailability,
  unblockVenueDate,
  unpublishVenueAvailability,
  type CreateVenueBlockInput,
  type PublishVenueAvailabilityInput,
} from '@/lib/calendar/venue-calendar-repository';

import { VenueCalendarScreen } from './VenueCalendarScreen';

export function VenueCalendarRoute({
  organizationId,
  initialMonth,
  initialDate,
  initialDialog,
  initialAvailabilityDialog,
}: {
  readonly organizationId: string | null;
  readonly initialMonth?: string;
  readonly initialDate?: string;
  readonly initialDialog?: boolean;
  readonly initialAvailabilityDialog?: boolean;
}) {
  const unblockIdempotencyKeys = useRef(new Map<string, string>());
  const unpublishIdempotencyKeys = useRef(new Map<string, string>());
  const availabilityIdempotencyKeys = useRef(new Map<string, string>());
  const state = useVenueCalendar({
    organizationId,
    anchorMonth: initialMonth ?? currentMonthKey(),
    monthsBefore: 1,
    monthsAfter: 12,
  });
  // B2: one Idempotency-Key per block intent — reused across retries of the
  // same block, reset once it succeeds so the next block is a new intent.
  const blockKeyRef = useRef<string | null>(null);

  if (!organizationId) {
    return (
      <EmptyState
        title="Choose an organization"
        description="Select an active venue organization to view its calendar."
      />
    );
  }
  if (state.loading) {
    return <PartnerDashboardSkeleton label="Loading venue calendar…" />;
  }
  if (state.error) {
    return (
      <ErrorState title="Calendar unavailable" description={state.error} onRetry={state.retry} />
    );
  }
  if (!state.data?.venue || !state.data.calendar) {
    return (
      <EmptyState
        title="No active venue"
        description="Create or activate a venue before managing its calendar."
      />
    );
  }
  const venueId = state.data.venue.id;

  return (
    <VenueCalendarScreen
      data={state.data.calendar}
      initialMonth={initialMonth ?? currentMonthKey()}
      {...(initialDate ? { initialDate } : {})}
      {...(initialDialog ? { initialDialog } : {})}
      {...(initialAvailabilityDialog ? { initialAvailabilityDialog } : {})}
      onBlockDate={async (input: CreateVenueBlockInput) => {
        blockKeyRef.current ??= crypto.randomUUID();
        try {
          await blockVenueDate({
            organizationId,
            venueId,
            input,
            idempotencyKey: blockKeyRef.current,
          });
        } catch (error) {
          // A clear refusal ends this attempt, so a corrected date needs a new key.
          // Network failures keep it, so a retry can't block the date twice.
          if (isApiClientError(error) && !error.isRetryable) blockKeyRef.current = null;
          throw error;
        }
        blockKeyRef.current = null;
        state.retry();
      }}
      onUnblockDate={async (blockId) => {
        let idempotencyKey = unblockIdempotencyKeys.current.get(blockId);
        if (!idempotencyKey) {
          idempotencyKey = crypto.randomUUID();
          unblockIdempotencyKeys.current.set(blockId, idempotencyKey);
        }
        await unblockVenueDate({ organizationId, venueId, blockId, idempotencyKey });
        state.retry();
      }}
      onUnpublishAvailability={async (availabilityId) => {
        let idempotencyKey = unpublishIdempotencyKeys.current.get(availabilityId);
        if (!idempotencyKey) {
          idempotencyKey = crypto.randomUUID();
          unpublishIdempotencyKeys.current.set(availabilityId, idempotencyKey);
        }
        await unpublishVenueAvailability({
          organizationId,
          venueId,
          availabilityId,
          idempotencyKey,
        });
        unpublishIdempotencyKeys.current.delete(availabilityId);
        state.retry();
      }}
      onPublishAvailability={async (input: PublishVenueAvailabilityInput) => {
        const key = JSON.stringify(input);
        let idempotencyKey = availabilityIdempotencyKeys.current.get(key);
        if (!idempotencyKey) {
          idempotencyKey = crypto.randomUUID();
          availabilityIdempotencyKeys.current.set(key, idempotencyKey);
        }
        await publishVenueAvailability({
          organizationId,
          venueId,
          input,
          idempotencyKey,
        });
        availabilityIdempotencyKeys.current.delete(key);
        state.retry();
      }}
    />
  );
}
