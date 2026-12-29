'use client';

import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useState } from 'react';

import { magicQrResponseSchema } from '@c1rcle/contracts';

import { Icon } from '@/components/ui/Icon';
import ui from '@/components/ui/ui.module.css';
import { EventPosterArt } from '@/features/event-detail/components/EventPosterArt';
import { bffClient } from '@/lib/bff/bff-client';

import { useWide, WIDE_TICKET } from '../use-wide';

import { pictureOf } from './PassArt';
import styles from './Tickets.module.css';

import type { OrderWhen } from '../order-view';
import type { UserTicketItem } from '../types/tickets.types';
import type { MagicQrResponse } from '@c1rcle/contracts';
import type { ReactNode } from 'react';

/** The live entry code. It changes on the server's timer, so it is read again and never kept. */
function EntryCode({ ticket }: { readonly ticket: UserTicketItem }) {
  const [code, setCode] = useState<MagicQrResponse | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = async () => {
      try {
        const next = await bffClient.get({
          path: `/api/tickets/${encodeURIComponent(ticket.id)}/qr`,
          schema: magicQrResponseSchema,
        });
        if (!cancelled) {
          setCode(next);
          setFailed(false);
          timer = setTimeout(() => void load(), Math.max(next.refreshIntervalSec, 1) * 1000);
        }
      } catch {
        if (!cancelled) {
          setCode(null);
          setFailed(true);
        }
      }
    };
    void load();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [ticket.id, attempt]);

  if (code)
    return (
      <QRCodeSVG
        value={code.qrPayload}
        size={236}
        level="M"
        marginSize={2}
        title={`Entry code for ${ticket.eventTitle}`}
        role="img"
        aria-label={`Entry code for ${ticket.eventTitle}`}
        className={styles['qr']}
      />
    );
  if (failed)
    return (
      <div className={styles['codeNote']}>
        <p role="alert">Your QR code didn’t load.</p>
        <button
          type="button"
          className={ui['pill']}
          onClick={() => {
            setFailed(false);
            setAttempt((value) => value + 1);
          }}
        >
          Try again
        </button>
      </div>
    );
  return (
    <div className={styles['codeNote']}>
      <span aria-hidden="true" className={styles['spinner']} />
      <p role="status">Getting your QR code…</p>
    </div>
  );
}

/** One pass, with its QR code only while `canShow` is true and the guest has asked for it. */
export function EntryPass({
  ticket,
  holder,
  type,
  when,
  dead,
  dull,
  canShow,
  codeOn,
  onToggleCode,
  why,
  position,
  onPrevious,
  onNext,
}: {
  readonly ticket: UserTicketItem;
  readonly holder: string;
  readonly type: string;
  readonly when: OrderWhen;
  readonly dead: boolean;
  readonly dull: boolean;
  readonly canShow: boolean;
  readonly codeOn: boolean;
  readonly onToggleCode: () => void;
  readonly why: ReactNode;
  readonly position: { readonly index: number; readonly count: number };
  readonly onPrevious: () => void;
  readonly onNext: () => void;
}) {
  const wide = useWide(WIDE_TICKET);
  const showing = canShow && codeOn;
  const many = position.count > 1;
  const nth = many
    ? `Pass ${String(position.index + 1)} of ${String(position.count)}`
    : canShow
      ? 'Show this at the door'
      : 'Your pass';
  const code = showing ? <EntryCode key={ticket.id} ticket={ticket} /> : null;
  const toggle = (
    <button type="button" className={ui['pill']} onClick={onToggleCode}>
      <Icon name="qr" />
      {!showing ? 'Show QR code' : wide ? 'Hide QR code' : 'Show poster'}
    </button>
  );
  // The wide ticket has room for the button or the reason on the ticket itself.
  const below = wide ? (
    showing ? (
      toggle
    ) : null
  ) : canShow ? (
    toggle
  ) : (
    <div className={styles['tallWhy']}>{why}</div>
  );
  const person = (
    <div className={styles['grow']}>
      <div className={styles['holder']}>{holder}</div>
      <div className={styles['type']}>{type}</div>
    </div>
  );
  const art = (
    <div aria-hidden="true" className={styles['passArt']} data-dull={dull}>
      <EventPosterArt subject={pictureOf(ticket)} />
    </div>
  );

  return (
    <>
      <div className={styles['shadow']}>
        {wide ? (
          <div className={styles['widePass']}>
            {art}
            <div className={styles['wideSide']} data-dead={dead}>
              <div className={styles['wideCode']}>
                {code ?? (canShow ? toggle : <div className={styles['wideWhy']}>{why}</div>)}
              </div>
              {person}
            </div>
          </div>
        ) : (
          <div className={styles['tallPass']}>
            {code ? <div className={styles['tallCode']}>{code}</div> : art}
            <div className={styles['tallFoot']} data-dead={dead}>
              {person}
              <div className={styles['footWhen']}>
                {when.short}
                {when.time ? <span className={styles['block']}>{when.time}</span> : null}
              </div>
            </div>
          </div>
        )}
      </div>
      <div className={styles['turner']}>
        {many ? (
          <button
            type="button"
            aria-label="Previous pass"
            aria-disabled={position.index === 0}
            className={styles['turn']}
            onClick={onPrevious}
          >
            <Icon name="back" />
          </button>
        ) : null}
        <span aria-live="polite" className={wide ? styles['nth'] : ui['hidden']}>
          {nth}
        </span>
        {below}
        {many ? (
          <button
            type="button"
            aria-label="Next pass"
            aria-disabled={position.index === position.count - 1}
            className={styles['turn']}
            onClick={onNext}
          >
            <Icon name="next" size={22} />
          </button>
        ) : null}
      </div>
    </>
  );
}
