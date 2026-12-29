import Link from 'next/link';

import {
  EventMessage,
  EventMessageActions,
  messageActionClass,
  messageQuietActionClass,
} from '@/features/event-detail/components/EventMessage';

export default function HostProfileNotFound() {
  return (
    <EventMessage
      title="This host isn’t here"
      text="The link may be old, or the page may have been taken down."
    >
      <EventMessageActions>
        <Link href="/explore" className={messageActionClass}>
          Browse events
        </Link>
        <Link href="/search" className={messageQuietActionClass}>
          Search
        </Link>
      </EventMessageActions>
    </EventMessage>
  );
}
