'use client';

import Link from 'next/link';

import {
  EventMessage,
  EventMessageActions,
  messageActionClass,
  messageQuietActionClass,
} from '@/features/event-detail/components/EventMessage';

export default function CheckoutError({ reset }: { error: Error; reset: () => void }) {
  return (
    <EventMessage
      title="Something went wrong"
      text="It’s on our side, not yours. If you already paid, check Tickets before you try again."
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
