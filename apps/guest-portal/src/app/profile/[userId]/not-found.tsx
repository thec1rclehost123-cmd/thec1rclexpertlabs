import Link from 'next/link';

import {
  EventMessage,
  EventMessageActions,
  messageActionClass,
} from '@/features/event-detail/components/EventMessage';

export default function PublicProfileNotFound() {
  return (
    <EventMessage title="This profile isn’t here" text="There’s nothing to show at this address.">
      <EventMessageActions>
        <Link href="/explore" className={messageActionClass}>
          Browse events
        </Link>
      </EventMessageActions>
    </EventMessage>
  );
}
