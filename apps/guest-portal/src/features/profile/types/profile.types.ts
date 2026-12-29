import type { ExploreEvent } from '@/features/explore/types/explore.types';

export type ProfileSection = 'overview' | 'events' | 'settings';
export type ProfileEventFilter = 'upcoming' | 'attended';
export type ProfileSettingsSection = 'personal' | 'social' | 'account';

export interface ProfileIdentity {
  id: string;
  displayName: string;
  avatarUrl?: string | null;
  /** Null for accounts made with only a mobile number. */
  email: string | null;
  phoneNumber: string | null;
  city: string | null;
}

export interface ProfileEventSummary {
  id: string;
  slug: string;
  detailHref?: string;
  title: string;
  image: string;
  startsAt: string;
  venue: string;
  /** Where the booking stands. Left out for nights already been to. */
  participationLabel?: string;
}

/** The soonest booked night that has at least one pass ready to show. */
export interface ProfileNextNight {
  id: string;
  title: string;
  image: string;
  startsAt: string;
  venue: string;
  passCount: number;
}

export interface ProfileFixture {
  nextNight: ProfileNextNight | null;
  upcomingEvents: readonly ProfileEventSummary[];
  attendedEvents: readonly ProfileEventSummary[];
  /** Null when they could not be read. */
  savedEvents: readonly ExploreEvent[] | null;
  orderHistoryAvailable?: boolean;
  attendanceHistoryAvailable?: boolean;
}
