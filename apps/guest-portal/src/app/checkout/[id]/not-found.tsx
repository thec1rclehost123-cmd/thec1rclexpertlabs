import Link from 'next/link';

import {
  EventMessage,
  EventMessageActions,
  messageActionClass,
  messageQuietActionClass,
} from '@/features/event-detail/components/EventMessage';

export default function CheckoutNotFound() {
  return (
    <EventMessage
      title="This night isn’t here"
      text="The link may be old, or the night may be over."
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
