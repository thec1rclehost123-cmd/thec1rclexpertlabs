import { MAX_CHECKOUT_TICKETS_PER_LINE } from '@c1rcle/contracts';

import { formatMoney } from '@/features/event-detail/event-detail-format';

import type { BookingEventFixture, BookingTicketTier } from './types/booking.types';

const FEW_LEFT = 5;

export interface TicketNote {
  readonly text: string;
  /** Shown in orange, because it may be gone soon. */
  readonly few: boolean;
}

const CLOSED_NOTES = {
  sold_out: 'sold out',
  temporarily_held: 'all on hold',
  not_yet_available: 'not on sale yet',
  sales_ended: 'sales ended',
  sales_paused: 'sales paused',
  pricing_unavailable: 'not available',
} as const;

/** The short line by the price: why it can't be bought, the limit once reached, or the last few. */
export function ticketNote(tier: BookingTicketTier, quantity: number): TicketNote | null {
  const { maximumQuantity, maxPerOrder, availabilityStatus } = tier;
  if (maximumQuantity <= 0) {
    const reason =
      availabilityStatus && availabilityStatus !== 'available' ? availabilityStatus : 'sold_out';
    return { text: CLOSED_NOTES[reason], few: false };
  }
  if (tier.price.amountPaise === 0) {
    return quantity > 0 ? { text: 'one each', few: false } : null;
  }
  // Below the order limit, the most you can take is simply all that is left.
  const limit = Math.min(maxPerOrder ?? Infinity, MAX_CHECKOUT_TICKETS_PER_LINE);
  if (maximumQuantity < limit && maximumQuantity <= FEW_LEFT) {
    return { text: `${String(maximumQuantity)} left`, few: true };
  }
  return quantity >= maximumQuantity
    ? { text: `${String(maximumQuantity)} at most`, few: false }
    : null;
}

export function ticketPrice(tier: BookingTicketTier): { amount: string; extra: string } {
  const cover = tier.coverAmountPaise ?? 0;
  return {
    amount: tier.price.amountPaise > 0 ? formatMoney(tier.price.amountPaise) : 'Free',
    extra: cover > 0 ? `+ ${formatMoney(cover)} cover each` : '',
  };
}

const NUMBERS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

export function admits(tier: BookingTicketTier): string {
  const people =
    tier.admissionMode === 'per_person'
      ? 1
      : (tier.guestCount ?? (tier.audienceType === 'COUPLE' ? 2 : 1));
  return `Admit ${NUMBERS[people] ?? String(people)}`;
}

const CLOSED_TEXT: Partial<Record<NonNullable<BookingEventFixture['salesStatus']>, string>> = {
  ended: 'Ticket sales have ended for this night.',
  sales_paused: 'Ticket sales are paused for this night.',
  cancelled: 'This night has been cancelled.',
  postponed: 'This night has been postponed.',
};

export function cannotBuyText(status: BookingEventFixture['salesStatus']): string {
  return (status && CLOSED_TEXT[status]) ?? 'There are no tickets for this night right now.';
}
