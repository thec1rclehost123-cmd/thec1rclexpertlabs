'use client';

import Link from 'next/link';
import { useState, type ReactNode } from 'react';

import { Icon } from '@/components/ui/Icon';
import { formatMoney } from '@/features/event-detail/event-detail-format';

import { downloadCalendarEvent } from '../calendar';
import { holderOf, isDead, isReviewOpen, noCodeReason, orderWhen, placeOf } from '../order-view';
import { printTickets } from '../print-tickets';
import { isNews, type EventChanges, type EventNotice } from '../use-event-changes';
import { useManagedTicket } from '../use-managed-ticket';

import { EntryPass } from './EntryPass';
import { NewsBox, NoticeCard } from './NoticeCard';
import { RefundAsk, RefundAsked, RefundClosed, RefundTrack } from './RefundDesk';
import { RsvpCancellation } from './RsvpCancellation';
import { passToSend, SendPass } from './SendPass';
import styles from './Tickets.module.css';

import type { UserTicketItem } from '../types/tickets.types';
import type { GuestRefundReviewDto } from '@c1rcle/contracts';

export interface TicketOrder {
  readonly key: string;
  readonly tickets: readonly [UserTicketItem, ...UserTicketItem[]];
  readonly primaryTicket: UserTicketItem;
}
type Mode = '' | 'send' | 'ask' | 'closed' | 'asked' | 'refund' | 'spot';

const ADDON_STATUS = { active: 'Ready to use', redeemed: 'Used', void: 'Cancelled' } as const;
const COVER_STATUS: Record<string, string> = {
  pending_activation: 'Not ready yet',
  active: 'Ready to use',
  frozen: 'On hold',
  closed: 'Closed',
  refunded: 'Refunded',
};
const COVER_MOVE: Record<string, string> = {
  issuance: 'Added',
  reserve: 'Held for a bill',
  capture: 'Spent',
  void: 'Hold removed',
  refund: 'Refunded',
  reversal: 'Put back',
};

export function PrintIcon() {
  return (
    <svg
      aria-hidden="true"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M7 9V4h10v5M7 17H4.500v-6a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v6H17M7 14h10v6H7z" />
    </svg>
  );
}

function Extras({ ticket }: { readonly ticket: UserTicketItem }) {
  if (!ticket.ticketAddons?.length) return null;
  return (
    <section aria-label="Your extras" className={styles['card']}>
      <h3 className={styles['cardTitle']}>Your extras</h3>
      <ul className={styles['rows']}>
        {ticket.ticketAddons.map((addon) => (
          <li key={addon.id}>
            <span>{addon.name}</span>
            <span>{ADDON_STATUS[addon.status]}</span>
          </li>
        ))}
      </ul>
      <p className={styles['cardText']}>Show this pass to use them.</p>
    </section>
  );
}

