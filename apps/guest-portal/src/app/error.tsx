'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { startTransition } from 'react';

import { MessageScreen, mainActionClass, quietActionClass } from '@/features/info/MessageScreen';
import { useOnline } from '@/features/info/use-online';

export default function PageError({
  error,
  reset,
}: {
  readonly error: Error & { digest?: string };
  readonly reset: () => void;
}) {
  const router = useRouter();
  const online = useOnline();
  return (
    <MessageScreen
      title={online ? 'Something went wrong' : 'You’re offline'}
      text={
        online
          ? 'It’s on our side, not yours. Try again in a moment.'
          : 'Check your connection, then try again.'
      }
      note={error.digest ? `Error code: ${error.digest}` : undefined}
    >
      <button
        type="button"
        className={mainActionClass}
        onClick={() => {
          // Ask the server again too: reset alone would only redraw the same failed answer.
          startTransition(() => {
            router.refresh();
            reset();
          });
        }}
      >
        Try again
      </button>
      <Link href="/help" className={quietActionClass}>
        Get help
      </Link>
    </MessageScreen>
  );
}
