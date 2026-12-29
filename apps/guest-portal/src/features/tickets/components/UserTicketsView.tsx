'use client';

/* eslint-disable no-restricted-syntax -- the open night is coloured from its poster */

import Link from 'next/link';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';

import { Icon } from '@/components/ui/Icon';
import ui from '@/components/ui/ui.module.css';
import { useEventColour } from '@/features/event-detail/use-event-colour';

import { groupTicketsByBooking } from '../booking-ticket-groups';
import { isDead, orderChip, orderWhen, passCount, whenOf } from '../order-view';
import { isNews, needsAnswer, useEventChanges } from '../use-event-changes';
import { isOfferOpen, useWaitlist, type WaitlistPlace } from '../use-waitlist';
import { SIDE_BY_SIDE, useWide } from '../use-wide';
import { FALLBACK_POSTER } from '../wallet-mapping';

import { NoticeCard } from './NoticeCard';
import { OrderPane, type TicketOrder } from './OrderPane';
import { colourSource, pictureOf, type PassPicture } from './PassArt';
import { TicketRow } from './TicketRow';
import styles from './Tickets.module.css';
import { WaitlistPane } from './WaitlistPane';
import { WalletFrame, WalletTitle } from './WalletFrame';
import { WalletMessage } from './WalletMessage';

import type { TicketTab, TicketWalletData } from '../types/tickets.types';

/** Marks the open night in the address bar, so a phone's own Back button closes it. */
const OPEN_HASH = '#order';

type Entry =
  | { readonly kind: 'order'; readonly key: string; readonly order: TicketOrder }
  | { readonly kind: 'wait'; readonly key: string; readonly place: WaitlistPlace };

export interface UserTicketsViewProps {
  readonly wallet: TicketWalletData;
  readonly onRefresh?: (() => void) | undefined;
  /** The last quiet refresh failed, so what is on screen may be old. */
  readonly stale?: boolean;
}

function pictureFor(entry: Entry): PassPicture {
  if (entry.kind === 'order') return pictureOf(entry.order.primaryTicket);
  const { event } = entry.place;
  return {
    title: event?.title ?? 'Waitlist',
    image: event?.imageUrl ?? FALLBACK_POSTER,
    titleFont: event?.media?.titleFont ?? undefined,
  };
}

const startOf = (entry: Entry): number => {
  const value =
    entry.kind === 'order' ? entry.order.primaryTicket.startsAt : entry.place.event?.startAt;
  const time = value ? Date.parse(value) : Number.NaN;
  return Number.isNaN(time) ? Number.POSITIVE_INFINITY : time;
};

