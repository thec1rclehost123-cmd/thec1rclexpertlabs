import { notFound } from 'next/navigation';

import { ConnectedScannerScreen } from '@/components/partner-v3/door/ConnectedScannerScreen';
import { VenueEventReadOnlySection } from '@/components/venue/event-detail/VenueEventReadOnlySection';
import { loadPartnerEvent } from '@/lib/events/load-partner-event';
import { loadVenueEventDetail } from '@/lib/events/load-venue-event-detail';

export default async function StudioEventDoorPage({
  params,
}: {
  readonly params: Promise<{ studio: string; eventId: string }>;
}) {
  const { studio, eventId } = await params;
  if (studio !== 'venue' && studio !== 'host') notFound();
  // The backend allows Door Mode only for the organization that owns the event.
  if (studio === 'venue') {
    const venueRecord = await loadVenueEventDetail(eventId).catch(() => null);
    if (!venueRecord) notFound();
    if (venueRecord.event.ownerType === 'host') {
      return (
        <VenueEventReadOnlySection
          title="The Host manages this door"
          description="This event belongs to the Host, so ticket scanning and scanner codes are managed from Host Studio."
        />
      );
    }
  }
  const event = await loadPartnerEvent(eventId);
  return (
    <ConnectedScannerScreen
      eventId={event.id}
      organizationId={event.organizationId}
      eventTitle={event.title}
      eventEndAt={event.endAt}
    />
  );
}
