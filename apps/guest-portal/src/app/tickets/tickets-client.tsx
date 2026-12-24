'use client';

import React from 'react';

import { UserTicketsView } from '../../features/tickets/components/UserTicketsView';

import type { TicketWalletData } from '../../features/tickets/types/tickets.types';

/** `page.tsx` redirects signed-out visitors to login, so this only renders for a signed-in guest. */
export function TicketsClient({ wallet }: { readonly wallet: TicketWalletData }) {
  return (
    <div className="relative min-h-screen w-full flex flex-col justify-between">
      <UserTicketsView wallet={wallet} />
    </div>
  );
}
