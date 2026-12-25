import { useState } from 'react';

import {
  AlertIcon,
  CalendarIcon,
  CloseIcon,
  LocationIcon,
  MobileAppIcon,
  TimeIcon,
  TicketIcon,
} from '@c1rcle/icons';

import { Button } from '@/components/partner-v3/Button';
import { EventPoster } from '@/components/partner-v3/events/EventPoster';

import { slotRequestArtwork } from './slot-request-artwork';
import styles from './slot-requests.module.css';
import { SlotRequestStatusBadge } from './SlotRequestStatusBadge';
import { VenueBookingCancellation } from './VenueBookingCancellation';

import type { SlotRequest, SlotRequestActionKind } from '@/data/partner-data-source';

type ReviewPanel = 'details' | 'preview';
type PreviewMode = 'guest' | 'mobile';

export interface SlotRequestReviewProps {
  readonly request: SlotRequest;
  readonly panel: ReviewPanel;
  readonly previewMode: PreviewMode;
  readonly busy?: boolean;
  readonly busyAction?: SlotRequestActionKind | null;
  readonly actionError?: string | null;
  readonly onPanelChange: (panel: ReviewPanel) => void;
  readonly onPreviewModeChange: (mode: PreviewMode) => void;
  readonly onClose: () => void;
  readonly onBookingCancelled?: () => void;
  readonly onAction?: (id: string, kind: SlotRequestActionKind, reason?: string) => void;
}

export function SlotRequestReview({
  request,
  panel,
  previewMode,
  busy,
  busyAction,
  actionError,
  onPanelChange,
  onPreviewModeChange,
  onClose,
  onAction,
  onBookingCancelled,
}: SlotRequestReviewProps) {
  const [rejectionOpen, setRejectionOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const isIncoming = request.direction === 'incoming';
  const canDecide = isIncoming && request.status === 'pending';
  const canRetryPublish =
    isIncoming &&
    request.status === 'approved' &&
    request.hasEventDraft === true &&
    request.linkedEventStatus !== 'published';
  const canCancel = !isIncoming && request.status === 'approved';
  return (
    <div className={styles['reviewRoot']} role="presentation">
      <button
        type="button"
        className={styles['reviewScrim']}
        aria-label="Close slot request review"
        onClick={onClose}
      />
      <section
        className={styles['reviewDialog']}
        role="dialog"
        aria-modal="true"
        aria-labelledby="slot-request-title"
      >
        <header className={styles['reviewHeader']}>
          <div className={styles['reviewArtwork']}>
            <EventPoster artwork={slotRequestArtwork(request)} sizes="88px" />
          </div>
          <div className={styles['reviewIdentity']}>
            <SlotRequestStatusBadge status={request.status} />
            <h2 id="slot-request-title">{request.event.name}</h2>
            <p>
              {isIncoming
                ? `Requested by ${request.partnerName}`
                : `Sent to ${request.partnerName}`}
            </p>
          </div>
          <button
            type="button"
            className={styles['reviewClose']}
            aria-label="Close review"
            onClick={onClose}
          >
            <CloseIcon size={19} aria-hidden="true" />
          </button>
        </header>
        <nav className={styles['reviewTabs']} aria-label="Slot request review views">
          <button
            type="button"
            aria-pressed={panel === 'details'}
            onClick={() => {
              onPanelChange('details');
            }}
          >
            Details
          </button>
          <button
            type="button"
            aria-pressed={panel === 'preview'}
            onClick={() => {
              onPanelChange('preview');
            }}
          >
            Live preview
          </button>
        </nav>
        <div className={styles['reviewContent']}>
          {panel === 'details' ? (
            <Details request={request} />
          ) : (
            <LivePreview
              request={request}
              previewMode={previewMode}
              onPreviewModeChange={onPreviewModeChange}
            />
          )}
        </div>
        {!isIncoming && request.status === 'rejected' && request.rejectionReason ? (
          <div className={styles['actionError']}>
            <AlertIcon size={16} aria-hidden="true" />
            <p>Venue response: {request.rejectionReason}</p>
          </div>
        ) : null}
        {isIncoming && request.status === 'approved' ? (
          <VenueBookingCancellation
            requestId={request.id}
            {...(onBookingCancelled ? { onCancelled: onBookingCancelled } : {})}
          />
        ) : null}
        <footer className={styles['reviewFooter']}>
          <Button type="button" variant="secondary" onClick={onClose}>
            Close
          </Button>
          {canDecide || canRetryPublish ? (
            <>
              {canDecide ? (
                <Button
                  type="button"
                  variant="secondary"
                  disabled={busy}
                  onClick={() => {
                    setRejectionOpen(true);
                  }}
                >
                  Decline
                </Button>
              ) : null}
              <Button
                type="button"
                variant="primary"
                disabled={busy}
                onClick={() => {
                  onAction?.(request.id, 'accept');
                }}
              >
                {busy && busyAction === 'accept'
                  ? canRetryPublish
                    ? 'Publishing…'
                    : 'Accepting…'
                  : canRetryPublish
                    ? 'Retry publish'
                    : 'Accept'}
              </Button>
            </>
          ) : null}
          {canCancel ? (
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => {
                onAction?.(request.id, 'cancel');
              }}
            >
              Cancel request
            </Button>
          ) : null}
        </footer>
        {rejectionOpen && canDecide ? (
          <form
            className={styles['rejectionForm']}
            onSubmit={(event) => {
              event.preventDefault();
              const reason = rejectionReason.trim();
              if (reason.length > 0 && reason.length <= 1000) {
                onAction?.(request.id, 'reject', reason);
              }
            }}
          >
            <label htmlFor="slot-request-rejection-reason">Reason for declining</label>
            <textarea
              id="slot-request-rejection-reason"
              value={rejectionReason}
              maxLength={1000}
              required
              disabled={busy}
              onChange={(event) => {
                setRejectionReason(event.target.value);
              }}
            />
            <Button
              type="submit"
              variant="primary"
              disabled={busy ? true : rejectionReason.trim().length === 0}
            >
              {busy && busyAction === 'reject' ? 'Declining…' : 'Confirm decline'}
            </Button>
          </form>
        ) : null}
        {actionError ? (
          <div className={styles['actionError']} role="alert">
            <AlertIcon size={16} aria-hidden="true" />
            <p>{actionError}</p>
          </div>
        ) : null}
      </section>
    </div>
  );
}

