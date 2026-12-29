import Link from 'next/link';

import { createApiClient } from '@c1rcle/api-client';
import { socialEventPolicySchema } from '@c1rcle/contracts/guest-social';

import styles from '@/features/event-detail/components/EventDetailView.module.css';
import { EventIcon } from '@/features/event-detail/components/EventIcon';

/** Public event metadata only: never reads attendee identities or counts. */
export async function SocialEventEntry({ eventId }: { eventId: string }) {
  const policy = await createApiClient()
    .get({
      path: `/api/v2/public/events/${encodeURIComponent(eventId)}/social-policy`,
      schema: socialEventPolicySchema,
    })
    .catch(() => null);
  if (!policy?.enabled) return null;
  return (
    <Link
      href={`/profile/events/${encodeURIComponent(eventId)}/guestlist`}
      className={styles['going']}
    >
      <span className={styles['pillRow']}>
        <EventIcon name="people" />
        <span className="text-[17px] font-semibold">See who’s going</span>
      </span>
    </Link>
  );
}