export function UserTicketsView({ wallet, onRefresh, stale = false }: UserTicketsViewProps) {
  const sideBySide = useWide(SIDE_BY_SIDE);
  const [tab, setTab] = useState<TicketTab>('upcoming');
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  const changes = useEventChanges();
  const waitlist = useWaitlist();
  const heading = useRef<HTMLHeadingElement>(null);
  const listTop = useRef(0);
  const lastRow = useRef<string | null>(null);
  const list = useRef<HTMLElement>(null);

  const upcomingIds = new Set(wallet.upcomingTickets.map((ticket) => ticket.id));
  const pastIds = new Set(wallet.pastTickets.map((ticket) => ticket.id));
  const orders: TicketOrder[] = groupTicketsByBooking([
    ...wallet.upcomingTickets,
    ...wallet.pastTickets,
    ...(wallet.unavailableTickets ?? []),
  ]);
  const asEntry = (order: TicketOrder): Entry => ({ kind: 'order', key: order.key, order });
  const isUpcoming = (order: TicketOrder) =>
    order.tickets.some((ticket) => upcomingIds.has(ticket.id));
  const isPast = (order: TicketOrder) => order.tickets.every((ticket) => pastIds.has(ticket.id));

  const upcoming: Entry[] = [
    ...orders.filter(isUpcoming).map(asEntry),
    ...waitlist.places.map((place): Entry => ({
      kind: 'wait',
      key: `wait ${place.entry.id}`,
      place,
    })),
  ].sort((a, b) => {
    // An offer runs out, so it comes before everything else.
    const offer = (entry: Entry) =>
      entry.kind === 'wait' && isOfferOpen(entry.place.entry) ? 0 : 1;
    return offer(a) - offer(b) || (startOf(a) < startOf(b) ? -1 : startOf(a) > startOf(b) ? 1 : 0);
  });
  const finished = orders
    .filter(isPast)
    .map(asEntry)
    .sort((a, b) => startOf(b) - startOf(a) || 0);
  const waiting = orders.filter((order) => !isUpcoming(order) && !isPast(order)).map(asEntry);

  const past = tab === 'past';
  const shown = past ? finished : upcoming;
  const everything = past ? shown : [...shown, ...waiting];
  const chosen = everything.find((entry) => entry.key === openKey) ?? null;
  const opened =
    chosen ??
    (sideBySide ? (everything.find((entry) => entry.kind === 'order') ?? everything[0]) : null) ??
    null;
  const fullScreen = !sideBySide && opened !== null;
  const { colour } = useEventColour(opened ? colourSource(pictureFor(opened).image) : null);

  const known = new Set(orders.flatMap((order) => order.tickets.map((ticket) => ticket.id)));
  const loose = changes.notices.filter(
    (notice) =>
      isNews(notice) && !(notice.eventChange && known.has(notice.eventChange.entitlementId)),
  );

  useEffect(() => {
    const onBack = () => {
      if (window.location.hash !== OPEN_HASH) setOpenKey(null);
    };
    window.addEventListener('popstate', onBack);
    return () => {
      window.removeEventListener('popstate', onBack);
    };
  }, []);
  // The phone swaps the list for the order, so both the scroll and the keyboard have to follow.
  useLayoutEffect(() => {
    if (fullScreen) {
      window.scrollTo(0, 0);
      heading.current?.focus({ preventScroll: true });
    } else if (lastRow.current !== null) {
      window.scrollTo(0, listTop.current);
      list.current
        ?.querySelector<HTMLElement>(`[data-row="${CSS.escape(lastRow.current)}"] button`)
        ?.focus({ preventScroll: true });
      lastRow.current = null;
    }
    if (!fullScreen && window.location.hash === OPEN_HASH)
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }, [fullScreen]);

  const open = (key: string) => {
    setSaid(null);
    if (!sideBySide) {
      listTop.current = window.scrollY;
      lastRow.current = key;
      window.history.pushState(null, '', OPEN_HASH);
    }
    setOpenKey(key);
  };
  const close = () => {
    if (window.location.hash === OPEN_HASH) window.history.back();
    else setOpenKey(null);
  };
  const choose = (next: TicketTab) => {
    setTab(next);
    setOpenKey(null);
    setSaid(null);
  };

  const tabs = (
    <div role="group" aria-label="Show" className={styles['tabs']}>
      {(['upcoming', 'past'] as const).map((name) => (
        <button
          key={name}
          type="button"
          aria-pressed={tab === name}
          onClick={() => {
            choose(name);
          }}
        >
          {name === 'upcoming' ? 'Upcoming' : 'Past'}
        </button>
      ))}
    </div>
  );

  const retryLine = (text: string, retry: () => void) => (
    <p className={styles['line']} role="status">
      {text}{' '}
      <button type="button" className={styles['inline']} onClick={retry}>
        Try again
      </button>
    </p>
  );
  const staleLine =
    stale && onRefresh
      ? retryLine('We couldn’t refresh your tickets, so this may be out of date.', onRefresh)
      : null;
  const lines = (
    <>
      {said ? (
        <p className={styles['line']} role="status">
          {said}
        </p>
      ) : null}
      {staleLine}
      {wallet.ownershipAvailable === false && onRefresh
        ? retryLine('Some details about who holds each pass didn’t load.', onRefresh)
        : null}
      {changes.failed ? retryLine('Event updates didn’t load.', changes.reload) : null}
      {waitlist.failed ? retryLine('Your waitlists didn’t load.', waitlist.reload) : null}
      {past
        ? null
        : loose.map((notice) => (
            <NoticeCard
              key={notice.id}
              notice={notice}
              accepting={[notice]}
              title={notice.title}
              text={notice.body}
              passName="your pass"
              changes={changes}
            />
          ))}
    </>
  );

  if (everything.length === 0)
    return (
      <WalletMessage
        title={past ? 'No past events' : 'No upcoming tickets'}
        text={
          past
            ? 'Events you’ve been to will be kept here.'
            : 'Events you book will appear here, ready to scan at the door.'
        }
        above={
          <>
            {tabs}
            {lines}
          </>
        }
      >
        <Link href="/explore" className={ui['pill']}>
          Browse events
        </Link>
      </WalletMessage>
    );

  const row = (entry: Entry): ReactNode => {
    const current = opened?.key === entry.key;
    const picture = pictureFor(entry);
    const press = () => {
      open(entry.key);
    };
    if (entry.kind === 'wait') {
      const { entry: line, event } = entry.place;
      const when = whenOf(event?.startAt, event?.status === 'postponed');
      const offered = isOfferOpen(line);
      return (
        <TicketRow
          picture={picture}
          chip={
            offered
              ? { label: 'Ticket ready', tone: 'good' }
              : line.status === 'waiting'
                ? { label: 'In line', tone: 'wait' }
                : { label: 'Offer ended', tone: 'done' }
          }
          day={[when.short, when.time].filter(Boolean).join(', ')}
          place={entry.place.venueName ?? ''}
          count="Waitlist"
          current={current}
          onOpen={press}
        />
      );
    }
    const { order } = entry;
    const when = orderWhen(order.primaryTicket);
    const { venueName } = order.primaryTicket;
    return (
      <TicketRow
        picture={picture}
        chip={orderChip(order.tickets, {
          past,
          changed: changes.notices.some(
            (notice) =>
              needsAnswer(notice) &&
              order.tickets.some((ticket) => ticket.id === notice.eventChange?.entitlementId),
          ),
        })}
        day={[when.short, when.time].filter(Boolean).join(', ')}
        place={/^venue /i.test(venueName) ? '' : venueName}
        count={passCount(order.tickets)}
        current={current}
        dull={order.tickets.every(isDead)}
        onOpen={press}
      />
    );
  };
  const rows = (entries: readonly Entry[]) => (
    <ul className={styles['list']}>
      {entries.map((entry) => (
        <li key={entry.key} data-row={entry.key}>
          {row(entry)}
        </li>
      ))}
    </ul>
  );

  const grey = opened?.kind === 'order' && opened.order.tickets.every(isDead);
  const paneName = opened?.kind === 'wait' ? 'Your waitlist' : 'Your order';
  return (
    <WalletFrame
      list={
        fullScreen ? null : (
          <section ref={list} className={styles['left']} aria-label="Your tickets">
            <WalletTitle />
            {tabs}
            {lines}
            {shown.length > 0 ? rows(shown) : null}
            {!past && waiting.length > 0 ? (
              <section aria-labelledby="waiting-heading" className={styles['waiting']}>
                <h2 id="waiting-heading" className={ui['title']}>
                  Waiting for event details
                </h2>
                <p role="status" className={styles['line']}>
                  We couldn’t load the date for these. Your passes are safe.
                </p>
                <button
                  type="button"
                  className={ui['grey']}
                  onClick={() => {
                    if (onRefresh) onRefresh();
                    else window.location.reload();
                  }}
                >
                  Try again
                </button>
                {rows(waiting)}
              </section>
            ) : null}
          </section>
        )
      }
      pane={
        opened ? (
          <section
            className={styles['right']}
            aria-label={paneName}
            data-grey={grey}
            style={{ '--event-colour': colour } as CSSProperties}
          >
            <div className={styles['inside']} data-kind={opened.kind}>
              {fullScreen ? (
                <div className={styles['paneTop']} data-top>
                  <button
                    type="button"
                    aria-label="Back to your tickets"
                    className={styles['back']}
                    onClick={close}
                  >
                    <Icon name="back" />
                  </button>
                  <h1 ref={heading} tabIndex={-1}>
                    {paneName}
                  </h1>
                  <span />
                </div>
              ) : null}
              {fullScreen ? staleLine : null}
              {opened.kind === 'order' ? (
                <OrderPane
                  key={opened.key}
                  order={opened.order}
                  past={past}
                  notices={changes.notices.filter((notice) =>
                    opened.order.tickets.some(
                      (ticket) => ticket.id === notice.eventChange?.entitlementId,
                    ),
                  )}
                  changes={changes}
                  onRefresh={onRefresh}
                  onSaid={setSaid}
                />
              ) : (
                <WaitlistPane
                  key={opened.key}
                  place={opened.place}
                  onReload={waitlist.reload}
                  onLeft={() => {
                    waitlist.reload();
                    setSaid('You left the waitlist.');
                  }}
                />
              )}
            </div>
          </section>
        ) : null
      }
    />
  );
}
