'use client';

import Link from 'next/link';

import {
  EventMessage,
  EventMessageActions,
  messageActionClass,
  messageQuietActionClass,
} from '@/features/event-detail/components/EventMessage';

export default function EventDetailError({ reset }: { reset: () => void }) {
  return (
    <EventMessage
      title="Something went wrong"
      text="It’s on our side, not yours. Try again in a moment."
    >
      <EventMessageActions>
        <button type="button" onClick={reset} className={messageActionClass}>
          Try again
        </button>
        <Link href="/explore" className={messageQuietActionClass}>
          Browse events
        </Link>
      </EventMessageActions>
    </EventMessage>
  );
}
