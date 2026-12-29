import { formatMoney, isTierAvailable } from './event-detail-format';

import type { EventDetailFixture } from './types/event-detail.types';

/** What the main button does. `more` leads to other nights. */
export type EventAction = 'tickets' | 'save' | 'retry' | 'more';

export interface EventOffer {
  readonly action: EventAction;
  readonly label: string;
  readonly detail: string;
  /** Cancelled or finished: the page goes grey and the poster is dimmed. */
  readonly over: boolean;
  readonly notice: { readonly title: string; readonly text: string } | null;
}

type SaleState =
  | 'open'
  | 'ended'
  | 'cancelled'
  | 'postponed'
  | 'paused'
  | 'closed'
  | 'sold-out'
  | 'soon'
  | 'held'
  | 'none';

function tierState(event: EventDetailFixture): SaleState {
  const tiers = event.ticketTiers;
  if (tiers.some(isTierAvailable)) return 'open';
  if (tiers.length === 0) return 'none';
  const statuses = tiers.map(
    (tier) => tier.availabilityStatus ?? (tier.availableQuantity === 0 ? 'sold_out' : 'available'),
  );
  if (statuses.includes('temporarily_held')) return 'held';
  if (statuses.includes('not_yet_available')) return 'soon';
  if (statuses.includes('sales_paused')) return 'paused';
  if (statuses.every((status) => status === 'sales_ended')) return 'closed';
  return statuses.some((status) => status === 'sold_out' || status === 'available')
    ? 'sold-out'
    : 'none';
}

export function saleState(event: EventDetailFixture): SaleState {
  const { lifecycle, salesStatus } = event;
  if (lifecycle === 'completed') return 'ended';
  if (lifecycle === 'cancelled' || salesStatus === 'cancelled') return 'cancelled';
  if (lifecycle === 'postponed' || salesStatus === 'postponed') return 'postponed';
  if (salesStatus === 'ended') return 'closed';
  if (lifecycle === 'paused' || salesStatus === 'sales_paused') return 'paused';
  if (lifecycle === 'sold_out' || salesStatus === 'sold_out') return 'sold-out';
  if (salesStatus === 'not_yet_available') return 'soon';
  if (salesStatus === 'temporarily_held') return 'held';
  return tierState(event);
}

function openOffer(event: EventDetailFixture): EventOffer {
  const prices = event.ticketTiers
    .filter(isTierAvailable)
    .map((tier) => tier.price?.amountPaise ?? 0);
  const lowest = Math.min(...prices);
  const allFree = prices.every((price) => price === 0);
  return {
    action: 'tickets',
    label: allFree ? 'Count me in' : 'Get tickets',
    detail: allFree ? 'Free entry' : lowest === 0 ? 'from Free' : `from ${formatMoney(lowest)}`,
    over: false,
    notice: null,
  };
}

const otherNights = { action: 'more', label: 'See other nights', detail: '', over: false } as const;

const closedOffers: Record<Exclude<SaleState, 'open'>, EventOffer> = {
  ended: {
    ...otherNights,
    over: true,
    notice: {
      title: 'This night is over',
      text: 'Thanks for coming. If you were there, your ticket is under past events.',
    },
  },
  cancelled: {
    ...otherNights,
    over: true,
    notice: {
      title: 'This night is cancelled',
      text: 'If you have a ticket, you get everything back, booking fee included. It returns to the way you paid.',
    },
  },
  postponed: {
    ...otherNights,
    notice: {
      title: 'This night is postponed',
      text: 'The host will set a new date. If you have a ticket, it’s safe and moves with the night.',
    },
  },
  paused: {
    ...otherNights,
    notice: {
      title: 'Ticket sales are paused',
      text: 'The host has stopped sales for now. Check back soon.',
    },
  },
  closed: {
    ...otherNights,
    notice: {
      title: 'Online sales have ended',
      text: 'Tickets for this night are no longer sold here.',
    },
  },
  'sold-out': {
    ...otherNights,
    detail: 'Sold out',
    notice: {
      title: 'This night is sold out',
      text: 'Every ticket is taken. If more are released, they show up here.',
    },
  },
  soon: {
    action: 'save',
    label: 'Save this night',
    detail: 'Not on sale yet',
    over: false,
    notice: {
      title: 'Tickets aren’t on sale yet',
      text: 'Save this night so you can find it again.',
    },
  },
  held: {
    action: 'retry',
    label: 'Check again',
    detail: 'All held',
    over: false,
    notice: {
      title: 'Every ticket is in someone’s cart',
      text: 'If they don’t finish paying, the tickets come back here.',
    },
  },
  none: {
    ...otherNights,
    notice: {
      title: 'No tickets to show right now',
      text: 'The host hasn’t put any on public sale. If you were given a code, enter it below.',
    },
  },
};

export function eventOffer(event: EventDetailFixture): EventOffer {
  const state = saleState(event);
  return state === 'open' ? openOffer(event) : closedOffers[state];
}

/** A private code can still open tickets when nothing is on public sale. */
export function acceptsPrivateCode(event: EventDetailFixture): boolean {
  return ['open', 'none', 'sold-out'].includes(saleState(event));
}
