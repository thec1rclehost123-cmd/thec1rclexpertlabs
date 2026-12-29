import { createApiClient } from '@c1rcle/api-client';
import {
  managedTicketListSchema,
  submitSupportTicketSchema,
  supportTicketDtoSchema,
  supportTicketListResponseSchema,
  supportTicketMessageSchema,
} from '@c1rcle/contracts';

import { formatEventTime, formatShortDay } from '@/features/event-detail/event-detail-format';

import type {
  ManagedTicket,
  SubmitSupportTicketInput,
  SupportTicketCategory,
  SupportTicketDto,
  SupportTicketPriority,
} from '@c1rcle/contracts';

/** What a guest can write about, and the support desk's own category for it. */
export const TOPICS = [
  { id: 'door', label: 'Tickets and the door', category: 'order' },
  { id: 'payment', label: 'Payments and refunds', category: 'billing' },
  { id: 'passes', label: 'Sending passes', category: 'order' },
  { id: 'account', label: 'Your account', category: 'account' },
  { id: 'website', label: 'A problem with the website or app', category: 'technical' },
  { id: 'report', label: 'Report an event', category: 'event' },
  { id: 'other', label: 'Something else', category: 'other' },
] as const satisfies readonly {
  id: string;
  label: string;
  category: SupportTicketCategory;
}[];

export type TopicId = (typeof TOPICS)[number]['id'];

export function isTopicId(value: string | undefined): value is TopicId {
  return TOPICS.some((topic) => topic.id === value);
}

export const URGENCY: readonly { value: SupportTicketPriority; label: string }[] = [
  { value: 'low', label: 'Not urgent' },
  { value: 'medium', label: 'Normal' },
  { value: 'high', label: 'Soon, please' },
  { value: 'urgent', label: 'Right now' },
];

/** One booking a guest can write about. */
export interface Night {
  readonly id: string;
  readonly title: string;
  readonly label: string;
  readonly reference: string | null;
}

/** One line per booking, latest night first. */
export function nightsOf(tickets: readonly ManagedTicket[]): Night[] {
  const byOrder = new Map(tickets.map((ticket) => [ticket.orderId, ticket]));
  const time = (ticket: ManagedTicket) => Date.parse(ticket.startsAt ?? '') || 0;
  return [...byOrder.values()]
    .sort((a, b) => time(b) - time(a))
    .map((ticket) => ({
      id: ticket.orderId,
      title: ticket.eventTitle,
      label:
        ticket.startsAt && time(ticket)
          ? `${ticket.eventTitle}, ${formatShortDay(ticket.startsAt)}`
          : ticket.eventTitle,
      reference: ticket.bookingReference,
    }));
}

/** Longest texts the support contract accepts. */
export const MAX_REPLY_LENGTH = 5000;
const MAX_SUBJECT_LENGTH = 200;
const MAX_BOOKING_LENGTH = 300;
/** Leaves room for the booking line below the guest's own words. */
export const MAX_REQUEST_LENGTH = MAX_REPLY_LENGTH - MAX_BOOKING_LENGTH;
const MIN_REQUEST_LENGTH = 10;

export function requestProblem(text: string): string | null {
  const length = text.trim().length;
  if (length === 0) return 'Tell us what happened first.';
  return length < MIN_REQUEST_LENGTH ? 'Tell us a little more, so we can help.' : null;
}

/** The support contract has no field for a booking, so the night goes in the words themselves. */
export function requestOf(input: {
  readonly topic: TopicId;
  readonly text: string;
  readonly priority: SupportTicketPriority;
  readonly night: Night | undefined;
  readonly subject?: string | undefined;
}): SubmitSupportTicketInput {
  const topic = TOPICS.find((item) => item.id === input.topic) ?? TOPICS[0];
  const { night } = input;
  const subject = input.subject ?? (night ? `${topic.label}, ${night.title}` : topic.label);
  const booking = night
    ? `\n\nBooking: ${[night.label, night.reference].filter(Boolean).join(', ')}`.slice(
        0,
        MAX_BOOKING_LENGTH,
      )
    : '';
  return {
    subject: subject.slice(0, MAX_SUBJECT_LENGTH),
    description: `${input.text.trim()}${booking}`,
    category: topic.category,
    priority: input.priority,
  };
}

