'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { useOverlayFocus } from '@/components/venue/useOverlayFocus';
import { describeApiError } from '@/lib/api/describe-error';
import {
  continueApprovedExternalEvent,
  deletePartnerEvent,
  unpublishPartnerEvent,
} from '@/lib/events/venue-event-repository';

import type { EventOperationsDto } from '@c1rcle/contracts';

type ConfirmAction = 'unpublish' | 'delete';

const unpublishableStatuses = new Set<EventOperationsDto['status']>(['published', 'sales_paused']);
const deletableStatuses = new Set<EventOperationsDto['status']>(['draft', 'review']);

const confirmCopy: Record<
  ConfirmAction,
  { title: string; body: string; confirm: string; busy: string; fallback: string }
> = {
  unpublish: {
    title: 'Unpublish',
    body: 'This takes the event off public listings and stops sales. It goes back to draft, so you can publish it again later.',
    confirm: 'Confirm unpublish',
    busy: 'Unpublishing…',
    fallback: 'The event could not be unpublished.',
  },
  delete: {
    title: 'Delete',
    body: 'This permanently removes the event. It cannot be undone.',
    confirm: 'Delete event',
    busy: 'Deleting…',
    fallback: 'The event could not be deleted.',
  },
};

/**
 * Publish, Unpublish and Delete for whoever owns the event: a Host or a Venue.
 * The server enforces roles and refuses to unpublish or delete an event that
 * guests have booked; its message is shown as is.
 */
export function EventPublicationControls({
  event,
  organizationId,
  eventsHref,
}: {
  readonly event: Pick<EventOperationsDto, 'id' | 'title' | 'status' | 'externalLocation'>;
  readonly organizationId: string;
  /** Where to go once the event is deleted. */
  readonly eventsHref: string;
}) {
  const router = useRouter();
  const [confirming, setConfirming] = useState<ConfirmAction | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const intentKey = useRef<string | null>(null);
  const busyRef = useRef(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const closeDialog = useCallback(() => {
    if (busyRef.current) return;
    intentKey.current = null;
    setConfirming(null);
  }, []);
  useOverlayFocus({
    containerRef: dialogRef,
    open: confirming !== null,
    onClose: closeDialog,
    restoreFocusRef: triggerRef,
    lockScroll: true,
  });

  const run = async (action: ConfirmAction | 'publish') => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    setMessage(null);
    intentKey.current ??= crypto.randomUUID();
    try {
      if (action === 'unpublish') {
        await unpublishPartnerEvent(organizationId, event.id, intentKey.current);
        setMessage('Event unpublished. Refreshing its current status.');
        router.refresh();
      } else if (action === 'delete') {
        await deletePartnerEvent(organizationId, event.id, intentKey.current);
        setMessage('Event deleted. Returning to your events.');
        router.push(eventsHref);
        router.refresh();
      } else {
        await continueApprovedExternalEvent(organizationId, event.id, intentKey.current);
        setMessage('Event published. Refreshing its current status.');
        router.refresh();
      }
      intentKey.current = null;
      busyRef.current = false;
      setConfirming(null);
    } catch (cause: unknown) {
      setError(
        describeApiError(
          cause,
          action === 'publish' ? 'The event could not be published.' : confirmCopy[action].fallback,
        ),
      );
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const open = (action: ConfirmAction, trigger: HTMLButtonElement) => {
    triggerRef.current = trigger;
    intentKey.current = crypto.randomUUID();
    setError(null);
    setConfirming(action);
  };

  // An external location has its own "Submit approved event" flow on the Host page.
  const canPublish = event.status === 'draft' && !event.externalLocation;
  const canUnpublish = unpublishableStatuses.has(event.status);
  const canDelete = deletableStatuses.has(event.status);
  if (!canPublish && !canUnpublish && !canDelete) return null;

  const copy = confirming ? confirmCopy[confirming] : null;
  return (
    <div>
      <div className="flex flex-wrap gap-3">
        {canPublish ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              // A retry keeps the same key, so a review step that already went through is replayed.
              void run('publish');
            }}
            className="rounded-full bg-orange-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            {busy && !confirming ? 'Publishing…' : 'Publish event'}
          </button>
        ) : null}
        {canUnpublish ? (
          <button
            type="button"
            disabled={busy}
            onClick={(click) => {
              open('unpublish', click.currentTarget);
            }}
            className="rounded-full border border-amber-300/60 px-4 py-2 text-sm font-semibold text-amber-100 hover:border-amber-200 disabled:opacity-50"
          >
            Unpublish event
          </button>
        ) : null}
        {canDelete ? (
          <button
            type="button"
            disabled={busy}
            onClick={(click) => {
              open('delete', click.currentTarget);
            }}
            className="rounded-full border border-red-400/60 px-4 py-2 text-sm font-semibold text-red-200 hover:border-red-300 disabled:opacity-50"
          >
            Delete event
          </button>
        ) : null}
      </div>
      {message ? (
        <p role="status" className="mt-3 text-sm text-emerald-300">
          {message}
        </p>
      ) : null}
      {error && !confirming ? (
        <p role="alert" className="mt-3 text-sm text-red-300">
          {error}
        </p>
      ) : null}
      {confirming && copy
        ? createPortal(
            <div
              ref={dialogRef}
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="event-publication-title"
              aria-describedby="event-publication-warning"
              tabIndex={-1}
              className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-4"
            >
              <div className="w-full max-w-lg rounded-2xl border border-white/20 bg-neutral-950 p-6 text-stone-100 shadow-2xl">
                <h2 id="event-publication-title" className="text-xl font-bold">
                  {copy.title} {event.title}?
                </h2>
                <p id="event-publication-warning" className="mt-3 text-sm leading-6 text-stone-300">
                  {copy.body}
                </p>
                {error ? (
                  <p role="alert" className="mt-3 text-sm text-red-300">
                    {error}
                  </p>
                ) : null}
                <div className="mt-5 flex flex-wrap justify-end gap-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={closeDialog}
                    className="rounded-xl border border-white/20 px-4 py-2 text-sm font-semibold disabled:opacity-50"
                  >
                    Keep event
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void run(confirming)}
                    className="rounded-xl bg-red-700 px-4 py-2 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {busy ? copy.busy : copy.confirm}
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
