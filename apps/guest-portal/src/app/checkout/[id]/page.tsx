import { notFound, redirect } from 'next/navigation';

import { PrivateDataUnavailable } from '@/components/private/PrivateDataUnavailable';
import { CheckoutView } from '@/features/booking/components/CheckoutView';
import { requireGuestSession } from '@/lib/auth/require-session';
import { getCatalogBookingEvent, getCatalogEvent } from '@/lib/catalog/catalog-data';
import { buildPrivateMetadata } from '@/lib/seo/metadata';
import { isProductionSeo } from '@/lib/seo/site';

import type { Metadata } from 'next';

interface CheckoutPageProps {
  params: Promise<{ id: string }>;
}

export const dynamicParams = true;
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function generateMetadata({ params }: CheckoutPageProps): Promise<Metadata> {
  if (isProductionSeo()) {
    return buildPrivateMetadata('Checkout', 'Complete your event booking securely.');
  }

  const { id } = await params;
  const event = await getCatalogEvent(decodeURIComponent(id));

  return buildPrivateMetadata(
    event ? 'Checkout' : 'Checkout unavailable',
    event ? 'Complete your event booking securely.' : 'This checkout is unavailable.',
  );
}

export default async function CheckoutPage({ params }: CheckoutPageProps) {
  const { id } = await params;
  await requireGuestSession(`/checkout/${encodeURIComponent(id)}`, { requirePhone: true });
  if (isProductionSeo()) return <PrivateDataUnavailable title="Checkout unavailable" />;
  const slug = decodeURIComponent(id);
  if ((await getCatalogEvent(slug)) === null) notFound();
  const event = await getCatalogBookingEvent(slug);
  // Past, paused and sold-out events are not bookable; the event page explains why.
  if (event === null) redirect(`/event/${encodeURIComponent(slug)}`);

  return <CheckoutView event={event} />;
}
