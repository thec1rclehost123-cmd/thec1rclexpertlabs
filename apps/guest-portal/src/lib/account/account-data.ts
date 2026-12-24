import 'server-only';

import { cookies } from 'next/headers';

import { createApiClient } from '@c1rcle/api-client';

import { withGatewaySessionCookieName } from '@/lib/bff/gateway-proxy';

import { toProfileEventLists, toProfileIdentity, toTicketWallet } from './mappers';
import {
  heldTicketListSchema,
  managedTicketListSchema,
  managedTicketSchema,
  profileDetailsSchema,
} from './schemas';

import type { ManagedTicket } from './schemas';
import type { ProfileFixture } from '@/features/profile/types/profile.types';
import type { TicketWalletData } from '@/features/tickets/types/tickets.types';
import type { User } from '@c1rcle/contracts';
import type { z } from 'zod';

/**
 * The signed-in guest's own data. The API decides whose data it is from the
 * forwarded session cookie; no user id is ever sent. Call after
 * `requireGuestSession`. A failure throws, so the route's error screen shows.
 */
const PAGE_SIZE = 100;
const MAX_PAGES = 5;

async function read<T>(path: string, schema: z.ZodType<T>, query = {}): Promise<T> {
  const cookie = withGatewaySessionCookieName((await cookies()).toString()) ?? '';
  return createApiClient({ maxRetries: 1, timeoutMs: 8_000 }).get({
    path: `/api/v2${path}`,
    query,
    schema,
    headers: { cookie },
  });
}

/** Everything the guest booked, plus passes other guests transferred to them. */
async function readTickets(): Promise<ManagedTicket[]> {
  const booked: ManagedTicket[] = [];
  const heldPromise = read('/wallet/tickets', heldTicketListSchema, { limit: PAGE_SIZE });
  let cursor: string | null = null;
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const result: z.infer<typeof managedTicketListSchema> = await read(
      '/wallet/booking-tickets',
      managedTicketListSchema,
      { limit: PAGE_SIZE, ...(cursor === null ? {} : { cursor }) },
    );
    booked.push(...result.items);
    cursor = result.nextCursor;
    if (cursor === null) break;
  }
  const known = new Set(booked.map((ticket) => ticket.id));
  const held = await heldPromise;
  const received = await Promise.all(
    held.items
      .filter((ticket) => !known.has(ticket.id))
      .map((ticket) =>
        read(`/tickets/${encodeURIComponent(ticket.id)}/management`, managedTicketSchema),
      ),
  );
  return [...booked, ...received];
}

export async function getTicketWallet(): Promise<TicketWalletData> {
  return toTicketWallet(await readTickets());
}

export async function getProfile(user: User): Promise<ProfileFixture> {
  const [details, tickets] = await Promise.all([
    read('/profile/details', profileDetailsSchema),
    readTickets(),
  ]);
  return { identity: toProfileIdentity(user, details), ...toProfileEventLists(tickets) };
}
