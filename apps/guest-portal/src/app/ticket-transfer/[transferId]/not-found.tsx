import Link from 'next/link';

import {
  EventMessage,
  EventMessageActions,
  messageActionClass,
  messageQuietActionClass,
} from '@/features/event-detail/components/EventMessage';

export default function TicketTransferNotFound() {
  return (
    <EventMessage
      title="This link doesn’t work"
      text="Check that you copied the whole link, or ask for it again."
    >
      <EventMessageActions>
        <Link href="/tickets" className={messageActionClass}>
          Go to Tickets
        </Link>
        <Link href="/explore" className={messageQuietActionClass}>
          Browse events
        </Link>
      </EventMessageActions>
    </EventMessage>
  );
}
