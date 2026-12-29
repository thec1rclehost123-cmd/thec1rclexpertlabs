'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { isApiClientError } from '@c1rcle/api-client';
import { useSessionStore } from '@c1rcle/auth';
import { savedEventStateSchema } from '@c1rcle/contracts/saved-events';

import styles from '@/features/event-detail/components/EventDetailView.module.css';
import { EventIcon } from '@/features/event-detail/components/EventIcon';
import { guestContinuePath } from '@/lib/auth/continue-path';
import { csrfHeaders } from '@/lib/bff/csrf';

import { savedClient } from './client';
import { savedEventReturnPath } from './return-intent';

export function SaveEventControl({
  eventId,
  slug,
  variant = 'round',
}: {
  eventId: string;
  slug: string;
  /** `round` is the heart on the poster. `main` is the page's big button. */
  variant?: 'round' | 'main';
}) {
  const session = useSessionStore();
  const router = useRouter();
  const userId = session.session?.user.id;
  const [snapshot, setSnapshot] = useState<{
    userId: string;
    eventId: string;
    saved: boolean;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [deniedFor, setDeniedFor] = useState<string | null>(null);
  const accountRequired = Boolean(userId && deniedFor === userId);
  const saved =
    snapshot &&
    session.status === 'authenticated' &&
    snapshot.userId === userId &&
    snapshot.eventId === eventId
      ? snapshot.saved
      : undefined;
  const path = `/api/saved-events/${encodeURIComponent(eventId)}`;
  const continuePath = savedEventReturnPath(
    slug,
    typeof window === 'undefined' ? '' : window.location.search,
  );
  useEffect(() => {
    if (session.status !== 'authenticated' || !userId) return;
    let active = true;
    void savedClient
      .get({ path, schema: savedEventStateSchema })
      .then((value) => {
        if (active) {
          setSnapshot({ userId, eventId, saved: value.saved });
          setDeniedFor(null);
          setError('');
        }
      })
      .catch((failure: unknown) => {
        if (!active) return;
        if (isApiClientError(failure) && (failure.status === 401 || failure.status === 403))
          setDeniedFor(userId);
        else setError('Save status could not be loaded. Try again.');
      });
    return () => {
      active = false;
    };
  }, [path, userId, session.status, eventId]);
  async function toggle() {
    if (busy) return;
    if (session.status !== 'authenticated' || !userId) {
      router.push(`/login?next=${encodeURIComponent(continuePath)}`);
      return;
    }
    if (accountRequired) {
      router.push(guestContinuePath(continuePath));
      return;
    }
    setBusy(true);
    setError('');
    try {
      const result =
        saved === undefined
          ? await savedClient.get({ path, schema: savedEventStateSchema })
          : await savedClient.put({
              path,
              body: { saved: !saved },
              schema: savedEventStateSchema,
              headers: csrfHeaders(),
            });
      setSnapshot({ userId, eventId, saved: result.saved });
    } catch (failure) {
      if (isApiClientError(failure) && (failure.status === 401 || failure.status === 403))
        router.push(continuePath);
      else setError('That change could not be saved. Try again.');
    } finally {
      setBusy(false);
    }
  }
  const needsRetry = saved === undefined && error !== '' && !accountRequired;
  const label = needsRetry ? 'Retry save status' : saved ? 'Unsave event' : 'Save event';
  const button = {
    type: 'button',
    'aria-label': label,
    'aria-pressed': saved ?? false,
    disabled:
      busy ||
      !session.hydrated ||
      (session.status === 'authenticated' && saved === undefined && !error && !accountRequired),
    onClick: () => void toggle(),
  } as const;
  return (
    <>
      {variant === 'main' ? (
        <button {...button} className={`${styles['cta'] ?? ''} ${styles['ctaCalm'] ?? ''}`}>
          <span className={styles['ctaLabel']}>
            {needsRetry ? 'Try again' : saved ? 'Saved' : 'Save this night'}
          </span>
          <span className={styles['ctaDetail']}>Not on sale yet</span>
        </button>
      ) : (
        <button {...button} className={styles['round']}>
          <span className={saved ? 'text-[#FF6B3F]' : undefined}>
            <EventIcon name="heart" filled={saved ?? false} />
          </span>
        </button>
      )}
      {error && (
        <p
          role="status"
          className="fixed inset-x-4 top-[88px] z-[60] mx-auto w-fit max-w-md rounded-[26px] bg-[#1c1c1c] px-6 py-3 text-center text-base font-medium text-white shadow-2xl"
        >
          {error}
        </p>
      )}
    </>
  );
}
