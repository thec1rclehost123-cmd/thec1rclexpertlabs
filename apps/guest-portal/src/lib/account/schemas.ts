import { z } from 'zod';

/** The parts of the signed-in guest's `/api/v2` responses these pages use. */
export const managedTicketSchema = z.object({
  id: z.string(),
  orderId: z.string(),
  eventId: z.string(),
  tierId: z.string(),
  tierName: z.string(),
  ownership: z.enum(['you', 'unassigned', 'transferred']),
  status: z.enum(['processing', 'active', 'used', 'cancelled', 'refund_pending', 'refunded']),
  eventTitle: z.string(),
  eventSlug: z.string().nullable(),
  startsAt: z.string().nullable(),
  endsAt: z.string().nullable(),
  posterUrl: z.string().nullable(),
  bookingReference: z.string().nullable(),
  venueName: z.string().nullable(),
  venueCity: z.string().nullable(),
});

export const managedTicketListSchema = z.object({
  items: z.array(managedTicketSchema),
  nextCursor: z.string().nullable(),
});

export const heldTicketListSchema = z.object({ items: z.array(z.object({ id: z.string() })) });

export const profileDetailsSchema = z.object({
  displayName: z.string(),
  city: z.string(),
  instagram: z.string(),
  gender: z.string().nullable(),
  phoneNumber: z.string().nullable(),
  memberSince: z.string().nullable(),
});

export type ManagedTicket = z.infer<typeof managedTicketSchema>;
export type ProfileDetails = z.infer<typeof profileDetailsSchema>;
