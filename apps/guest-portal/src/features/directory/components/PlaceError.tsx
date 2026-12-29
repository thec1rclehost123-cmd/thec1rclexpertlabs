'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { startTransition } from 'react';

import {
  EventMessage,
  EventMessageActions,
  messageActionClass,
  messageQuietActionClass,
} from '@/features/event-detail/components/EventMessage';

export function PlaceError({ reset }: { readonly reset: () => void }) {
  const router = useRouter();
  // The page failed on the server, so it has to be asked for again, not just redrawn.
  const retry = () => {
    startTransition(() => {
      router.refresh();
      reset();
    });
  };
  return (
    <EventMessage
      title="Something went wrong"
      text="It’s on our side, not yours. Try again in a moment."
    >
      <EventMessageActions>
        <button type="button" onClick={retry} className={messageActionClass}>
          Try again
        </button>
        <Link href="/explore" className={messageQuietActionClass}>
          Browse events
        </Link>
      </EventMessageActions>
    </EventMessage>
  );
}
