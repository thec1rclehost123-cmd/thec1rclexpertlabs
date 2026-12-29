'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

/** Asks the server for this page again. */
export function RetryButton({ className }: { readonly className: string | undefined }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      className={className}
      onClick={() => {
        startTransition(() => {
          router.refresh();
        });
      }}
    >
      {pending ? 'Trying…' : 'Try again'}
    </button>
  );
}
