'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

import { useSession } from '@c1rcle/auth';
import { ticketTransferPreviewSchema } from '@c1rcle/contracts';

import {
  formatEventDay,
  formatEventTime,
  formatShortDay,
} from '@/features/event-detail/event-detail-format';
import { bffClient } from '@/lib/bff/bff-client';
import { csrfHeaders } from '@/lib/bff/csrf';

import { formatEventTitle } from '../ticket-presentation';
import {
  acceptTicketTransferResponseSchema,
  declineTicketTransferResponseSchema,
} from '../transfer-api';

import { PassScreen } from './PassScreen';
import styles from './PassScreen.module.css';

import type { TicketTransferPreview } from '@c1rcle/contracts';

export function TicketTransferClaimClient({ transferId }: { transferId: string }) {
  const { isAuthenticated, isLoading, user } = useSession();
  const [preview, setPreview] = useState<TicketTransferPreview | null>(null);
  const [readState, setReadState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState<'accept' | 'decline' | null>(null);
  const [error, setError] = useState(false);
  const [resolved, setResolved] = useState<'accepted' | 'declined' | null>(null);
  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    void bffClient
      .get({
        path: `/api/ticket-transfers/${encodeURIComponent(transferId)}`,
        schema: ticketTransferPreviewSchema,
        retries: 0,
      })
      .then((data) => {
        if (!cancelled) {
          setPreview(data);
          setReadState('ready');
        }
      })
      .catch(() => {
        if (!cancelled) setReadState('failed');
      });
    return () => {
      cancelled = true;
    };
  }, [transferId, isAuthenticated, attempt]);

  async function accept() {
    if (busy || !preview?.canAccept) return;
    setBusy('accept');
    setError(false);
    try {
      const result = await bffClient.post({
        path: `/api/ticket-transfers/${encodeURIComponent(transferId)}/accept`,
        body: {},
        headers: csrfHeaders(),
        schema: acceptTicketTransferResponseSchema,
      });
      if (result.transfer.status === 'accepted') setResolved('accepted');
      else setError(true);
    } catch {
      setError(true);
    } finally {
      setBusy(null);
    }
  }
  async function decline() {
    if (busy || !preview?.canAccept) return;
    setBusy('decline');
    setError(false);
    try {
      const result = await bffClient.post({
        path: `/api/ticket-transfers/${encodeURIComponent(transferId)}/decline`,
        body: {},
        headers: csrfHeaders(),
        schema: declineTicketTransferResponseSchema,
      });
      if (result.transfer.status === 'declined') setResolved('declined');
      else setError(true);
    } catch {
      setError(true);
    } finally {
      setBusy(null);
    }
  }
  const accepted = resolved === 'accepted' || preview?.status === 'accepted';
  const declined = resolved === 'declined' || preview?.status === 'declined';
  const explore = (
    <Link href="/explore" className={styles['main']}>
      Find another event
    </Link>
  );

  if (isLoading || (isAuthenticated && readState === 'loading'))
    return (
      <PassScreen
        look="loading"
        lettering=""
        stub=""
        stubNote=""
        title="Opening your pass"
        text={<p>This takes a second.</p>}
      />
    );
  if (!isAuthenticated)
    return (
      <PassScreen
        lettering="Your pass"
        stub="For you"
        stubNote="One entry"
        title="Someone sent you a pass"
        text={<p>Log in with the email it was sent to, and it’s yours to claim.</p>}
      >
        <div className={styles['buttons']}>
          <Link
            href={`/login?next=${encodeURIComponent(`/ticket-transfer/${transferId}`)}`}
            className={styles['main']}
          >
            Log in to claim
          </Link>
        </div>
      </PassScreen>
    );
  if (readState === 'failed' || !preview)
    return (
      <PassScreen
        look="grey"
        announce="alert"
        lettering="No entry"
        stub="Not open"
        stubNote="One entry"
        title="We can’t open this pass"
        text={
          <p>
            It may be used or taken back, or it was sent to another email. This account does not
            match it.
          </p>
        }
      >
        <div className={styles['buttons']}>
          <button
            type="button"
            className={styles['main']}
            onClick={() => {
              setReadState('loading');
              setAttempt((value) => value + 1);
            }}
          >
            Try again
          </button>
          <Link href="/explore" className={styles['other']}>
            Find another event
          </Link>
        </div>
      </PassScreen>
    );

  const sender = preview.senderName;
  const eventTitle = formatEventTitle(preview.eventTitle);
  const ticket = { lettering: eventTitle, stubNote: preview.tierName };
  const claimedBy = user ? user.displayName.trim() : '';
  const facts = (
    <p className={styles['facts']}>
      {eventTitle}
      {preview.startsAt ? (
        <>
          <br />
          {formatEventDay(preview.startsAt)}, {formatEventTime(preview.startsAt)}
        </>
      ) : null}
    </p>
  );
  if (accepted)
    return (
      <PassScreen
        {...ticket}
        focusTitle={resolved === 'accepted'}
        stub={claimedBy === '' ? 'Yours' : claimedBy}
        title="It’s yours"
        text={
          <>
            <p>Your QR code is in Tickets. {sender}’s code for this pass has stopped working.</p>
            {facts}
          </>
        }
      >
        <div className={styles['buttons']}>
          <Link href="/tickets" replace className={styles['main']}>
            Go to my tickets
          </Link>
        </div>
      </PassScreen>
    );
  if (declined)
    return (
      <PassScreen
        {...ticket}
        look="grey"
        focusTitle={resolved === 'declined'}
        stub="Sent back"
        title={`Sent back to ${sender}`}
        text={<p>The pass stays with {sender}.</p>}
      >
        <div className={styles['buttons']}>{explore}</div>
      </PassScreen>
    );
  if (!preview.canAccept) {
    const [stub, title, text] = unavailable(preview);
    return (
      <PassScreen {...ticket} look="grey" stub={stub} title={title} text={<p>{text}</p>}>
        <div className={styles['buttons']}>{explore}</div>
      </PassScreen>
    );
  }
  return (
    <PassScreen
      {...ticket}
      stub="For you"
      title={`${sender} sent you a pass`}
      text={
        <>
          <p>Claim it and the QR code moves to your tickets.</p>
          {facts}
          <p>
            Claim it by {formatEventTime(preview.expiresAt)}, {formatShortDay(preview.expiresAt)}.
          </p>
        </>
      }
    >
      {error ? (
        <p role="alert" className={styles['problem']}>
          That didn’t work. The pass may be gone, or this account does not match it.
        </p>
      ) : null}
      <div className={styles['buttons']}>
        <button
          type="button"
          className={styles['main']}
          disabled={busy !== null}
          onClick={() => void accept()}
        >
          {busy === 'accept' ? 'Claiming…' : 'Claim pass'}
        </button>
        <button
          type="button"
          className={styles['other']}
          disabled={busy !== null}
          onClick={() => void decline()}
        >
          {busy === 'decline' ? 'Sending back…' : 'No thanks'}
        </button>
      </div>
    </PassScreen>
  );
}

/** Stub, title and text for a pass that can't be claimed. */
function unavailable(preview: TicketTransferPreview): readonly [string, string, string] {
  const sender = preview.senderName;
  switch (preview.status) {
    case 'expired':
      return ['Expired', 'This pass ran out of time', `Ask ${sender} to send it again.`];
    case 'cancelled':
      return [
        'Taken back',
        `${sender} took this pass back`,
        `Ask ${sender} to send it again if that was a mistake.`,
      ];
    case 'frozen':
      return [
        'On hold',
        'This pass is on hold',
        preview.unavailableReason ?? 'It can’t be claimed right now. Try again later.',
      ];
    case 'pending':
    case 'accepted':
    case 'declined':
    default:
      return [
        'Not open',
        'You can’t claim this pass',
        preview.unavailableReason ?? `Ask ${sender} to send it again.`,
      ];
  }
}
