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

export default function ProfileError({ reset }: { readonly reset: () => void }) {
  const router = useRouter();
  return (
    <EventMessage
      title="Something went wrong"
      text="It’s on our side, not yours. Try again in a moment."
    >
      <EventMessageActions>
        <button
          type="button"
          onClick={() => {
            // Refresh first: the failed read happened on the server.
            startTransition(() => {
              router.refresh();
              reset();
            });
          }}
          className={messageActionClass}
        >
          Try again
        </button>
        <Link href="/explore" className={messageQuietActionClass}>
          Browse events
        </Link>
      </EventMessageActions>
    </EventMessage>
  );
}
