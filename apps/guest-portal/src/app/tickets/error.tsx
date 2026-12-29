'use client';

import ui from '@/components/ui/ui.module.css';
import { WalletMessage } from '@/features/tickets/components/WalletMessage';

export default function TicketsError({ reset }: { readonly reset: () => void }) {
  return (
    <WalletMessage
      role="alert"
      title="Something went wrong"
      text="Your tickets are safe. This page had a problem, so try again."
    >
      <button type="button" onClick={reset} className={ui['pill']}>
        Try again
      </button>
    </WalletMessage>
  );
}
