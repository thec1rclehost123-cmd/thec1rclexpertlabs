'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { z } from 'zod';

import ui from '@/components/ui/ui.module.css';
import { TicketBars } from '@/features/booking/components/TicketBars';
import { bffClient } from '@/lib/bff/bff-client';
import { csrfHeaders } from '@/lib/bff/csrf';

import { deadlineText, whenOf } from '../order-view';
import { isOfferOpen, waitlistEntrySchema, type WaitlistPlace } from '../use-waitlist';
import { FALLBACK_POSTER } from '../wallet-mapping';

import { PassStub } from './PassArt';
import styles from './Tickets.module.css';

/**
 * Turn on when `/checkout/[id]?waitlist=1` can take payment for a kept ticket. Until then the
 * checkout refuses it, so accepting here would use up the offer and leave the guest with nothing.
 */
const CHECKOUT_TAKES_WAITLIST = false;

export function WaitlistPane({
  place,
  canCheckout = CHECKOUT_TAKES_WAITLIST,
  onReload,
  onLeft,
}: {
  readonly place: WaitlistPlace;
  readonly canCheckout?: boolean;
  readonly onReload: () => void;
  readonly onLeft: () => void;
}) {
  const router = useRouter();
  const { entry, event, tierName } = place;
  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const open = isOfferOpen(entry, now);
  const ends = open && entry.offerExpiresAt ? Date.parse(entry.offerExpiresAt) : null;

  // Swaps to "this ticket has gone" the moment the offer runs out.
  useEffect(() => {
    if (ends === null) return;
    const timer = setTimeout(
      () => {
        setNow(Date.now());
      },
      Math.min(Math.max(ends - Date.now(), 0) + 50, 2_000_000_000),
    );
    return () => {
      clearTimeout(timer);
    };
  }, [ends, now]);

  const title = event?.title ?? 'This night';
  const when = whenOf(event?.startAt, event?.status === 'postponed');
  const eventHref = `/event/${encodeURIComponent(event?.slug ?? entry.eventId)}`;
  const tier = tierName ?? 'Ticket';

  async function accept() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      if (entry.status === 'offered') {
        await bffClient.post({
          path: `/api/waitlist/${encodeURIComponent(entry.id)}/accept`,
          body: {},
          headers: csrfHeaders(),
          schema: z.object({
            entry: waitlistEntrySchema,
            holdId: z.string(),
            expiresAt: z.iso.datetime(),
          }),
        });
      }
      sessionStorage.setItem('c1rcle.waitlist.accepted-entry-id', entry.id);
      router.push(
        `/checkout/${encodeURIComponent(entry.eventId)}?tier=${encodeURIComponent(entry.tierId)}&waitlist=1`,
      );
    } catch {
      setError('We couldn’t keep this ticket for you. It may have gone.');
      onReload();
    } finally {
      setBusy(false);
    }
  }

  async function leave() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await bffClient.delete({
        path: `/api/waitlist/${encodeURIComponent(entry.id)}`,
        headers: csrfHeaders(),
        schema: waitlistEntrySchema,
      });
      onLeft();
    } catch {
      setError('You’re still on the waitlist. Something went wrong, so try again.');
    } finally {
      setBusy(false);
    }
  }

  const gone = !open && entry.status !== 'waiting';
  return (
    <div className={styles['centre']}>
      {gone || open ? (
        <div className={styles['tilt']}>
          <PassStub
            picture={{
              title,
              image: event?.imageUrl ?? FALLBACK_POSTER,
              titleFont: event?.media?.titleFont ?? undefined,
            }}
            name={`1 ${tier}`}
            note={[when.short, when.time].filter(Boolean).join(', ')}
            dull={gone}
            bars
          />
        </div>
      ) : (
        <div className={styles['queue']}>
          <span className={styles['queueName']}>{tier}</span>
          <span className={styles['queueWord']}>In line</span>
          <TicketBars width={184} />
        </div>
      )}
      <h3 className={styles['big']}>
        {gone
          ? 'This ticket has gone'
          : open
            ? 'A ticket is free for you'
            : 'You’re on the waitlist'}
      </h3>
      <p className={styles['words']}>
        {gone
          ? 'The offer ended, so it went to the next person in line. You haven’t paid anything.'
          : open
            ? `${entry.offerExpiresAt ? `It’s kept for you until ${deadlineText(entry.offerExpiresAt, now)}. After that it goes to the next person in line.` : 'It’s kept for you for now.'}${canCheckout ? '' : ' You can’t pay for it on the website yet, so message our team in Help.'}`
            : 'If a ticket frees up, it will show here. Nothing to pay until then.'}
      </p>
      {error ? (
        <p role="alert" className={styles['said']}>
          {error}
        </p>
      ) : null}
      {leaving && !gone ? (
        <>
          <p className={styles['said']}>Leave the waitlist? You’ll lose your place in line.</p>
          <div className={styles['pair']}>
            <button
              type="button"
              className={ui['pill']}
              disabled={busy}
              onClick={() => void leave()}
            >
              {busy ? 'Leaving…' : 'Yes, leave'}
            </button>
            <button
              type="button"
              className={styles['dark']}
              disabled={busy}
              onClick={() => {
                setLeaving(false);
              }}
            >
              Stay in line
            </button>
          </div>
        </>
      ) : (
        <div className={styles['pair']}>
          {open ? (
            canCheckout ? (
              <button
                type="button"
                className={ui['pill']}
                disabled={busy}
                onClick={() => void accept()}
              >
                {busy ? 'Opening…' : 'Get the ticket'}
              </button>
            ) : (
              <Link href="/help" className={ui['pill']}>
                Open Help
              </Link>
            )
          ) : (
            <Link href={eventHref} className={styles['white']}>
              See the event
            </Link>
          )}
          {gone || entry.status === 'accepted' ? null : (
            <button
              type="button"
              className={styles['dark']}
              disabled={busy}
              onClick={() => {
                setLeaving(true);
              }}
            >
              Leave the waitlist
            </button>
          )}
        </div>
      )}
    </div>
  );
}
