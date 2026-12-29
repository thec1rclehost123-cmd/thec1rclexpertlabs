import { cookies } from 'next/headers';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { createApiClient, isApiClientError } from '@c1rcle/api-client';
import { opaqueIdSchema } from '@c1rcle/contracts';
import { socialGuestlistSchema } from '@c1rcle/contracts/guest-social';

import {
  EventMessage,
  EventMessageActions,
  messageActionClass,
  messageQuietActionClass,
} from '@/features/event-detail/components/EventMessage';
import { RetryButton } from '@/features/profile/components/RetryButton';
import { SocialGuestlistClient } from '@/features/social/SocialGuestlistClient';
import { requireGuestSession } from '@/lib/auth/require-session';
import { buildPrivateMetadata } from '@/lib/seo/metadata';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const metadata = buildPrivateMetadata(
  'Event guestlist',
  'Guest social visibility on C1RCLE.',
);
export default async function SocialGuestlistPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  if (!opaqueIdSchema.safeParse(eventId).success) notFound();
  await requireGuestSession(`/profile/events/${encodeURIComponent(eventId)}/guestlist`);
  let data;
  try {
    data = await createApiClient().get({
      path: `/api/v2/social/events/${encodeURIComponent(eventId)}/guestlist`,
      schema: socialGuestlistSchema,
      headers: { cookie: (await cookies()).toString() },
    });
  } catch (error) {
    const disabled = isApiClientError(error) && error.status === 404;
    return (
      <EventMessage
        title={disabled ? 'No list for this night' : 'We couldn’t open this list'}
        text={
          disabled
            ? 'This night isn’t sharing who’s going.'
            : 'You need a verified account that’s fully set up. If yours is, try again in a moment.'
        }
      >
        <EventMessageActions>
          {disabled ? null : <RetryButton className={messageActionClass} />}
          <Link href="/explore" className={disabled ? messageActionClass : messageQuietActionClass}>
            Browse events
          </Link>
        </EventMessageActions>
      </EventMessage>
    );
  }
  return <SocialGuestlistClient initial={data} />;
}
