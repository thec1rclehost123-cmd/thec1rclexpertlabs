import Link from 'next/link';

import {
  EventMessage,
  EventMessageActions,
  messageActionClass,
  messageQuietActionClass,
} from '@/features/event-detail/components/EventMessage';

export default function ConfirmationNotFound() {
  return (
    <EventMessage
      title="We can’t find this booking"
      text="Check that you’re logged in with the account you booked with."
    >
      <EventMessageActions>
        <Link href="/tickets" className={messageActionClass}>
          Go to Tickets
        </Link>
        <Link href="/help" className={messageQuietActionClass}>
          Get help
        </Link>
      </EventMessageActions>
    </EventMessage>
  );
}
