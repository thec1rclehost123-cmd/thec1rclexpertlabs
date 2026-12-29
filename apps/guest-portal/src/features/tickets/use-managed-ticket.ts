'use client';

import { useCallback, useEffect, useState } from 'react';

import { managedTicketSchema } from '@c1rcle/contracts';

import { bffClient } from '@/lib/bff/bff-client';

import type { UserTicketItem } from './types/tickets.types';
import type { ManagedTicket } from '@c1rcle/contracts';

export type ReadState = 'loading' | 'ready' | 'failed';

/**
 * Reads who holds a pass and what they may do with it, fresh each time a pass is opened. Until
 * that read is `ready`, nothing may show an entry code or write, whatever the wallet said earlier.
 */
export function useManagedTicket(ticket: UserTicketItem): {
  management: ManagedTicket | null;
  readState: ReadState;
  reload: () => void;
} {
  const [read, setRead] = useState<{
    id: string;
    management: ManagedTicket | null;
    readState: ReadState;
  } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const ticketId = ticket.id;

  useEffect(() => {
    let cancelled = false;
    void bffClient
      .get({
        path: `/api/tickets/${encodeURIComponent(ticketId)}/management`,
        schema: managedTicketSchema,
        retries: 0,
        timeoutMs: 15000,
      })
      .then((management) => {
        if (!cancelled) setRead({ id: ticketId, management, readState: 'ready' });
      })
      .catch(() => {
        if (!cancelled) setRead({ id: ticketId, management: null, readState: 'failed' });
      });
    return () => {
      cancelled = true;
    };
  }, [ticketId, attempt]);

  const reload = useCallback(() => {
    setRead((current) => (current ? { ...current, readState: 'loading' } : current));
    setAttempt((value) => value + 1);
  }, []);

  const current = read?.id === ticketId ? read : null;
  return {
    management: current?.management ?? ticket.management ?? null,
    readState: current?.readState ?? 'loading',
    reload,
  };
}
