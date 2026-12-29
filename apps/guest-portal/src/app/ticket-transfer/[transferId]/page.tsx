import { notFound } from 'next/navigation';

import { TicketTransferClaimClient } from '@/features/tickets/components/TicketTransferClaimClient';

import type { Metadata } from 'next';

interface TicketTransferPageProps {
  params: Promise<{ transferId: string }>;
}

export const metadata: Metadata = {
  title: 'Ticket invitation | THE C1RCLE',
  robots: { index: false, follow: false, noarchive: true },
};

export default async function TicketTransferPage({ params }: TicketTransferPageProps) {
  const { transferId } = await params;
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]{2,127}$/.test(transferId)) notFound();

  return <TicketTransferClaimClient transferId={transferId} />;
}
