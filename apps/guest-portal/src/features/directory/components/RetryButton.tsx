'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

import ui from '@/components/ui/ui.module.css';

/** Loads the page's data again without leaving the page. */
export function RetryButton() {
  const router = useRouter();
  const [loading, startLoading] = useTransition();
  return (
    <button
      type="button"
      className={ui['pill']}
      disabled={loading}
      onClick={() => {
        startLoading(() => {
          router.refresh();
        });
      }}
    >
      {loading ? 'Loading' : 'Try again'}
    </button>
  );
}