/** "10:04 PM", "Sun, 27 Dec, 10:04 PM", or nothing when the date can't be read. */
export function messageTime(value: string, now = Date.now()): string {
  const at = Date.parse(value);
  if (Number.isNaN(at)) return '';
  const day = formatShortDay(value);
  const clock = formatEventTime(value);
  return day === formatShortDay(new Date(now).toISOString()) && Math.abs(now - at) < 86_400_000
    ? clock
    : `${day}, ${clock}`;
}

function timeAgo(value: string, now: number): string {
  const minutes = Math.floor((now - Date.parse(value)) / 60_000);
  if (Number.isNaN(minutes)) return '';
  if (minutes < 1) return ' just now';
  const [amount, unit] =
    minutes < 60
      ? [minutes, 'minute']
      : minutes < 1440
        ? [Math.floor(minutes / 60), 'hour']
        : [Math.floor(minutes / 1440), 'day'];
  return amount > 30 && unit === 'day'
    ? `, ${formatShortDay(value)}`
    : ` ${String(amount)} ${unit}${amount === 1 ? '' : 's'} ago`;
}

export function isRequestOver(request: Pick<SupportTicketDto, 'status'>): boolean {
  return request.status === 'closed' || request.status === 'resolved';
}

/** Where a request stands, in a few words. */
export function requestStatus(request: SupportTicketDto, now = Date.now()): string {
  if (request.status === 'closed') return 'Closed';
  if (request.status === 'resolved') return 'Solved';
  const last = request.messages.at(-1);
  if (last?.senderRole === 'admin') return `We replied${timeAgo(last.createdAt, now)}`;
  if (request.status === 'waiting_on_customer') return 'Waiting for your reply';
  if (request.status === 'in_progress' || request.status === 'escalated') {
    return 'We’re looking into it';
  }
  return last
    ? `You replied${timeAgo(last.createdAt, now)}`
    : `Sent${timeAgo(request.createdAt, now)}`;
}

/**
 * The Help BFF lives on this app's origin (NOT the gateway): pointing the
 * client at `window.location.origin` keeps these calls same-origin so the
 * httpOnly session cookie is sent, then the BFF forwards it to the gateway.
 */
const helpClient = createApiClient({
  baseUrl: typeof window === 'undefined' ? '' : window.location.origin,
});

export const helpDataSource = {
  async list(): Promise<SupportTicketDto[]> {
    const page = await helpClient.get({
      path: '/api/help/tickets',
      schema: supportTicketListResponseSchema,
    });
    return page.items;
  },

  async detail(ticketId: string): Promise<SupportTicketDto> {
    return helpClient.get({
      path: `/api/help/tickets/${ticketId}`,
      schema: supportTicketDtoSchema,
    });
  },

  async submit(input: SubmitSupportTicketInput): Promise<SupportTicketDto> {
    return helpClient.post({
      path: '/api/help/tickets',
      body: submitSupportTicketSchema.parse(input),
      schema: supportTicketDtoSchema,
    });
  },

  async message(ticketId: string, content: string): Promise<SupportTicketDto> {
    return helpClient.post({
      path: `/api/help/tickets/${ticketId}/messages`,
      body: supportTicketMessageSchema.parse({ content }),
      schema: supportTicketDtoSchema,
    });
  },

  async nights(): Promise<Night[]> {
    const page = await helpClient.get({
      path: '/api/wallet/booking-tickets',
      schema: managedTicketListSchema,
    });
    return nightsOf(page.items);
  },
};
