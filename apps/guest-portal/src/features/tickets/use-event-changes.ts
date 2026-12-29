'use client';

import { useCallback, useEffect, useState } from 'react';

import {
  eventChangeResponseDtoSchema,
  markReadResultDtoSchema,
  notificationListResponseSchema,
} from '@c1rcle/contracts/client';

import { bffClient } from '@/lib/bff/bff-client';
import { csrfHeaders } from '@/lib/bff/csrf';

import type { SocialNotificationDto } from '@c1rcle/contracts/client';

export type EventNotice = SocialNotificationDto;
export type NoticeAnswer = 'accepted' | 'refund_requested';

/** The guest can still answer this one. */
export function needsAnswer(notice: EventNotice): boolean {
  return Boolean(
    notice.eventChange &&
    !notice.eventChangeResponse &&
    (notice.eventChange.canAccept || notice.eventChange.canRequestRefund),
  );
}

/** Answered with "that works", or read and with nothing left to decide: no longer news. */
export function isNews(notice: EventNotice): boolean {
  if (notice.eventChangeResponse) return notice.eventChangeResponse.response === 'refund_requested';
  return needsAnswer(notice) || notice.readAt === null;
}

export interface EventChanges {
  readonly notices: readonly EventNotice[];
  readonly failed: boolean;
  readonly busy: boolean;
  readonly error: string | null;
  readonly reload: () => void;
  readonly markSeen: (notice: EventNotice) => Promise<void>;
  /** Saves one answer for each notice given. True when all of them were saved. */
  readonly answer: (notices: readonly EventNotice[], response: NoticeAnswer) => Promise<boolean>;
}

export function useEventChanges(): EventChanges {
  const [notices, setNotices] = useState<readonly EventNotice[]>([]);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const reload = useCallback(() => {
    setAttempt((value) => value + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    void bffClient
      .get({
        path: '/api/notifications/me',
        query: { limit: 100 },
        schema: notificationListResponseSchema,
        retries: 0,
      })
      .then((response) => {
        if (cancelled) return;
        setNotices(response.items.filter((item) => item.type === 'event.material_change'));
        setFailed(false);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  async function markSeen(notice: EventNotice) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await bffClient.post({
        path: '/api/notifications/me/read',
        body: { ids: [notice.id] },
        headers: csrfHeaders(),
        schema: markReadResultDtoSchema,
      });
      reload();
    } catch {
      setError('That didn’t save. Try again.');
    } finally {
      setBusy(false);
    }
  }

  async function answer(chosen: readonly EventNotice[], response: NoticeAnswer) {
    if (busy) return false;
    setBusy(true);
    setError(null);
    let saved = true;
    for (const notice of chosen) {
      if (!notice.eventChange) continue;
      try {
        const result = await bffClient.post({
          path: `/api/tickets/${encodeURIComponent(notice.eventChange.entitlementId)}/event-changes/${String(notice.eventChange.eventVersion)}/respond`,
          body: { response },
          headers: csrfHeaders(),
          schema: eventChangeResponseDtoSchema,
        });
        setNotices((current) =>
          current.map((item) =>
            item.id === notice.id
              ? {
                  ...item,
                  eventChangeResponse: {
                    response: result.response,
                    respondedAt: result.respondedAt,
                  },
                }
              : item,
          ),
        );
      } catch {
        saved = false;
      }
    }
    if (!saved) setError('Your answer didn’t save. Your pass hasn’t changed. Try again.');
    setBusy(false);
    return saved;
  }

  return { notices, failed, busy, error, reload, markSeen, answer };
}
