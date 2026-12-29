import {
  formatEventDay,
  formatEventTime,
  formatShortDay,
} from '@/features/event-detail/event-detail-format';

import type { UserTicketItem } from './types/tickets.types';
import type { ManagedTicket } from '@c1rcle/contracts';

export type ChipTone = 'good' | 'wait' | 'done' | 'off';
export interface OrderChip {
  readonly label: string;
  readonly tone: ChipTone;
}
type Tickets = readonly [UserTicketItem, ...UserTicketItem[]];

const isPostponed = (ticket: UserTicketItem) =>
  ticket.status === 'postponed' ||
  (ticket.status === 'active' && ticket.management?.eventStatus === 'postponed');
/** Paid back or cancelled, so nobody can use it. */
export const isDead = (ticket: UserTicketItem) =>
  ticket.status === 'refunded' ||
  ticket.status === 'refund_pending' ||
  ticket.status === 'cancelled';

/** True until a refund review has its answer. */
export function isReviewOpen(review: ManagedTicket['refundReview'] | undefined): boolean {
  return Boolean(review && review.status !== 'resolved' && review.status !== 'closed');
}

/** One status for a whole order, worked out from the passes that still count. */
export function orderChip(
  tickets: Tickets,
  { past = false, changed = false }: { past?: boolean; changed?: boolean } = {},
): OrderChip {
  const live = tickets.filter((ticket) => !isDead(ticket));
  if (live.length === 0) {
    const hostCancelled = tickets.some((ticket) => ticket.management?.eventStatus === 'cancelled');
    if (tickets.some((ticket) => ticket.status === 'refund_pending'))
      return { label: 'Refund on its way', tone: 'wait' };
    if (tickets.some((ticket) => ticket.status === 'refunded'))
      return { label: hostCancelled ? 'Cancelled, refunded' : 'Refunded', tone: 'off' };
    return { label: 'Cancelled', tone: 'off' };
  }
  if (live.some((ticket) => ticket.status === 'processing' || ticket.status === 'pending'))
    return { label: 'Getting your pass ready', tone: 'wait' };
  if (live.every((ticket) => ticket.management?.ownership === 'transferred'))
    return { label: 'Sent', tone: 'done' };
  if (live.some(isPostponed)) return { label: 'Postponed', tone: 'wait' };
  if (live.some((ticket) => isReviewOpen(ticket.management?.refundReview)))
    return { label: 'Refund requested', tone: 'wait' };
  if (past)
    return live.some((ticket) => ticket.status === 'used')
      ? { label: 'Checked in', tone: 'done' }
      : { label: 'Finished', tone: 'done' };
  if (changed) return { label: 'Details changed', tone: 'wait' };
  if (live.every((ticket) => ticket.status === 'used'))
    return { label: 'Checked in', tone: 'done' };
  if (live.some((ticket) => ticket.status === 'unavailable'))
    return { label: 'Waiting for details', tone: 'wait' };
  return { label: 'Confirmed', tone: 'good' };
}

export function passCount(tickets: Tickets): string {
  const live = tickets.filter((ticket) => !isDead(ticket)).length || tickets.length;
  if (live === 1 && tickets[0].management?.unitKind === 'free_rsvp') return 'Free entry';
  return `${String(live)} ${live === 1 ? 'pass' : 'passes'}`;
}

export interface OrderWhen {
  readonly known: boolean;
  /** Sat, 2 Jan */
  readonly short: string;
  /** 10 PM, or nothing while the date is open. */
  readonly time: string;
  /** Saturday, 2 January, 10 PM */
  readonly long: string;
}

export function whenOf(startsAt: string | null | undefined, postponed = false): OrderWhen {
  if (postponed)
    return { known: false, short: 'New date to come', time: '', long: 'New date to come' };
  if (!startsAt || Number.isNaN(Date.parse(startsAt)))
    return { known: false, short: 'Date not here yet', time: '', long: 'Date not here yet' };
  const time = formatEventTime(startsAt);
  return {
    known: true,
    short: formatShortDay(startsAt),
    time,
    long: `${formatEventDay(startsAt)}, ${time}`,
  };
}

export function orderWhen(ticket: UserTicketItem): OrderWhen {
  return whenOf(ticket.startsAt, isPostponed(ticket));
}

/** Leaves out the stand-ins the wallet uses when it knows no venue. */
export function placeOf(ticket: UserTicketItem): string {
  return [ticket.venueName, ticket.city]
    .filter((part) => part && !/^(?:venue (?:unavailable|details unavailable|tba))$/i.test(part))
    .join(', ');
}

/** The name on the stub. */
export function holderOf(
  ticket: UserTicketItem,
  management: ManagedTicket | null | undefined = ticket.management,
): string {
  if (management?.ownership === 'unassigned' || ticket.custody === 'unassigned')
    return 'No name yet';
  return management?.holderName ?? ticket.holderName;
}

/** Why there is no QR code to show. The server's own reason wins while the pass is live. */
export function noCodeReason(management: ManagedTicket): string {
  if (management.ownership === 'transferred')
    return `${management.holderName ?? 'Someone else'} has this pass now.`;
  switch (management.status) {
    case 'refunded':
      return 'Refunded. This pass no longer works.';
    case 'refund_pending':
      return 'Your refund is being handled. This pass no longer works.';
    case 'cancelled':
      return management.eventStatus === 'cancelled'
        ? 'The host cancelled this night.'
        : 'This pass was cancelled.';
    case 'used':
      return 'Checked in. This pass has been used.';
    case 'processing':
      return 'Payment received. Your pass will be here soon.';
    case 'active':
      break;
  }
  if (management.eventStatus === 'postponed')
    return 'New date to come. Your pass is safe, and the code comes back with the date.';
  if (management.ownership === 'unassigned')
    return management.pendingTransfer?.status === 'pending'
      ? 'Sent, but not claimed yet.'
      : 'No name on this pass yet. Send it to the person who’s coming.';
  return management.qrUnavailableReason ?? 'Your QR code isn’t ready yet.';
}

/** "9 PM today" or "9 PM, Sat, 2 Jan", in India time. */
export function deadlineText(value: string, now = Date.now()): string {
  const day = formatShortDay(value);
  const time = formatEventTime(value);
  return day === formatShortDay(new Date(now).toISOString()) ? `${time} today` : `${time}, ${day}`;
}
