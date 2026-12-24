import { toImageSrc } from '@/lib/catalog/mappers';

import type { ManagedTicket, ProfileDetails } from './schemas';
import type { ProfileEventSummary, ProfileIdentity } from '@/features/profile/types/profile.types';
import type {
  TicketStatus,
  TicketWalletData,
  UserTicketItem,
} from '@/features/tickets/types/tickets.types';
import type { User } from '@c1rcle/contracts';

const DEFAULT_DURATION_MS = 6 * 60 * 60 * 1000;
/** Accounts created with a phone number get this undeliverable address. */
const PHONE_ACCOUNT_DOMAIN = '@phone.thec1rcle.invalid';

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'Asia/Kolkata',
});
const timeFormatter = new Intl.DateTimeFormat('en-US', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Kolkata',
});

const ticketStatus: Readonly<Record<ManagedTicket['status'], TicketStatus>> = {
  active: 'active',
  processing: 'pending',
  used: 'used',
  cancelled: 'cancelled',
  refund_pending: 'refund_pending',
  refunded: 'refunded',
};

/** A postponed event has no date yet, so it is never over. */
function isOver(ticket: ManagedTicket, now: number): boolean {
  if (ticket.startsAt === null) return false;
  const end =
    ticket.endsAt === null
      ? Date.parse(ticket.startsAt) + DEFAULT_DURATION_MS
      : Date.parse(ticket.endsAt);
  return end <= now;
}

function isCurrent(ticket: ManagedTicket, now: number): boolean {
  return ['active', 'processing', 'refund_pending'].includes(ticket.status) && !isOver(ticket, now);
}

function byStart(a: ManagedTicket, b: ManagedTicket): number {
  const start = (ticket: ManagedTicket) =>
    ticket.startsAt === null ? Infinity : Date.parse(ticket.startsAt);
  const [left, right] = [start(a), start(b)];
  return left === right ? 0 : left < right ? -1 : 1;
}

/** Passes given to someone else are theirs, not part of this guest's wallet. */
const isMine = (ticket: ManagedTicket) => ticket.ownership !== 'transferred';

/** One card per booking and ticket type, counting its passes. */
function toWalletItems(tickets: readonly ManagedTicket[]): UserTicketItem[] {
  const groups = new Map<string, ManagedTicket[]>();
  for (const ticket of tickets) {
    const key = [ticket.orderId, ticket.tierId, ticket.status].join('|');
    groups.set(key, [...(groups.get(key) ?? []), ticket]);
  }
  return [...groups.values()].flatMap((group) => {
    const [ticket] = group;
    if (!ticket) return [];
    const starts = ticket.startsAt === null ? null : new Date(ticket.startsAt);
    return {
      id: ticket.id,
      orderId: ticket.orderId,
      eventTitle: ticket.eventTitle,
      date: starts ? dateFormatter.format(starts) : 'Date to be announced',
      time: starts ? `${timeFormatter.format(starts)} IST` : 'Time to be announced',
      venueName: ticket.venueName ?? 'Venue to be announced',
      city: ticket.venueCity ?? '',
      posterUrl: toImageSrc(ticket.posterUrl),
      tierName: ticket.tierName,
      isVip: /\bvip\b/i.test(ticket.tierName),
      ticketCount: group.length,
      qrPayload: ticket.bookingReference ?? '',
      status: ticketStatus[ticket.status],
    };
  });
}

export function toTicketWallet(
  tickets: readonly ManagedTicket[],
  now: number = Date.now(),
): TicketWalletData {
  const mine = tickets.filter(isMine).toSorted(byStart);
  return {
    upcomingTickets: toWalletItems(mine.filter((ticket) => isCurrent(ticket, now))),
    pastTickets: toWalletItems(mine.filter((ticket) => !isCurrent(ticket, now)).toReversed()),
  };
}

function toProfileEvents(tickets: readonly ManagedTicket[]): ProfileEventSummary[] {
  const events = new Map<string, ProfileEventSummary>();
  for (const ticket of tickets) {
    if (ticket.eventSlug === null || events.has(ticket.eventId)) continue;
    events.set(ticket.eventId, {
      id: ticket.eventId,
      slug: ticket.eventSlug,
      title: ticket.eventTitle,
      image: toImageSrc(ticket.posterUrl),
      startsAt: ticket.startsAt ?? '',
      venue: ticket.venueName ?? 'Venue to be announced',
      city: ticket.venueCity ?? '',
      participationLabel: ticket.tierName,
    });
  }
  return [...events.values()];
}

/** "Attended" means the pass was scanned at the door, not just that it was booked. */
export function toProfileEventLists(tickets: readonly ManagedTicket[], now: number = Date.now()) {
  const mine = tickets.filter(isMine).toSorted(byStart);
  return {
    upcomingEvents: toProfileEvents(mine.filter((ticket) => isCurrent(ticket, now))),
    attendedEvents: toProfileEvents(mine.filter((ticket) => ticket.status === 'used').toReversed()),
  };
}

/** Indian numbers read as "98765 43210"; others keep their country code. */
function displayPhone(phone: string | null): string {
  const indian = /^\+91(\d{5})(\d{5})$/.exec(phone ?? '');
  return indian ? `${String(indian[1])} ${String(indian[2])}` : (phone ?? '');
}

export function toProfileIdentity(user: User, details: ProfileDetails): ProfileIdentity {
  const displayName = details.displayName || user.displayName;
  const phoneAccount = user.email.endsWith(PHONE_ACCOUNT_DOMAIN);
  return {
    id: user.id,
    displayName,
    initials: displayName
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word.charAt(0).toUpperCase())
      .join(''),
    email: phoneAccount ? '' : user.email,
    phoneNumber: displayPhone(
      details.phoneNumber ?? (user.phoneVerified === true ? (user.phoneNumber ?? null) : null),
    ),
    city: details.city,
    instagram: details.instagram,
    gender: details.gender ?? '',
    memberSince: details.memberSince ?? '',
    badges: ['Member'],
    signInMethod: phoneAccount ? 'Phone number' : 'Email',
  };
}
