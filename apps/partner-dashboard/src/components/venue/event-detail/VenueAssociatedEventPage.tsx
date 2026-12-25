import { notFound } from 'next/navigation';

import { VenueLiveEventSummaryScreen } from '@/components/venue/screens/VenueLiveEventSummaryScreen';
import { loadPartnerEvent } from '@/lib/events/load-partner-event';
import { loadVenueEventDetail } from '@/lib/events/load-venue-event-detail';

export async function VenueEventSummaryPage({
  params,
}: {
  readonly params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const record = await loadVenueEventDetail(eventId).catch(() => null);
  if (!record) notFound();

  // Only the owner can postpone or cancel, so a Host's event stays view only here.
  const ownedEvent =
    record.event.ownerType === 'venue' ? await loadPartnerEvent(eventId).catch(() => null) : null;

  return <VenueLiveEventSummaryScreen record={record} ownedEvent={ownedEvent} />;
}
