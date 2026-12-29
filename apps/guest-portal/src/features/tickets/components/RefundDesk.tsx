'use client';

import Link from 'next/link';
import { useRef, useState, type SyntheticEvent } from 'react';

import { guestRefundReviewDtoSchema } from '@c1rcle/contracts';

import ui from '@/components/ui/ui.module.css';
import { formatMoney, refundRule } from '@/features/event-detail/event-detail-format';
import { bffClient } from '@/lib/bff/bff-client';
import { csrfHeaders } from '@/lib/bff/csrf';

import { isReviewOpen } from '../order-view';

import { Desk, Steps } from './Desk';
import styles from './Tickets.module.css';

import type { UserTicketItem } from '../types/tickets.types';
import type { ReadState } from '../use-managed-ticket';
import type { GuestRefundReviewDto, ManagedTicket } from '@c1rcle/contracts';

function whyNot(ticket: UserTicketItem): string {
  const pass = ticket.management;
  if (ticket.status === 'refunded' || ticket.status === 'refund_pending') return 'Already refunded';
  if (pass?.refundReview) return 'You already asked';
  if (pass?.ownership === 'transferred') return 'Someone else has this pass';
  if (pass?.pendingTransfer) return 'Sent. Take it back first.';
  return 'Can’t be refunded';
}

