'use client';

import { useState, type ReactNode } from 'react';

import styles from './Tickets.module.css';

import type { EventChanges, EventNotice } from '../use-event-changes';

export function NewsBox({
  title,
  text,
  children,
}: {
  readonly title: string;
  readonly text: string;
  readonly children?: ReactNode;
}) {
  return (
    <section className={styles['news']} aria-label={title}>
      <h3 className={styles['newsTitle']}>{title}</h3>
      <p className={styles['newsText']}>{text}</p>
      {children}
    </section>
  );
}

/**
 * A change to the night, in the server's words. Buttons only show when the server allows that
 * answer, and asking for a refund only starts a review.
 */
export function NoticeCard({
  notice,
  accepting,
  title,
  text,
  passName,
  acceptWords = 'That works',
  changes,
}: {
  readonly notice: EventNotice;
  /** Every pass of the order this change can be agreed for, this one included. */
  readonly accepting: readonly EventNotice[];
  readonly title: string;
  readonly text: string;
  readonly passName: string;
  readonly acceptWords?: string;
  readonly changes: EventChanges;
}) {
  const [asking, setAsking] = useState(false);
  const { busy, error } = changes;
  const change = notice.eventChange;
  const answered = notice.eventChangeResponse?.response;
  const canAccept = !answered && change?.canAccept === true;
  const canAsk = !answered && change?.canRequestRefund === true;

  return (
    <NewsBox title={title} text={text}>
      {answered === 'refund_requested' ? (
        <p role="status" className={styles['newsSaid']}>
          You asked for a refund for {passName}. Our team is checking it. No money has been sent
          back yet.
        </p>
      ) : answered === 'accepted' ? (
        <p role="status" className={styles['newsSaid']}>
          Thanks. You’re still going.
        </p>
      ) : asking ? (
        <>
          <p className={styles['newsSaid']}>
            Ask for a refund for {passName}? Our team checks it first. This doesn’t send money back
            yet.
          </p>
          <div className={styles['newsActions']}>
            <button
              type="button"
              className={styles['white']}
              disabled={busy}
              onClick={() => void changes.answer([notice], 'refund_requested')}
            >
              {busy ? 'Sending…' : 'Send request'}
            </button>
            <button
              type="button"
              className={styles['glass']}
              disabled={busy}
              onClick={() => {
                setAsking(false);
              }}
            >
              Not now
            </button>
          </div>
        </>
      ) : (
        <div className={styles['newsActions']}>
          {canAccept ? (
            <button
              type="button"
              className={styles['white']}
              disabled={busy}
              onClick={() => void changes.answer(accepting, 'accepted')}
            >
              {accepting.length > 1 ? `${acceptWords} for all my passes` : acceptWords}
            </button>
          ) : null}
          {canAsk ? (
            <button
              type="button"
              className={styles['glass']}
              disabled={busy}
              onClick={() => {
                setAsking(true);
              }}
            >
              Ask for a refund
            </button>
          ) : null}
          {!canAccept && !canAsk && notice.readAt === null ? (
            <button
              type="button"
              className={styles['white']}
              disabled={busy}
              onClick={() => void changes.markSeen(notice)}
            >
              {busy ? 'Saving…' : 'Got it'}
            </button>
          ) : null}
        </div>
      )}
      {error ? (
        <p role="alert" className={styles['newsSaid']}>
          {error}
        </p>
      ) : null}
    </NewsBox>
  );
}
