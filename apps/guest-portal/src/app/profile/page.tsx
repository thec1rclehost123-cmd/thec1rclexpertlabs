import { cookies } from 'next/headers';

import { createApiClient, isApiClientError } from '@c1rcle/api-client';
import { withGatewaySessionCookieName } from '@c1rcle/auth/gateway-session-cookie';
import {
  entitlementsListResponseSchema,
  eventPublicDetailDtoSchema,
  guestProfileDtoSchema,
  ordersListResponseSchema,
} from '@c1rcle/contracts';
import { savedEventPageSchema } from '@c1rcle/contracts/saved-events';

import { getOrderStatusPresentation } from '@/features/booking/status-presentation';
import { FALLBACK_IMAGE } from '@/features/event-detail/event-detail-mapping';
import { AccountPage } from '@/features/profile/components/AccountPage';
import styles from '@/features/profile/components/Profile.module.css';
import { ProfileEvents } from '@/features/profile/components/ProfileEvents';
import { ProfileHeader } from '@/features/profile/components/ProfileHeader';
import { ProfileOverview } from '@/features/profile/components/ProfileOverview';
import { ProfileSettings } from '@/features/profile/components/ProfileSettings';
import { nextNight } from '@/features/profile/next-night';
import { loadSavedCards } from '@/features/saved-events/load-saved-cards';
import { isMobileOnlyAccount } from '@/lib/auth/mobile-account';
import { requireGuestSession } from '@/lib/auth/require-session';
import { buildPrivateMetadata } from '@/lib/seo/metadata';

import type {
  ProfileEventFilter,
  ProfileFixture,
  ProfileIdentity,
  ProfileSection,
  ProfileSettingsSection,
} from '@/features/profile/types/profile.types';
import type { EntitlementsListResponse, OrdersListResponse } from '@c1rcle/contracts';
import type { Metadata } from 'next';

export const metadata: Metadata = buildPrivateMetadata(
  'Profile',
  'View your C1RCLE profile, events, and account settings.',
);

export const dynamic = 'force-dynamic';
export const revalidate = 0;

interface ProfilePageProps {
  searchParams?: Promise<{
    filter?: string | string[];
    section?: string | string[];
    view?: string | string[];
  }>;
}

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function resolveProfileSection(value: string | undefined): ProfileSection {
  return value === 'events' || value === 'settings' ? value : 'overview';
}

function resolveEventFilter(value: string | undefined): ProfileEventFilter {
  return value === 'attended' ? 'attended' : 'upcoming';
}

function resolveSettingsSection(value: string | undefined): ProfileSettingsSection {
  return value === 'account' || value === 'social' ? value : 'personal';
}

const SAVED_SHOWN = 4;

/** The next few saved nights, or null when the list could not be read. */
async function loadSavedPreview(cookie: string, now: number) {
  try {
    const page = await createApiClient().get({
      path: '/api/v2/saved-events',
      schema: savedEventPageSchema,
      headers: { cookie },
    });
    const next = page.items
      .filter(({ event }) => event !== null && Date.parse(event.startAt) > now)
      .toSorted(
        (left, right) =>
          Date.parse(left.event?.startAt ?? '') - Date.parse(right.event?.startAt ?? ''),
      )
      .slice(0, SAVED_SHOWN);
    return await loadSavedCards(next);
  } catch {
    return null;
  }
}

async function collectPages<T>(
  getPage: (cursor?: string) => Promise<{
    items: T[];
    pageInfo: { hasNextPage: boolean };
  }>,
): Promise<T[]> {
  const items: T[] = [];
  // The current gateway reports hasNextPage but omits its offset cursor.
  for (;;) {
    const page = await getPage(items.length === 0 ? undefined : String(items.length));
    items.push(...page.items);
    if (!page.pageInfo.hasNextPage) return items;
    if (page.items.length === 0) throw new Error('Profile history pagination did not advance');
  }
}

