import type { EventDto, ManagedTicket } from '@c1rcle/contracts';

export type TicketTab = 'upcoming' | 'past';
export type TicketStatus =
  | 'active'
  | 'postponed'
  | 'used'
  | 'cancelled'
  | 'processing'
  | 'pending'
  | 'refund_pending'
  | 'refunded'
  | 'unavailable';

export interface UserTicketItem {
  id: string;
  eventId: string;
  orderId: string;
  eventSlug?: string | null;
  startsAt?: string | null;
  endsAt?: string | null;
  bookingReference: string | null;
  holderName: string;
  management?: ManagedTicket;
  eventTitle: string;
  date: string;
  time: string;
  venueName: string;
  city: string;
  posterUrl: string;
  /** Lettering for the poster stand-in when an event has no picture. */
  titleFont?: string;
  refundPolicy?: EventDto['refundPolicy'];
  /** Money the server says went back on the whole order. */
  refundedPaise?: number;
  tierName: string;
  tierId?: string;
  isVip?: boolean;
  ticketCount: number;
  status: TicketStatus;
  /** An independently issued group unit that the purchaser may invite, but cannot present. */
  custody?: 'unassigned';
  ticketAddons?: readonly {
    id: string;
    name: string;
    kind: 'parking' | 'cloakroom' | 'merchandise';
    status: 'active' | 'redeemed' | 'void';
  }[];
  eventCover?: {
    status: string;
    issuedPaise: number;
    remainingPaise: number;
    reservedPaise: number;
    redeemedPaise: number;
    refundedPaise: number;
    history: readonly { type: string; amountPaise: number; createdAt: string }[];
  };
}

export interface TicketWalletData {
  ownershipAvailable?: boolean;
  upcomingTickets: UserTicketItem[];
  pastTickets: UserTicketItem[];
  /** Active entitlements with unknown event timing after a failed details read. */
  unavailableTickets?: UserTicketItem[];
}
