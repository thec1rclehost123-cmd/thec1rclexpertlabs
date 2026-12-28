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
  if (studio === 'venue') {
    // The gateway authorizes the door by event owner, so a Host's event stays with the Host.
    const venueRecord = await loadVenueEventDetail(eventId).catch(() => null);
    if (!venueRecord) notFound();
    if (venueRecord.event.ownerType === 'host') {
      return (
        <VenueEventReadOnlySection
          title="The Host manages this door"
          description="This event belongs to the Host, so only the Host's team can scan its tickets. Door Mode is available for events your Venue owns."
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