export default async function ProfilePage({ searchParams }: ProfilePageProps) {
  const session = await requireGuestSession('/profile');
  const cookieHeader = withGatewaySessionCookieName((await cookies()).toString());
  const guestProfile = await createApiClient()
    .get({
      path: '/api/v2/profile/me',
      schema: guestProfileDtoSchema,
      headers: { cookie: cookieHeader },
    })
    .catch((error: unknown) => {
      if (isApiClientError(error) && error.status === 404) return null;
      throw error;
    });
  const params = (await searchParams) ?? {};
  const activeSection = resolveProfileSection(firstValue(params.view));
  const now = new Date().getTime();
  const client = createApiClient();
  const [orders, entitlements, savedEvents] = await Promise.all([
    collectPages<OrdersListResponse['items'][number]>((cursor) =>
      client.get({
        path: `/api/v2/orders?limit=50${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`,
        schema: ordersListResponseSchema,
        headers: { cookie: cookieHeader },
      }),
    ).catch(() => null),
    collectPages<EntitlementsListResponse['items'][number]>((cursor) =>
      client.get({
        path: `/api/v2/wallet/tickets?limit=50${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`,
        schema: entitlementsListResponseSchema,
        headers: { cookie: cookieHeader },
      }),
    ).catch(() => null),
    activeSection === 'overview' ? loadSavedPreview(cookieHeader, now) : null,
  ]);
  const attendedTickets = new Map(
    (entitlements ?? [])
      .filter((ticket) => ticket.status === 'redeemed' && ticket.scanCount > 0)
      .map((ticket) => [ticket.orderId, ticket]),
  );
  const orderEvents = orders
    ? await Promise.all(
        orders.map(async (order) => {
          const event = await client
            .get({
              path: `/api/v2/public/events/${encodeURIComponent(order.eventId)}`,
              schema: eventPublicDetailDtoSchema,
            })
            .catch(() => null);
          return { order, event };
        }),
      )
    : [];
  const history = orderEvents.map(({ order, event }) => ({
    id: order.id,
    slug: event?.slug ?? order.eventId,
    detailHref: event
      ? `/event/${encodeURIComponent(event.slug)}`
      : `/confirmation/${encodeURIComponent(order.id)}`,
    title: event?.title ?? order.eventCancellation?.eventTitle ?? 'Event no longer listed',
    image: event?.imageUrl ?? FALLBACK_IMAGE,
    startsAt: event?.startAt ?? attendedTickets.get(order.id)?.scannedAt[0] ?? order.createdAt,
    venue: event?.venue?.name ?? event?.externalLocation?.name ?? '',
    participationLabel:
      order.status === 'failed'
        ? 'Payment failed'
        : getOrderStatusPresentation(
            order.eventCancellation && order.status === 'paid' ? 'cancelled' : order.status,
          ).label,
    isAttended:
      Date.parse(event?.startAt ?? attendedTickets.get(order.id)?.scannedAt[0] ?? '') <= now &&
      attendedTickets.has(order.id) &&
      order.status === 'paid' &&
      order.refundedPaise === 0 &&
      order.eventCancellation === null,
  }));
  const identity: ProfileIdentity = {
    id: session.user.id,
    avatarUrl: session.user.avatarUrl,
    displayName: guestProfile?.displayName ?? session.user.displayName,
    email: isMobileOnlyAccount(session.user) ? null : session.user.email,
    phoneNumber: guestProfile?.phoneNumber ?? null,
    city: guestProfile?.city ?? null,
  };
  const profile: ProfileFixture = {
    nextNight: nextNight(orderEvents, entitlements ?? [], session.user.id, now),
    savedEvents,
    upcomingEvents: history
      .filter((event) => Date.parse(event.startsAt) > now)
      .sort((left, right) => Date.parse(left.startsAt) - Date.parse(right.startsAt)),
    attendedEvents: history
      .filter((event) => event.isAttended)
      .filter((event, index, all) => all.findIndex((item) => item.slug === event.slug) === index)
      .sort((left, right) => Date.parse(right.startsAt) - Date.parse(left.startsAt))
      .map(({ participationLabel: _label, ...event }) => event),
    orderHistoryAvailable: orders !== null,
    attendanceHistoryAvailable: orders !== null && entitlements !== null,
  };
  const activeEventFilter = resolveEventFilter(firstValue(params.filter));
  const activeSettingsSection = resolveSettingsSection(firstValue(params.section));
  const profileEvents =
    activeEventFilter === 'attended' ? profile.attendedEvents : profile.upcomingEvents;

  if (activeSection === 'settings') {
    return (
      <AccountPage glow={false}>
        <ProfileSettings
          activeSection={activeSettingsSection}
          identity={identity}
          profileFields={
            guestProfile
              ? {
                  dateOfBirth: guestProfile.dateOfBirth,
                  tastes: guestProfile.tastes,
                  intents: guestProfile.intents,
                }
              : null
          }
        />
      </AccountPage>
    );
  }
  return (
    <AccountPage>
      {activeSection === 'overview' ? (
        <div className={styles['split']}>
          <ProfileHeader identity={identity} nightsOut={profile.attendedEvents.length} />
          <ProfileOverview profile={profile} />
        </div>
      ) : (
        <ProfileEvents
          activeFilter={activeEventFilter}
          events={profileEvents}
          available={
            activeEventFilter === 'attended'
              ? (profile.attendanceHistoryAvailable ?? false)
              : (profile.orderHistoryAvailable ?? false)
          }
        />
      )}
    </AccountPage>
  );
}
