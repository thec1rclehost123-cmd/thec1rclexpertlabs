import Link from 'next/link';

import {
  EventMessage,
  EventMessageActions,
  messageActionClass,
  messageQuietActionClass,
} from '@/features/event-detail/components/EventMessage';

export default function VenueProfileNotFound() {
  return (
    <EventMessage
      title="This venue isn’t here"
      text="The link may be old, or the page may have been taken down."
    >
      <EventMessageActions>
        <Link href="/hosts" className={messageActionClass}>
          See all venues
        </Link>
        <Link href="/explore" className={messageQuietActionClass}>
          Browse events
        </Link>
      </EventMessageActions>
    </EventMessage>
  );
}
