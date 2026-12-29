import type { OrderDto } from '@c1rcle/contracts';

export interface OrderStatusPresentation {
  heading: string;
  /** One or two short sentences under the heading. */
  text: string;
  label: string;
  amountLabel: string;
  ticketAccess: boolean;
  tone: 'success' | 'warning' | 'danger' | 'neutral';
  /** What the page offers first. */
  next: 'tickets' | 'check' | 'choose-again' | 'explore';
}

const ORDER_STATUS_PRESENTATION: Record<OrderDto['status'], OrderStatusPresentation> = {
  pending: {
    heading: 'Your booking isn’t finished',
    text: 'We haven’t had a payment for it yet, so nothing is booked.',
    label: 'Not finished',
    amountLabel: 'Amount due',
    ticketAccess: false,
    tone: 'neutral',
    next: 'choose-again',
  },
  awaiting_payment: {
    heading: 'Still checking your payment',
    text: 'It isn’t confirmed yet. Please don’t pay again. If it went through, your ticket will be in Tickets in a few minutes.',
    label: 'Checking',
    amountLabel: 'Amount pending',
    ticketAccess: false,
    tone: 'warning',
    next: 'check',
  },
  paid: {
    heading: 'You’re going',
    text: '',
    label: 'Confirmed',
    amountLabel: 'Total paid',
    ticketAccess: true,
    tone: 'success',
    next: 'tickets',
  },
  expired: {
    heading: 'Your time to pay ran out',
    text: 'We held these tickets for a few minutes, then let them go. Nothing is booked.',
    label: 'Expired',
    amountLabel: 'Order total',
    ticketAccess: false,
    tone: 'neutral',
    next: 'choose-again',
  },
  cancelled: {
    heading: 'This booking is cancelled',
    text: 'These tickets don’t work any more. Contact support if you need help.',
    label: 'Cancelled',
    amountLabel: 'Order total',
    ticketAccess: false,
    tone: 'neutral',
    next: 'explore',
  },
  failed: {
    heading: 'Payment didn’t go through',
    text: 'Nothing is booked. If money left your account, your bank will send it back.',
    label: 'Failed',
    amountLabel: 'Attempted total',
    ticketAccess: false,
    tone: 'danger',
    next: 'choose-again',
  },
  refund_requested: {
    heading: 'Your refund is being checked',
    text: 'We have the request, but the refund isn’t done yet.',
    label: 'Refund pending',
    amountLabel: 'Original total',
    ticketAccess: false,
    tone: 'warning',
    next: 'check',
  },
  refunded: {
    heading: 'This booking was refunded',
    text: 'These tickets don’t work any more.',
    label: 'Refunded',
    amountLabel: 'Original total',
    ticketAccess: false,
    tone: 'neutral',
    next: 'explore',
  },
};

export function getOrderStatusPresentation(
  status: OrderDto['status'],
  fulfillmentState?: OrderDto['fulfillmentState'],
  admissionRefundState?: OrderDto['admissionRefundState'],
): OrderStatusPresentation {
  if (status === 'paid' && admissionRefundState === 'all')
    return {
      heading: 'Your tickets were refunded',
      text: 'They don’t work any more.',
      label: 'Tickets refunded',
      amountLabel: 'Original total paid',
      ticketAccess: false,
      tone: 'neutral',
      next: 'explore',
    };
  if (status === 'paid' && fulfillmentState === 'pending')
    return {
      heading: 'Getting your ticket ready',
      text: 'We have your booking. Your QR code will be in Tickets as soon as it’s ready.',
      label: 'Processing',
      amountLabel: 'Total paid',
      ticketAccess: false,
      tone: 'warning',
      next: 'check',
    };
  if (status === 'paid' && admissionRefundState === 'partial')
    return {
      heading: 'Some tickets were refunded',
      text: 'Those don’t work any more. The others still do, and they’re in Tickets.',
      label: 'Partly refunded',
      amountLabel: 'Original total paid',
      ticketAccess: true,
      tone: 'warning',
      next: 'tickets',
    };
  return ORDER_STATUS_PRESENTATION[status];
}
