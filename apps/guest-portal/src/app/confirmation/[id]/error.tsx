'use client';

import Link from 'next/link';

import {
  EventMessage,
  EventMessageActions,
  messageActionClass,
  messageQuietActionClass,
} from '@/features/event-detail/components/EventMessage';

export default function ConfirmationError({ reset }: { error: Error; reset: () => void }) {
  return (
    <EventMessage
      title="We can’t show this booking right now"
      text="It’s on our side, not yours. If you paid, please don’t pay again."
    >
      <EventMessageActions>
        <button type="button" onClick={reset} className={messageActionClass}>
          Try again
        </button>
        <Link href="/tickets" className={messageQuietActionClass}>
          Go to Tickets
        </Link>
      </EventMessageActions>
    </EventMessage>
  );
}
