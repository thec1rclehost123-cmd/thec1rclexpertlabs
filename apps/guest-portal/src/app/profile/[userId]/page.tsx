import { cookies } from 'next/headers';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { createApiClient, isApiClientError } from '@c1rcle/api-client';
import { opaqueIdSchema } from '@c1rcle/contracts';
import { socialGuestProfileSchema } from '@c1rcle/contracts/guest-social';

import {
  EventMessage,
  EventMessageActions,
  messageActionClass,
  messageQuietActionClass,
} from '@/features/event-detail/components/EventMessage';
import { RetryButton } from '@/features/profile/components/RetryButton';
import { SocialProfileView } from '@/features/social/SocialProfileView';
import { requireGuestSession } from '@/lib/auth/require-session';
import { buildPrivateMetadata } from '@/lib/seo/metadata';

import type { Metadata } from 'next';

interface Props {
  params: Promise<{ userId: string }>;
}
export const dynamic = 'force-dynamic';
export const revalidate = 0;
/** Never publish a person's name/photo in link previews or search metadata. */
export function generateMetadata(): Metadata {
  return buildPrivateMetadata('Guest profile', 'Guest social profile on C1RCLE.');
}
export default async function PublicProfilePage({ params }: Props) {
  const { userId } = await params;
  if (!opaqueIdSchema.safeParse(userId).success) notFound();
  const session = await requireGuestSession(`/profile/${encodeURIComponent(userId)}`);
  let profile;
  try {
    profile = await createApiClient().get({
      path: `/api/v2/social/profiles/${encodeURIComponent(userId)}`,
      schema: socialGuestProfileSchema,
      headers: { cookie: (await cookies()).toString() },
    });
  } catch (error) {
    if (isApiClientError(error) && error.status === 404) notFound();
    return (
      <EventMessage
        title="We couldn’t open this profile"
        text="You need a verified account that’s fully set up. If yours is, try again in a moment."
      >
        <EventMessageActions>
          <RetryButton className={messageActionClass} />
          <Link href="/profile" className={messageQuietActionClass}>
            Your profile
          </Link>
        </EventMessageActions>
      </EventMessage>
    );
  }
  return <SocialProfileView profile={profile} isSelf={session.user.id === userId} />;
}