/** Asks the team to look at a refund for one pass. Nothing is cancelled or paid back here. */
export function RefundAsk({
  tickets,
  index,
  management,
  readState,
  postponed,
  onPick,
  onBack,
  onAsked,
  onSend,
}: {
  readonly tickets: readonly UserTicketItem[];
  readonly index: number;
  readonly management: ManagedTicket | null;
  readonly readState: ReadState;
  readonly postponed: boolean;
  readonly onPick: (index: number) => void;
  readonly onBack: () => void;
  readonly onAsked: (review: GuestRefundReviewDto) => void;
  /** Left out when no pass can be sent. */
  readonly onSend?: (() => void) | undefined;
}) {
  const [text, setText] = useState('');
  const [bad, setBad] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const policy = tickets[index]?.refundPolicy;
  const blocked = readState === 'ready' && management?.canRequestRefund !== true;

  async function submit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current || readState !== 'ready' || !management?.canRequestRefund) return;
    if (!text.trim()) {
      setBad('Tell us why first.');
      return;
    }
    pending.current = true;
    setBusy(true);
    setBad(null);
    try {
      const review = await bffClient.post({
        path: `/api/tickets/${encodeURIComponent(management.id)}/refund-review`,
        body: { reason: text.trim() },
        headers: csrfHeaders(),
        schema: guestRefundReviewDtoSchema,
      });
      onAsked(review);
    } catch {
      setBad('Your request could not be sent. Please try again.');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <Desk title="Ask for a refund" onBack={onBack} busy={busy}>
      <form noValidate onSubmit={(event) => void submit(event)}>
        <p className={styles['lead']}>
          {postponed
            ? 'This night is postponed. Tell us what you need, and our team replies in Help.'
            : `Our team checks it against this night’s refund rule, then replies in Help.${policy ? ` ${refundRule(policy)}` : ''}`}
        </p>
        <div role="radiogroup" aria-label="Which pass" className={styles['choices']}>
          {tickets.map((ticket, place) => {
            const on = place === index;
            const free = on ? !blocked : ticket.management?.canRequestRefund === true;
            const passName = tickets.length > 1 ? `Pass ${String(place + 1)}` : 'Your pass';
            return (
              <label
                key={ticket.id}
                htmlFor={`refund-pass-${ticket.id}`}
                className={styles['choice']}
                data-off={!free}
              >
                <input
                  id={`refund-pass-${ticket.id}`}
                  type="radio"
                  aria-label={passName}
                  aria-describedby={`refund-note-${ticket.id}`}
                  name="refund-pass"
                  checked={on}
                  disabled={busy || (!free && !on)}
                  onChange={() => {
                    setBad(null);
                    onPick(place);
                  }}
                />
                <span className={styles['grow']}>
                  <span className={styles['choiceName']}>{passName}</span>
                  <span id={`refund-note-${ticket.id}`} className={styles['choiceNote']}>
                    {free ? ticket.tierName : whyNot(ticket)}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
        <label htmlFor="refund-why" className={styles['label']}>
          Why do you need a refund?
        </label>
        <textarea
          id="refund-why"
          rows={4}
          maxLength={2000}
          value={text}
          placeholder="A sentence or two is enough"
          aria-invalid={bad !== null}
          aria-describedby="refund-bad"
          className={styles['area']}
          onChange={(event) => {
            setText(event.target.value);
            setBad(null);
          }}
        />
        <p id="refund-bad" role="alert" className={styles['bad']}>
          {bad ??
            (blocked
              ? (management?.refundUnavailableReason ?? 'This pass can’t be refunded.')
              : '')}
        </p>
        <button
          type="submit"
          className={`${ui['cta'] ?? ''} ${styles['middle'] ?? ''}`}
          disabled={busy || readState !== 'ready' || blocked}
        >
          {busy ? 'Sending…' : 'Send request'}
        </button>
        <p className={styles['after']}>
          {postponed
            ? 'You keep your pass until a refund is approved.'
            : 'Your pass keeps working until a refund is approved.'}
        </p>
        {onSend ? (
          <button type="button" className={styles['textButton']} onClick={onSend}>
            Send a pass to a friend instead
          </button>
        ) : null}
      </form>
    </Desk>
  );
}

/** Refunds are closed for this pass, with the server's own reason. */
export function RefundClosed({
  ticket,
  reason,
  onBack,
  onSend,
}: {
  readonly ticket: UserTicketItem;
  readonly reason: string;
  readonly onBack: () => void;
  readonly onSend?: (() => void) | undefined;
}) {
  const policy = ticket.refundPolicy;
  const [now] = useState(() => Date.now());
  const late = policy?.kind === 'until_cutoff' && Date.parse(policy.cutoffAt) <= now;
  return (
    <Desk title="Ask for a refund" onBack={onBack}>
      <div className={styles['box']}>
        <h3 className={styles['boxTitle']}>
          {late ? 'It’s too late to ask for this night' : 'You can’t ask for a refund'}
        </h3>
        <p className={styles['boxText']}>
          {late ? refundRule(policy).replace('You can ask', 'You could ask') : reason}
        </p>
      </div>
      {onSend ? (
        <button
          type="button"
          className={`${ui['cta'] ?? ''} ${styles['middle'] ?? ''} ${styles['gapTop'] ?? ''}`}
          onClick={onSend}
        >
          Send your pass to a friend
        </button>
      ) : null}
      <Link href="/help" className={styles['textButton']}>
        Get help
      </Link>
    </Desk>
  );
}

/** The request is with the team, or has its answer. */
export function RefundAsked({
  review,
  passName,
  onBack,
}: {
  readonly review: GuestRefundReviewDto;
  readonly passName: string;
  readonly onBack: () => void;
}) {
  const open = isReviewOpen(review);
  return (
    <Desk title="Your refund request" onBack={onBack}>
      <p role="status" className={styles['leadBig']}>
        {open
          ? 'We have your request. No money has been sent back yet.'
          : 'We’ve looked at your request. Open Help to read the answer.'}
      </p>
      <Steps
        done={open ? 1 : 3}
        steps={[
          { name: 'You asked for a refund', note: `For ${passName}` },
          {
            name: 'Our team is checking it',
            note: open ? 'You keep your pass for now' : 'Done',
          },
          {
            name: 'We reply in Help',
            note: open ? 'You’ll see the answer there' : 'Your answer is there now',
          },
        ]}
      />
      <Link
        href="/help"
        className={`${ui['cta'] ?? ''} ${styles['middle'] ?? ''} ${styles['gapTop'] ?? ''}`}
      >
        Open Help
      </Link>
    </Desk>
  );
}

/** A refund the server says is moving or finished. No dates: the server gives none. */
export function RefundTrack({
  ticket,
  done,
  hostCancelled,
  passName,
  onBack,
}: {
  readonly ticket: UserTicketItem;
  readonly done: boolean;
  readonly hostCancelled: boolean;
  readonly passName: string;
  readonly onBack: () => void;
}) {
  return (
    <Desk title="Your refund" onBack={onBack}>
      {ticket.refundedPaise ? (
        <p className={styles['amount']}>{formatMoney(ticket.refundedPaise)}</p>
      ) : null}
      <p role="status" className={styles['leadBig']}>
        {ticket.refundedPaise
          ? 'sent back on this order so far.'
          : done
            ? 'This pass was refunded.'
            : 'Your refund is being handled.'}
      </p>
      <Steps
        done={done ? 3 : 1}
        steps={[
          {
            name: hostCancelled ? 'The host cancelled the night' : 'Your refund was started',
            note: `For ${passName}`,
          },
          {
            name: 'The refund is being handled',
            note: done ? 'Done' : 'Your pass no longer works',
          },
          {
            name: 'Refunded',
            note: done
              ? 'Your bank can take a few days to show it'
              : 'It goes back the way you paid',
          },
        ]}
      />
      {ticket.bookingReference ? (
        <div className={styles['refBox']}>
          <div className={styles['choiceNote']}>Booking number, if you need to ask us</div>
          <div className={styles['refNumber']}>{ticket.bookingReference}</div>
        </div>
      ) : null}
      <Link href="/help" className={styles['textButton']}>
        Get help
      </Link>
    </Desk>
  );
}
