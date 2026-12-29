import Link from 'next/link';

import ui from '@/components/ui/ui.module.css';

import { WalletMessage } from './WalletMessage';

const AFTER = encodeURIComponent('/tickets');

export function TicketsGuestView() {
  return (
    <WalletMessage
      title="Log in to see your tickets"
      text="Every event you book is kept here, ready to scan at the door."
    >
      <Link href={`/login?next=${AFTER}`} className={ui['pill']}>
        Log in
      </Link>
      <Link href={`/signup?next=${AFTER}`} className={ui['grey']}>
        Sign up
      </Link>
    </WalletMessage>
  );
}
