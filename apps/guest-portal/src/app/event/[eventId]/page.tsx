import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache, Suspense } from 'react';

import { createApiClient, isApiClientError } from '@c1rcle/api-client';
import { eventPublicDetailDtoSchema, publicTicketTierListResponseSchema } from '@c1rcle/contracts';

import { toBookingEventFromPublicDetail } from '@/features/booking/booking-mapping';
import { EventDetailView } from '@/features/event-detail/components/EventDetailView';
import {
  EventMessage,
  EventMessageActions,
  messageActionClass,
  messageQuietActionClass,
} from '@/features/event-detail/components/EventMessage';
import { PrivateTierUnlockClient } from '@/features/event-detail/components/PrivateTierUnlockClient';
import { PromoterClickTracker } from '@/features/event-detail/components/PromoterClickTracker';
import { toEventDetailFixture } from '@/features/event-detail/event-detail-mapping';
import { loadExploreEvents } from '@/features/explore/explore-data';
import { SaveEventControl } from '@/features/saved-events/SaveEventControl';
import { SocialEventEntry } from '@/features/social/SocialEventEntry';
import { buildPublicMetadata } from '@/lib/seo/metadata';

import type { BookingEventFixture } from '@/features/booking/types/booking.types';
import type { EventDetailFixture } from '@/features/event-detail/types/event-detail.types';
import type { EventPublicDetailDto, PublicTicketTierListResponse } from '@c1rcle/contracts';
import type { Metadata } from 'next';

export const revalidate = 0;

interface EventDetailPageProps {
  params: Promise<{ eventId: string }>;
  searchParams?: Promise<{ ref?: string | string[] }>;
}

type EventDetailResult =
  | { kind: 'ready'; event: EventDetailFixture; checkoutEvent: BookingEventFixture }
  | { kind: 'private' }
  | { kind: 'not-found' }
  | { kind: 'unavailable' };

/** Public relationships and tiers are resolved by authoritative backend projections. */
const getEventDetail = cache(async (eventId: string): Promise<EventDetailResult> => {
  const client = createApiClient({ maxRetries: 0, timeoutMs: 5_000 });
  const encoded = encodeURIComponent(eventId);
  let event: EventPublicDetailDto;
  try {
    event = await client.get({
      path: `/api/v2/public/events/${encoded}`,
      schema: eventPublicDetailDtoSchema,
    });
  } catch (error) {
    return isApiClientError(error) && error.status === 404
      ? { kind: 'private' }
      : { kind: 'unavailable' };
  }

  let tiers: PublicTicketTierListResponse;
  try {
    tiers = await client.get({
      path: `/api/v2/public/events/${encoded}/tiers`,
      schema: publicTicketTierListResponseSchema,
    });
  } catch (error) {
    if (!(isApiClientError(error) && error.code === 'event_not_on_sale'))
      return { kind: 'unavailable' };
    tiers = { items: [] };
  }

  return {
    kind: 'ready',
    event: toEventDetailFixture(event, tiers.items),
    checkoutEvent: toBookingEventFromPublicDetail(event, tiers.items),
  };
});

export async function generateMetadata({ params }: EventDetailPageProps): Promise<Metadata> {
  const { eventId } = await params;
  const result = await getEventDetail(decodeURIComponent(eventId));
  if (result.kind === 'not-found') notFound();
  if (result.kind === 'private') {
    return {
      title: 'Private event access | THE C1RCLE',
      description: 'Enter an event access code or invitation to continue.',
      robots: { index: false, follow: false, noarchive: true },
    };
  }
  if (result.kind === 'unavailable') {
    return {
      title: 'Event temporarily unavailable | THE C1RCLE',
      description: 'Current event details could not be loaded.',
      robots: { index: false, follow: false },
    };
  }
  const { event } = result;
  return buildPublicMetadata({
    path: `/event/${encodeURIComponent(event.slug)}`,
    title: event.title,
    description: event.summary,
    image: event.image,
  });
}

export default async function EventDetailPage({ params, searchParams }: EventDetailPageProps) {
  const { eventId } = await params;
  const eventSlug = decodeURIComponent(eventId);
  // Asked for now, but never waited for: a slow list must not hold up the night itself.
  const discovery = loadExploreEvents().catch(() => []);
  const result = await getEventDetail(eventSlug);
  if (result.kind === 'not-found') notFound();
  if (result.kind === 'private') {
    return <PrivateTierUnlockClient standalone eventId={eventSlug} accentTone="orange" />;
  }
  if (result.kind === 'unavailable') {
    return (
      <EventMessage
        title="We can’t show this night right now"
        text="It’s on our side, not yours. Try again in a moment."
      >
        <EventMessageActions>
          {/* A full page load asks the server again instead of reusing this answer. */}
          <a href={`/event/${encodeURIComponent(eventSlug)}`} className={messageActionClass}>
            Try again
          </a>
          <Link href="/explore" className={messageQuietActionClass}>
            Browse events
          </Link>
        </EventMessageActions>
      </EventMessage>
    );
  }
  const recommendations = discovery.then((events) =>
    events.filter((event) => event.id !== result.event.id).slice(0, 8),
  );
  const query = (await searchParams) ?? {};
  const referralCode = typeof query.ref === 'string' ? query.ref : undefined;
  return (
    <>
      <PromoterClickTracker
        eventSlug={result.event.slug}
        {...(referralCode ? { code: referralCode } : {})}
      />
      <EventDetailView
        event={result.event}
        checkoutEvent={result.checkoutEvent}
        saveAction={
          <SaveEventControl
            key={result.event.id}
            eventId={result.event.id}
            slug={result.event.slug}
          />
        }
        saveCta={
          <SaveEventControl
            key={result.event.id}
            variant="main"
            eventId={result.event.id}
            slug={result.event.slug}
          />
        }
        peopleAction={
          <Suspense fallback={null}>
            <SocialEventEntry eventId={result.event.id} />
          </Suspense>
        }
        recommendations={recommendations}
        {...(referralCode ? { referralCode } : {})}
      />
    </>
  );
}
