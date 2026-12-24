import { notFound } from 'next/navigation';

import { PrivateDataUnavailable } from '@/components/private/PrivateDataUnavailable';
import { ConfirmationView } from '@/features/booking/components/ConfirmationView';
import { buildPreviewConfirmation } from '@/features/booking/preview-confirmation';
import { requireGuestSession } from '@/lib/auth/require-session';
import { getCatalogBookingEvent } from '@/lib/catalog/catalog-data';
import { buildPrivateMetadata } from '@/lib/seo/metadata';
import { isProductionSeo } from '@/lib/seo/site';

import type { Metadata } from 'next';

interface ConfirmationPageProps {
  params: Promise<{ id: string }>;
}

export const dynamicParams = true;
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const metadata: Metadata = buildPrivateMetadata(
  'Booking Confirmation',
  'View your booking confirmation.',
);

export default async function ConfirmationPage({ params }: ConfirmationPageProps) {
  const { id } = await params;
  await requireGuestSession(`/confirmation/${encodeURIComponent(id)}`);
  if (isProductionSeo()) return <PrivateDataUnavailable title="Confirmation unavailable" />;
  const orderId = decodeURIComponent(id);
  if (!orderId.startsWith('preview-')) notFound();
  const event = await getCatalogBookingEvent(orderId.slice('preview-'.length));
  if (event === null) notFound();

  return <ConfirmationView confirmation={buildPreviewConfirmation(event)} event={event} />;
}
