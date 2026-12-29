import { requireGuestSession } from '@/lib/auth/require-session';
import { buildPrivateMetadata } from '@/lib/seo/metadata';

import { HelpClient } from './help-client';
import { isTopicId } from './help-requests';

import type { Metadata } from 'next';

export const metadata: Metadata = buildPrivateMetadata(
  'Help',
  'Contact the C1RCLE support team about your account, events and tickets.',
);

export const dynamic = 'force-dynamic';
export const revalidate = 0;

type Param = string | string[] | undefined;
const one = (value: Param) => (Array.isArray(value) ? value[0] : value);

export default async function HelpPage({
  searchParams,
}: {
  readonly searchParams?: Promise<{ request?: Param; topic?: Param; booking?: Param }>;
} = {}) {
  const params = await searchParams;
  const request = one(params?.request) === 'account-deletion' ? 'account-deletion' : null;
  const topicParam = one(params?.topic);
  const topic = isTopicId(topicParam) ? topicParam : undefined;
  const bookingParam = one(params?.booking);
  const booking = bookingParam && /^[\w -]{1,64}$/.test(bookingParam) ? bookingParam : null;

  // Keep what they came for when they have to log in first.
  const query = new URLSearchParams();
  if (request) query.set('request', request);
  if (topic) query.set('topic', topic);
  if (booking) query.set('booking', booking);
  await requireGuestSession(query.size > 0 ? `/help?${query.toString()}` : '/help');

  return <HelpClient requestType={request} topic={topic} booking={booking} />;
}
