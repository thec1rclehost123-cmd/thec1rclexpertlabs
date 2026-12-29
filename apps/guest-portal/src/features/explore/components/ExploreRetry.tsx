'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

import { ExploreMessage, messageButtonClass } from './ExploreMessage';

/** `reset` alone would show the same failed answer again, so the page is asked for anew. */
export function ExploreRetry({ reset }: { readonly reset: () => void }) {
  const router = useRouter();
  const [waiting, startTransition] = useTransition();
  return (
    <ExploreMessage
      role="alert"
      title="Couldn’t load events"
      text="Check your connection and try again."
    >
      <button
        type="button"
        aria-disabled={waiting}
        onClick={() => {
          if (waiting) return;
          startTransition(() => {
            router.refresh();
            reset();
          });
        }}
        className={messageButtonClass}
      >
        {waiting ? 'Trying…' : 'Try again'}
      </button>
    </ExploreMessage>
  );
}
