'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';

import { EmptyState, ErrorState, LoadingState } from '@/components/partner-v3/States';
import { useVenueCalendar } from '@/lib/calendar/use-venue-calendar';
import { currentMonthKey } from '@/lib/calendar/venue-calendar-repository';
import { clearDraftPoster } from '@/lib/events/draft-poster-store';
import { discardHostEventDraft } from '@/lib/events/event-draft-repository';
import { deletePartnerEvent, publishVenueEvent } from '@/lib/events/venue-event-repository';
import { useConnectedPromoters } from '@/lib/partner/use-connected-promoters';

import { canSelectEventDate, isPastEventDate } from './event-date-selection';
import { PartnerEventEditor } from './PartnerEventEditor';

import type { EventEditorData, EventEditorDraft } from '@/data/partner-data-source';

export function VenueEventEditorRoute({
  organizationId,
  data,
  initialStep,
  initialVenueId,
  initialDate,
  initialSlotId,
}: {
  readonly organizationId: string | null;
  readonly data: EventEditorData;
  readonly initialStep?: string;
  readonly initialVenueId?: string;
  readonly initialDate?: string;
  readonly initialSlotId?: string;
}) {
  const router = useRouter();
  // Keep the same key for retries of one publish intent.
  const workflowKeyRef = useRef<string | null>(null);
  // Keep the availability request range stable while the user changes the
  // selected date. Changing the query param otherwise changes the request key,
  // renders the loading state, and unmounts the editor (discarding its draft).
  const [anchorMonth] = useState(() =>
    initialDate && /^\d{4}-\d{2}-\d{2}$/.test(initialDate)
      ? initialDate.slice(0, 7)
      : currentMonthKey(),
  );
  const state = useVenueCalendar({
    organizationId,
    anchorMonth,
    ...(initialVenueId ? { venueId: initialVenueId } : {}),
    monthsAfter: 12,
  });
  const promoters = useConnectedPromoters(organizationId);

  if (!organizationId) {
    return (
      <EmptyState
        title="Choose an organization"
        description="Select an active venue organization before creating an event."
      />
    );
  }
  if (state.loading || promoters.loading) return <LoadingState label="Loading event setup" />;
  if (state.error) {
    return (
      <ErrorState
        title="Availability unavailable"
        description={state.error}
        onRetry={state.retry}
      />
    );
  }
  if (promoters.error) {
    return (
      <ErrorState
        title="Promoters unavailable"
        description={promoters.error}
        onRetry={promoters.retry}
      />
    );
  }
  if (!state.data?.venue || !state.data.calendar) {
    return (
      <EmptyState
        title="No active venue"
        description="Create or activate a venue before creating an event."
        action={
          <button
            type="button"
            className="rounded-xl bg-[#FF4400] px-6 py-3 text-xs font-black uppercase tracking-widest text-white hover:bg-[#ff5b1f]"
            onClick={() => {
              state.retry();
            }}
          >
            Retry
          </button>
        }
      />
    );
  }

  const selectedVenue = state.data.venue;
  const artwork = data.artworkOptions[0] ?? data.defaultDraft.artwork;
  const liveData: EventEditorData = {
    ...data,
    promoters: promoters.data,
    venues: state.data.venues.map((venue, index) => ({
      id: venue.id,
      name: venue.name,
      meta: [venue.city, venue.capacity ? `${String(venue.capacity)} capacity` : 'Capacity not set']
        .filter(Boolean)
        .join(' · '),
      artwork: data.artworkOptions[index % Math.max(1, data.artworkOptions.length)] ?? artwork,
    })),
    defaultDraft: { ...data.defaultDraft, venueId: selectedVenue.id },
  };

  const requestedDay = state.data.calendar.months
    .flatMap((month) => month.days)
    .find((day) => day.date === initialDate);
  const usableInitialDate =
    requestedDay &&
    !isPastEventDate(requestedDay.date) &&
    canSelectEventDate(requestedDay.state, 'venue')
      ? initialDate
      : undefined;
  const publishEvent = async (draft: EventEditorDraft) => {
    workflowKeyRef.current ??= crypto.randomUUID();
    const created: { eventId: string | null } = { eventId: null };
    try {
      await publishVenueEvent(organizationId, draft, workflowKeyRef.current, {
        onEventCreated: (eventId) => {
          created.eventId = eventId;
        },
      });
    } catch (cause: unknown) {
      // The event was created but a later step failed. Remove the half-made event; once it is
      // gone, a new key lets the user submit again (possibly with changed details) instead of
      // replaying the old one and getting "already sent with different details". If the delete
      // fails, keep the key so a retry replays the same event rather than making a second one.
      if (created.eventId) {
        const deleted = await deletePartnerEvent(organizationId, created.eventId).then(
          () => true,
          () => false,
        );
        if (deleted) workflowKeyRef.current = null;
      }
      throw cause;
    }
    workflowKeyRef.current = null;
    // The event is already live, so a failed cleanup must not look like a failed publish.
    await Promise.allSettled([
      discardHostEventDraft(organizationId),
      clearDraftPoster(organizationId),
    ]);
    const params = new URLSearchParams({ month: draft.date.slice(0, 7), date: draft.date });
    router.push(`/partner/venue/calendar?${params.toString()}`);
  };

  return (
    <PartnerEventEditor
      data={liveData}
      availability={state.data.calendar}
      mode="create"
      organizationId={organizationId}
      initialVenueId={selectedVenue.id}
      onSubmit={publishEvent}
      {...(initialStep ? { initialStep } : {})}
      {...(usableInitialDate ? { initialDate: usableInitialDate } : {})}
      {...(initialSlotId ? { initialSlotId } : {})}
    />
  );
}