function Cover({ ticket }: { readonly ticket: UserTicketItem }) {
  const cover = ticket.eventCover;
  if (!cover) return null;
  const rows = [
    ['Left to spend', cover.remainingPaise, true],
    ['Total cover', cover.issuedPaise, true],
    ['Held for a bill', cover.reservedPaise, cover.reservedPaise > 0],
    ['Spent', cover.redeemedPaise, true],
    ['Refunded', cover.refundedPaise, cover.refundedPaise > 0],
  ] as const;
  return (
    <section aria-label="Your cover" className={styles['card']}>
      <h3 className={styles['cardTitle']}>
        Your cover <span>{COVER_STATUS[cover.status] ?? cover.status.replaceAll('_', ' ')}</span>
      </h3>
      <ul className={styles['rows']}>
        {rows.map(([label, amount, shown]) =>
          shown ? (
            <li key={label}>
              <span>{label}</span>
              <span>{formatMoney(amount)}</span>
            </li>
          ) : null,
        )}
      </ul>
      <p className={styles['cardText']}>
        Spend it at the venue. It belongs to this pass and is separate from getting in.
      </p>
      {cover.history.length > 0 ? (
        <details className={styles['details']}>
          <summary>See what happened</summary>
          <ul className={styles['rows']}>
            {cover.history.map((entry, index) => (
              <li key={`${entry.type}-${entry.createdAt}-${String(index)}`}>
                <span>
                  {COVER_MOVE[entry.type] ?? entry.type.replaceAll('_', ' ')},{' '}
                  {new Date(entry.createdAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    timeZone: 'Asia/Kolkata',
                  })}
                </span>
                <span>{formatMoney(entry.amountPaise)}</span>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </section>
  );
}

/** One booking, opened: its news, its passes one at a time, and what can be done with them. */
export function OrderPane({
  order,
  past = false,
  notices = [],
  changes,
  onRefresh,
  onSaid,
}: {
  readonly order: TicketOrder;
  readonly past?: boolean;
  /** Changes to this night, already matched to the passes in this order. */
  readonly notices?: readonly EventNotice[];
  readonly changes?: EventChanges | undefined;
  readonly onRefresh?: (() => void) | undefined;
  /** Shows a short line above the list. */
  readonly onSaid?: ((message: string) => void) | undefined;
}) {
  const { tickets } = order;
  const [index, setIndex] = useState(() => Math.max(0, tickets.indexOf(order.primaryTicket)));
  const [mode, setMode] = useState<Mode>('');
  const [codeOn, setCodeOn] = useState(false);
  const [asked, setAsked] = useState<Readonly<Record<string, GuestRefundReviewDto>>>({});

  const place = Math.min(index, tickets.length - 1);
  const ticket = tickets[place] ?? tickets[0];
  const { management, readState, reload } = useManagedTicket(ticket);
  const ready = readState === 'ready' && management !== null;
  const many = tickets.length > 1;

  const open = (next: Mode) => {
    setMode(next);
    // On a phone the page itself scrolls, so a new screen has to start at its top.
    window.scrollTo(0, 0);
  };
  const back = () => {
    open('');
  };
  const changed = () => {
    reload();
    onRefresh?.();
  };

  const postponed =
    management?.eventStatus === 'postponed' && management.status === 'active'
      ? true
      : !ready && ticket.status === 'postponed';
  const status = management?.status ?? ticket.status;
  const dead = isDead({ ...ticket, status });
  // Fails closed: a code needs a fresh yes from the server, and never shows for a postponed night.
  const canShow = ready && management.canPresent && management.eventStatus !== 'postponed';
  const canSend = tickets.some((item) => item.management?.canTransfer === true);
  const invited = management?.pendingTransfer ?? null;
  const review = asked[ticket.id] ?? management?.refundReview ?? null;
  const when = orderWhen(
    management
      ? { ...ticket, startsAt: management.startsAt, status: postponed ? 'postponed' : status }
      : ticket,
  );
  const venue = placeOf(ticket);
  const passName = many ? `pass ${String(place + 1)}` : 'your pass';

  const send = () => {
    setIndex(passToSend(tickets, place));
    open('send');
  };

  if (mode === 'send')
    return (
      <SendPass
        tickets={tickets}
        index={place}
        management={management}
        readState={readState}
        onPick={setIndex}
        onRetry={reload}
        onBack={back}
        onChanged={changed}
      />
    );
  if (mode === 'ask')
    return (
      <RefundAsk
        tickets={tickets}
        index={place}
        management={management}
        readState={readState}
        postponed={postponed}
        onPick={setIndex}
        onBack={back}
        onSend={canSend ? send : undefined}
        onAsked={(result) => {
          setAsked((current) => ({ ...current, [ticket.id]: result }));
          changed();
          open('asked');
        }}
      />
    );
  if (mode === 'closed')
    return (
      <RefundClosed
        ticket={ticket}
        reason={management?.refundUnavailableReason ?? 'This pass can’t be refunded.'}
        onBack={back}
        onSend={canSend ? send : undefined}
      />
    );
  if (mode === 'asked' && review)
    return <RefundAsked review={review} passName={passName} onBack={back} />;
  if (mode === 'refund')
    return (
      <RefundTrack
        ticket={ticket}
        done={status === 'refunded'}
        hostCancelled={management?.eventStatus === 'cancelled'}
        passName={passName}
        onBack={back}
      />
    );
  if (mode === 'spot')
    return (
      <RsvpCancellation
        orderId={ticket.orderId}
        onBack={back}
        onCancelled={() => {
          changed();
          onSaid?.('Your spot is free again.');
        }}
      />
    );

  const notice = notices.find(
    (item) => item.eventChange?.entitlementId === ticket.id && isNews(item),
  );
  const accepting = notice
    ? notices.filter(
        (item) =>
          item.eventChange?.canAccept === true &&
          !item.eventChangeResponse &&
          item.eventChange.eventVersion === notice.eventChange?.eventVersion,
      )
    : [];
  const why: ReactNode =
    readState === 'loading' ? (
      <span role="status">Checking your pass…</span>
    ) : !ready ? (
      <span role="alert">
        We couldn’t check this pass.{' '}
        <button type="button" className={styles['inline']} onClick={reload}>
          Try again
        </button>
      </span>
    ) : (
      <span role="status">{noCodeReason(management)}</span>
    );

  const usable = !dead && !past && status === 'active';
  const paid = ready && management.unitKind !== 'free_rsvp';
  const refundMoving = status === 'refunded' || status === 'refund_pending';
  const askedByNotice = notice?.eventChangeResponse?.response === 'refund_requested';
  const eventHref = `/event/${encodeURIComponent(ticket.eventSlug ?? ticket.eventId)}`;
  const refundedNote =
    dead && management?.eventStatus === 'cancelled'
      ? 'The host cancelled this night.'
      : ticket.refundedPaise && !dead
        ? `${formatMoney(ticket.refundedPaise)} of this order was refunded.`
        : null;
  const links: { name: string; go?: () => void; href?: string }[] = [];
  if (refundMoving)
    links.push({
      name: 'Track the refund',
      go: () => {
        open('refund');
      },
    });
  else if (review)
    links.push({
      name: 'Your refund request',
      go: () => {
        open('asked');
      },
    });
  // A postponed night asks this in its own card, above the pass.
  else if (paid && management.canRequestRefund && !askedByNotice && (!postponed || notice))
    links.push({
      name: 'Ask for a refund',
      go: () => {
        open('ask');
      },
    });
  else if (
    paid &&
    usable &&
    !postponed &&
    !askedByNotice &&
    management.ownership !== 'transferred' &&
    management.refundUnavailableReason
  )
    links.push({
      name: 'Ask for a refund',
      go: () => {
        open('closed');
      },
    });
  if (
    ready &&
    management.unitKind === 'free_rsvp' &&
    management.ownership === 'you' &&
    management.status === 'active'
  )
    links.push({
      name: 'Give up my spot',
      go: () => {
        open('spot');
      },
    });
  if (past || dead || postponed) {
    links.push({ name: 'See the event', href: eventHref });
    links.push({
      name: 'Print',
      go: () => {
        printTickets(tickets);
      },
    });
  }

  return (
    <>
      <div className={styles['paneHead']}>
        <h2 className={styles['paneTitle']}>{ticket.eventTitle}</h2>
        <p className={styles['paneWhen']}>
          {when.long}
          {venue ? ` at ${venue}` : ''}
        </p>
      </div>
      {notice && changes ? (
        <NoticeCard
          key={notice.id}
          notice={notice}
          accepting={accepting}
          title={postponed ? 'This night is postponed' : notice.title}
          text={
            postponed
              ? 'Keep your passes. We’ll show the new date here as soon as the host sets it.'
              : when.known
                ? `It’s now ${when.long}${venue ? ` at ${venue}` : ''}. ${many ? 'Your passes stay' : 'Your pass stays'} the same.`
                : notice.body
          }
          passName={passName}
          acceptWords={postponed ? 'Keep my pass' : 'That works'}
          changes={changes}
        />
      ) : postponed ? (
        <NewsBox
          title="This night is postponed"
          text="Keep your passes. We’ll show the new date here as soon as the host sets it."
        >
          {ready && management.canRequestRefund && !review ? (
            <div className={styles['newsActions']}>
              <button
                type="button"
                className={styles['glass']}
                onClick={() => {
                  open('ask');
                }}
              >
                Ask for a refund
              </button>
            </div>
          ) : null}
        </NewsBox>
      ) : null}

      <EntryPass
        ticket={ticket}
        holder={holderOf(ticket, management)}
        type={`${ticket.tierName}${invited?.status === 'pending' && !dead ? ', not claimed yet' : ''}`}
        when={when}
        dead={dead}
        dull={dead || past}
        canShow={canShow}
        codeOn={codeOn}
        onToggleCode={() => {
          setCodeOn((value) => !value);
        }}
        why={why}
        position={{ index: place, count: tickets.length }}
        onPrevious={() => {
          setIndex(Math.max(0, place - 1));
        }}
        onNext={() => {
          setIndex(Math.min(tickets.length - 1, place + 1));
        }}
      />

      {refundedNote ? <p className={styles['card']}>{refundedNote}</p> : null}
      {review && isReviewOpen(review) && !dead ? (
        <p className={styles['card']} role="status">
          <strong>You asked for a refund for {passName}.</strong> Our team is checking it. No money
          has been sent back yet.
        </p>
      ) : null}
      <Extras ticket={ticket} />
      <Cover ticket={ticket} />

      {usable && !postponed ? (
        <div className={styles['actions']}>
          {canSend || invited ? (
            <button
              type="button"
              className={styles['action']}
              onClick={
                invited
                  ? () => {
                      open('send');
                    }
                  : send
              }
            >
              <Icon name="send" />
              <span>{invited ? 'See the invite' : 'Send a pass'}</span>
            </button>
          ) : null}
          {venue ? (
            <a
              className={styles['action']}
              href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(venue)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Icon name="pin" />
              <span>Directions</span>
            </a>
          ) : null}
          {when.known ? (
            <button
              type="button"
              className={styles['action']}
              onClick={() => {
                downloadCalendarEvent(ticket);
              }}
            >
              <Icon name="calendar" />
              <span>Add to calendar</span>
            </button>
          ) : null}
          <button
            type="button"
            className={styles['action']}
            onClick={() => {
              printTickets(tickets);
            }}
          >
            <PrintIcon />
            <span>Print</span>
          </button>
        </div>
      ) : null}
      {ready &&
      usable &&
      !postponed &&
      !invited &&
      management.ownership !== 'transferred' &&
      !management.canTransfer &&
      management.transferUnavailableReason ? (
        <p className={styles['quiet']}>{management.transferUnavailableReason}</p>
      ) : null}

      {links.length > 0 ? (
        <div className={styles['links']}>
          {links.map((link) =>
            link.href ? (
              <Link key={link.name} href={link.href}>
                {link.name}
              </Link>
            ) : (
              <button key={link.name} type="button" onClick={link.go}>
                {link.name}
              </button>
            ),
          )}
        </div>
      ) : null}
      {ticket.bookingReference ? (
        <p className={styles['quiet']}>
          Booking <span className={styles['reference']}>{ticket.bookingReference}</span>
        </p>
      ) : null}
    </>
  );
}
