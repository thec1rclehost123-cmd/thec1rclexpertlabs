import Link from 'next/link';

import { AlertIcon, CalendarIcon, LocationIcon, TimeIcon, TicketIcon } from '@c1rcle/icons';

import { Button } from '@/components/partner-v3/Button';
import { EventPoster } from '@/components/partner-v3/events/EventPoster';

import { slotRequestArtwork } from './slot-request-artwork';
import styles from './slot-requests.module.css';
import { SlotRequestStatusBadge } from './SlotRequestStatusBadge';

import type { SlotRequest, SlotRequestActionKind } from '@/data/partner-data-source';

export interface SlotRequestCardProps {
  readonly request: SlotRequest;
  readonly busy?: boolean;
  readonly busyAction?: SlotRequestActionKind | null;
  readonly actionError?: string | null;
  readonly onOpen: () => void;
  readonly onAction?: (id: string, kind: SlotRequestActionKind) => void;
}

export function SlotRequestCard({
  request,
  busy,
  busyAction,
  actionError,
  onOpen,
  onAction,
}: SlotRequestCardProps) {
  const isIncoming = request.direction === 'incoming';
  const canDecide = isIncoming && request.status === 'pending';
  const canRetryPublish =
    isIncoming &&
    request.status === 'approved' &&
    request.hasEventDraft === true &&
    request.linkedEventStatus !== 'published';
  const isLinkedEventLive =
    request.linkedEventStatus === 'published' ||
    request.linkedEventStatus === 'sales_paused' ||
    request.linkedEventStatus === 'started';
  const canCancel = !isIncoming && request.status === 'approved' && !isLinkedEventLive;
  return (
    <article className={styles['requestCard']}>
      <button type="button" className={styles['requestCardMain']} onClick={onOpen}>
        <div className={styles['requestArtwork']}>
          <EventPoster
            artwork={slotRequestArtwork(request)}
            sizes="(max-width: 700px) 100vw, 420px"
          />
          <span className={styles['artworkShade']} />
          <span className={styles['cardStatus']}>
            <SlotRequestStatusBadge status={request.status} />
          </span>
        </div>
        <div className={styles['requestCardBody']}>
          <div className={styles['requestCardIdentity']}>
            <span className={styles['partnerAvatar']} aria-hidden="true">
              {request.partnerInitials}
            </span>
            <div>
              <strong>{request.event.name}</strong>
              <span>
                {isIncoming
                  ? `Requested by ${request.partnerName}`
                  : `Sent to ${request.partnerName}`}
              </span>
            </div>
          </div>
          <div className={styles['requestMeta']}>
            <span>
              <CalendarIcon size={14} aria-hidden="true" />
              {request.event.date}
            </span>
            <span>
              <TimeIcon size={14} aria-hidden="true" />
              {request.event.time}
            </span>
          </div>
          <div className={styles['requestMeta']}>
            <span>
              <LocationIcon size={14} aria-hidden="true" />
              {request.event.venue}
            </span>
            <span>
              <TicketIcon size={14} aria-hidden="true" />
              {request.event.ticketTier}
            </span>
          </div>
          <p className={styles['requestNote']}>{request.event.note}</p>
        </div>
      </button>
      {!isIncoming && request.status === 'rejected' && request.rejectionReason ? (
        <div className={styles['actionError']}>
          <AlertIcon size={16} aria-hidden="true" />
          <p>Venue response: {request.rejectionReason}</p>
        </div>
      ) : null}
      {!isIncoming && request.status === 'rejected' && request.eventDraft ? (
        <div className={styles['requestCardActions']}>
          <Link
            className={styles['emptyLink']}
            href={`/partner/host/events/create?resubmit=${encodeURIComponent(request.id)}`}
          >
            Edit and resubmit
          </Link>
        </div>
      ) : null}
      {canDecide || canRetryPublish || canCancel ? (
        <div className={styles['requestCardActions']}>
          {canDecide ? (
            <>
              <Button type="button" variant="secondary" disabled={busy} onClick={onOpen}>
                Decline
              </Button>
              <Button
                type="button"
                variant="primary"
                disabled={busy}
                aria-busy={busy && busyAction === 'accept'}
                onClick={() => onAction?.(request.id, 'accept')}
              >
                {busy && busyAction === 'accept' ? 'Accepting…' : 'Accept'}
              </Button>
            </>
          ) : null}
          {canRetryPublish ? (
            <Button
              type="button"
              variant="primary"
              disabled={busy}
              onClick={() => onAction?.(request.id, 'accept')}
            >
              Retry publish
            </Button>
          ) : null}
          {canCancel ? (
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => onAction?.(request.id, 'cancel')}
            >
              Cancel request
            </Button>
          ) : null}
        </div>
      ) : null}
      {actionError && (canDecide || canRetryPublish || canCancel) ? (
        <div className={styles['actionError']} role="alert">
          <AlertIcon size={16} aria-hidden="true" />
          <p>{actionError}</p>
        </div>
      ) : null}
      {!isIncoming && request.status === 'approved' && request.eventId ? (
        <div className={styles['requestCardActions']}>
          <Link
            className={styles['emptyLink']}
            href={`/partner/host/events/${encodeURIComponent(request.eventId)}`}
          >
            View event
          </Link>
        </div>
      ) : !isIncoming &&
        request.status === 'approved' &&
        request.slotId &&
        request.venueId &&
        request.slotStartTime &&
        request.slotEndTime ? (
        <div className={styles['requestCardActions']}>
          <Link
            className={styles['emptyLink']}
            href={`/partner/host/events/create?request=${encodeURIComponent(request.id)}`}
          >
            Create event from accepted slot
          </Link>
        </div>
      ) : null}
    </article>
  );
}
