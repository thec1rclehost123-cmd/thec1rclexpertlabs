'use client';

import { useCallback, useEffect, useState } from 'react';

import { useSession } from '@c1rcle/auth';
import {
  entitlementsListResponseSchema,
  managedTicketListSchema,
  managedTicketSchema,
  eventCoverWalletResponseSchema,
  eventDtoSchema,
  ordersListResponseSchema,
  venueDtoSchema,
} from '@c1rcle/contracts';

import ui from '@/components/ui/ui.module.css';
import { apiClient } from '@/lib/api/client';
import { bffClient } from '@/lib/bff/bff-client';

import { TicketsGuestView } from '../../features/tickets/components/TicketsGuestView';
import { UserTicketsView } from '../../features/tickets/components/UserTicketsView';
import { WalletLoading } from '../../features/tickets/components/WalletFrame';
import { WalletMessage } from '../../features/tickets/components/WalletMessage';
import { toTicketWalletData } from '../../features/tickets/wallet-mapping';

import type { TicketWalletData } from '../../features/tickets/types/tickets.types';
import type { ManagedTicket } from '@c1rcle/contracts';

async function loadPurchasedTickets(): Promise<ManagedTicket[]> {
  const items: ManagedTicket[] = [];
  const seen = new Set<string>();
  let cursor: string | null = null;
  do {
    const page: { items: ManagedTicket[]; nextCursor: string | null; total: number } =
      await bffClient.get({
        path: '/api/wallet/booking-tickets',
        query: cursor ? { cursor } : {},
        schema: managedTicketListSchema,
        timeoutMs: 15_000,
        retries: 0,
      });
    items.push(...page.items);
    cursor = page.nextCursor;
    if (cursor && seen.has(cursor)) throw new Error('Booking pagination did not advance');
    if (cursor) seen.add(cursor);
  } while (cursor);
  return items;
}

const WALLET_READ_TIMEOUT_MS = 15_000;
const WALLET_ENRICHMENT_TIMEOUT_MS = 10_000;

type WalletState =
  | { kind: 'loading' }
  | { kind: 'ready'; wallet: TicketWalletData; stale: boolean }
  | { kind: 'error'; offline: boolean };

/**
 * Authenticated guests see their real wallet: entitlements from the BFF
 * (`GET /api/wallet/tickets`, session-cookie authenticated) mapped to cards
 * with public event/venue reads. Logged-out visitors get an authentication
 * prompt. A failed wallet read is distinct from a legitimately empty wallet, and
 * reading again after a change happens quietly, with the open order left open.
 */
export function TicketsClient() {
  const { isAuthenticated, isLoading: isSessionLoading, user } = useSession();
  if (isSessionLoading) return <WalletLoading label="Checking your login" />;
  if (!isAuthenticated) return <TicketsGuestView />;
  // Keyed by guest, so one person's tickets can never stay on screen for the next.
  return <GuestWallet key={user?.id ?? 'guest'} />;
}

function GuestWallet() {
  const [walletState, setWalletState] = useState<WalletState>({ kind: 'loading' });
  const [loadAttempt, setLoadAttempt] = useState(0);
  const retry = useCallback(() => {
    setWalletState((current) => (current.kind === 'error' ? { kind: 'loading' } : current));
    setLoadAttempt((attempt) => attempt + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve()
      .then(() =>
        Promise.all([
          bffClient.get({
            path: '/api/wallet/tickets',
            query: { limit: 50 },
            schema: entitlementsListResponseSchema,
            timeoutMs: WALLET_READ_TIMEOUT_MS,
            retries: 0,
          }),
          bffClient.get({
            path: '/api/wallet/event-covers',
            schema: eventCoverWalletResponseSchema,
            timeoutMs: WALLET_READ_TIMEOUT_MS,
            retries: 0,
          }),
          loadPurchasedTickets(),
          bffClient.get({
            path: '/api/wallet/orders',
            query: { limit: 50 },
            schema: ordersListResponseSchema,
            timeoutMs: WALLET_READ_TIMEOUT_MS,
            retries: 0,
          }),
        ]),
      )
      .then(async ([tickets, eventCovers, purchasedTickets, orders]) => {
        const managedTickets = [...purchasedTickets];
        const known = new Set(managedTickets.map((ticket) => ticket.id));
        const received = tickets.items.filter((ticket) => !known.has(ticket.id));
        for (let index = 0; index < received.length; index += 6) {
          managedTickets.push(
            ...(await Promise.all(
              received.slice(index, index + 6).map((ticket) =>
                bffClient.get({
                  path: `/api/tickets/${encodeURIComponent(ticket.id)}/management`,
                  schema: managedTicketSchema,
                  timeoutMs: WALLET_READ_TIMEOUT_MS,
                  retries: 0,
                }),
              ),
            )),
          );
        }
        return toTicketWalletData(
          tickets.items,
          async (eventId) => {
            const event = await apiClient
              .get({
                path: `/api/v2/public/events/${encodeURIComponent(eventId)}`,
                schema: eventDtoSchema,
                timeoutMs: WALLET_ENRICHMENT_TIMEOUT_MS,
                retries: 0,
              })
              .catch(() => null);
            if (!event) return null;
            const venue = event.venueId
              ? await apiClient
                  .get({
                    path: `/api/v2/public/venues/by-id/${event.venueId}`,
                    schema: venueDtoSchema,
                    timeoutMs: WALLET_ENRICHMENT_TIMEOUT_MS,
                    retries: 0,
                  })
                  .catch(() => null)
              : null;
            return { event, venue };
          },
          new Date(),
          orders.items,
          eventCovers,
          managedTickets,
        );
      })
      .then((data) => {
        if (!cancelled) setWalletState({ kind: 'ready', wallet: data, stale: false });
      })
      .catch(() => {
        if (cancelled) return;
        // Tickets already on screen stay there: a guest at the door must not lose them to a bad signal.
        setWalletState((current) =>
          current.kind === 'ready'
            ? { ...current, stale: true }
            : { kind: 'error', offline: !navigator.onLine },
        );
      });
    return () => {
      cancelled = true;
    };
  }, [loadAttempt]);

  const missing =
    walletState.kind === 'error' || (walletState.kind === 'ready' && walletState.stale);
  useEffect(() => {
    if (!missing) return;
    window.addEventListener('online', retry);
    return () => {
      window.removeEventListener('online', retry);
    };
  }, [missing, retry]);

  if (walletState.kind === 'loading') return <WalletLoading label="Loading your tickets" />;
  if (walletState.kind === 'error')
    return (
      <WalletMessage
        role="alert"
        title={walletState.offline ? 'You’re offline' : 'Your tickets didn’t load'}
        text={
          walletState.offline
            ? 'Your tickets are safe. Check your connection, then try again.'
            : 'They’re safe. This is a problem on our side, so try again in a moment.'
        }
      >
        <button type="button" onClick={retry} className={ui['pill']}>
          Try again
        </button>
      </WalletMessage>
    );
  return (
    <UserTicketsView wallet={walletState.wallet} stale={walletState.stale} onRefresh={retry} />
  );
}