function Details({ request }: { readonly request: SlotRequest }) {
  const event = request.event;
  return (
    <div className={styles['detailStack']}>
      <section className={styles['noteBox']}>
        <span>Note from requester</span>
        <p>{event.note}</p>
      </section>
      <section className={styles['detailSection']}>
        <h3>Event details</h3>
        <div className={styles['detailFacts']}>
          <span>
            <CalendarIcon size={15} aria-hidden="true" />
            {event.date}
          </span>
          <span>
            <TimeIcon size={15} aria-hidden="true" />
            {event.time}
          </span>
          <span>
            <LocationIcon size={15} aria-hidden="true" />
            {event.venue}
          </span>
          <span>
            <TicketIcon size={15} aria-hidden="true" />
            {event.ticketTier}
          </span>
        </div>
        <p>{event.description}</p>
      </section>
      <section className={styles['detailSection']}>
        <h3>Artists &amp; promoters</h3>
        <div className={styles['tagList']}>
          {(event.artists ?? []).map((artist) => (
            <span key={artist}>{artist}</span>
          ))}
          {(event.promoters ?? []).map((promoter) => (
            <span key={promoter}>{promoter}</span>
          ))}
        </div>
      </section>
      <section className={styles['detailSection']}>
        <h3>Ticket tiers</h3>
        <div className={styles['tierList']}>
          {(event.tiers ?? []).map((tier) => (
            <div key={tier.name}>
              <span>
                <strong>{tier.name}</strong>
                <small>{tier.quantity} tickets</small>
              </span>
              <strong>{tier.price}</strong>
            </div>
          ))}
        </div>
      </section>
      <section className={styles['detailSection']}>
        <h3>Dynamic pricing</h3>
        <div className={styles['tagList']}>
          {(event.pricing ?? []).map((price) => (
            <span key={price}>{price}</span>
          ))}
        </div>
        <div className={styles['detailSupplement']}>
          <span>
            Tables <strong>{event.tables}</strong>
          </span>
          <span>
            Codes <strong>{event.codes}</strong>
          </span>
        </div>
      </section>
    </div>
  );
}

function LivePreview({
  request,
  previewMode,
  onPreviewModeChange,
}: {
  readonly request: SlotRequest;
  readonly previewMode: PreviewMode;
  readonly onPreviewModeChange: (mode: PreviewMode) => void;
}) {
  return (
    <div className={styles['previewStack']}>
      <p className={styles['previewIntro']}>
        See exactly what this event will look like once accepted.
      </p>
      <div className={styles['previewPicker']}>
        <button
          type="button"
          aria-pressed={previewMode === 'guest'}
          onClick={() => {
            onPreviewModeChange('guest');
          }}
        >
          <span className={styles['previewIcon']}>◎</span>Guest portal
        </button>
        <button
          type="button"
          aria-pressed={previewMode === 'mobile'}
          onClick={() => {
            onPreviewModeChange('mobile');
          }}
        >
          <MobileAppIcon size={17} aria-hidden="true" />
          Mobile app
        </button>
      </div>
      <div
        className={[
          styles['previewFrame'],
          previewMode === 'mobile' ? styles['previewFrameMobile'] : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <div className={styles['previewBar']}>
          <span>‹</span>
          <strong>{previewMode === 'guest' ? 'Guest portal' : 'Mobile app'}</strong>
          <span>⋯</span>
        </div>
        <EventPoster
          className={styles['previewPoster']}
          artwork={slotRequestArtwork(request)}
          sizes="400px"
        />
        <div className={styles['previewCopy']}>
          <span>
            {request.event.date} · {request.event.time}
          </span>
          <h3>{request.event.name}</h3>
          <p>{request.event.venue}</p>
          <div className={styles['previewTicket']}>
            {request.event.ticketTier}
            <strong>View tickets</strong>
          </div>
        </div>
      </div>
    </div>
  );
}
