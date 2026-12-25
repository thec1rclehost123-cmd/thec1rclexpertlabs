'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { useOverlayFocus } from '@/components/venue/useOverlayFocus';
import { describeApiError } from '@/lib/api/describe-error';
import { cancelPartnerEvent } from '@/lib/events/venue-event-repository';

import { isCancellable } from './event-cancellable';

import type { EventOperationsDto } from '@c1rcle/contracts';
import type { SyntheticEvent } from 'react';

/** "Cancel event" with its reason dialog, for whoever owns the event: a Host or a Venue. */
export function CancelEventControl({
  event,
  organizationId,
}: {
  readonly event: Pick<EventOperationsDto, 'id' | 'title' | 'status'>;
  readonly organizationId: string;
}) {
  const router = useRouter();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [cancelMessage, setCancelMessage] = useState<string | null>(null);
  const cancelIntentKey = useRef<string | null>(null);
  const cancelTriggerRef = useRef<HTMLButtonElement>(null);
  const cancelDialogRef = useRef<HTMLDivElement>(null);
  const cancellingRef = useRef(false);
  const closeCancelDialog = useCallback(() => {
    if (cancellingRef.current) return;
    cancelIntentKey.current = null;
    setCancelOpen(false);
  }, []);
  useOverlayFocus({
    containerRef: cancelDialogRef,
    open: cancelOpen,
    onClose: closeCancelDialog,
    restoreFocusRef: cancelTriggerRef,
    lockScroll: true,
  });
  const submitCancellation = async (form: SyntheticEvent<HTMLFormElement>) => {
    form.preventDefault();
    const reason = cancelReason.trim();
    if (!reason) return;
    cancellingRef.current = true;
    setCancelling(true);
    setCancelError(null);
    try {
      cancelIntentKey.current ??= crypto.randomUUID();
      await cancelPartnerEvent(organizationId, event.id, reason, cancelIntentKey.current);
      cancellingRef.current = false;
      setCancelOpen(false);
      setCancelReason('');
      cancelIntentKey.current = null;
      setCancelMessage('Event cancellation submitted. Refreshing its current status.');
      router.refresh();
    } catch (cause: unknown) {
      setCancelError(describeApiError(cause, 'The event could not be cancelled.'));
    } finally {
      cancellingRef.current = false;
      setCancelling(false);
    }
  };

  if (!isCancellable(event.status)) return null;
  return (
    <>
      <div className="mt-5">
        <button
          ref={cancelTriggerRef}
          type="button"
          onClick={() => {
            setCancelError(null);
            cancelIntentKey.current = crypto.randomUUID();
            setCancelOpen(true);
          }}
          className="rounded-full border border-red-400/60 px-4 py-2 text-sm font-semibold text-red-200 hover:border-red-300"
        >
          Cancel event
        </button>
        {cancelMessage ? (
          <p role="status" className="mt-3 text-sm text-emerald-300">
            {cancelMessage}
          </p>
        ) : null}
        {cancelError && !cancelOpen ? (
          <p role="alert" className="mt-3 text-sm text-red-300">
            {cancelError}
          </p>
        ) : null}
      </div>
      {/* At page level: a blurred panel would otherwise trap this full-screen dialog. */}
      {cancelOpen
        ? createPortal(
            <div
              ref={cancelDialogRef}
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="event-cancel-title"
              aria-describedby="event-cancel-warning"
              tabIndex={-1}
              className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-4"
            >
              <form
                onSubmit={(form) => void submitCancellation(form)}
                className="w-full max-w-lg rounded-2xl border border-red-300/30 bg-neutral-950 p-6 text-stone-100 shadow-2xl"
              >
                <h2 id="event-cancel-title" className="text-xl font-bold">
                  Cancel {event.title}?
                </h2>
                <p id="event-cancel-warning" className="mt-3 text-sm leading-6 text-stone-300">
                  This removes the event from public listings and starts the cancellation workflow
                  for existing orders and tickets. Any refund review follows the existing policy.
                </p>
                <label htmlFor="event-cancel-reason" className="mt-5 block text-sm font-medium">
                  Cancellation reason
                </label>
                <textarea
                  id="event-cancel-reason"
                  value={cancelReason}
                  required
                  maxLength={1000}
                  rows={4}
                  onChange={(change) => {
                    setCancelReason(change.target.value);
                  }}
                  className="mt-2 w-full rounded-xl border border-white/20 bg-black px-4 py-3 text-white"
                />
                {cancelError ? (
                  <p role="alert" className="mt-3 text-sm text-red-300">
                    {cancelError}
                  </p>
                ) : null}
                <div className="mt-5 flex flex-wrap justify-end gap-3">
                  <button
                    type="button"
                    disabled={cancelling}
                    onClick={closeCancelDialog}
                    className="rounded-xl border border-white/20 px-4 py-2 text-sm font-semibold disabled:opacity-50"
                  >
                    Keep event
                  </button>
                  <button
                    type="submit"
                    disabled={cancelling || !cancelReason.trim()}
                    className="rounded-xl bg-red-700 px-4 py-2 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {cancelling ? 'Cancelling…' : 'Confirm cancellation'}
                  </button>
                </div>
              </form>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
