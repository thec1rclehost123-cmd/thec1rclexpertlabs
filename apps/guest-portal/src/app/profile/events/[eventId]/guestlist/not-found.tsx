import Link from 'next/link';

import {
  EventMessage,
  EventMessageActions,
  messageActionClass,
} from '@/features/event-detail/components/EventMessage';

export default function GuestlistNotFound() {
  return (
    <EventMessage title="We can’t find that night" text="The link may be old or mistyped.">
      <EventMessageActions>
        <Link href="/explore" className={messageActionClass}>
          Browse events
        </Link>
      </EventMessageActions>
    </EventMessage>
  );
}
