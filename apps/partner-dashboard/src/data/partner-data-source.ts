import {
  type DiscoverPartnersSort,
  type OrganizationRoleDto,
  type PRODUCT_TIME_ZONE,
  type ReferralLinkDto,
  type SlotRequestEventDraft,
} from '@c1rcle/contracts';

import type { StudioRole } from '@/studios/studio-config';

export interface StudioShellData {
  readonly role: StudioRole;
  readonly displayName: string;
  readonly dataStatus: 'fixture' | 'api' | 'unavailable';
}

export type OverviewAccent = 'orange' | 'lavender';
export type OverviewActivityTone = 'positive' | 'neutral' | 'negative';
export type OverviewTrendMetric = 'tickets' | 'revenue' | 'clicks';
export type OverviewTrendRange = '1D' | '1W' | '1M' | 'All';

export interface OverviewEvent {
  readonly id: string;
  readonly startAt?: string;
  readonly name: string;
  readonly venue: string;
  readonly dateLabel: string;
  readonly timeLabel: string;
  readonly href: string;
  readonly imageSrc?: string;
  readonly imageAlt?: string;
  readonly status: 'live' | 'draft' | 'past';
  readonly sold: number;
  /**
   * `null` when the venue never declared one.
   *
   * Deliberately not `0`: the screen computes `sold / capacity` for a
   * sell-through percentage, and `0` would render as divide-by-zero rather than
   * "not declared". A `0` is a real capacity only for a room that genuinely
   * holds nobody, which the domain does not allow (`createVenue` rejects
   * non-positive capacity).
   */
  readonly capacity: number | null;
}

export interface OverviewTrendSeries {
  readonly metric: OverviewTrendMetric;
  readonly range: OverviewTrendRange;
  readonly value: string;
  readonly delta: string;
  readonly caption: string;
  readonly points: readonly number[];
  readonly pointLabels?: readonly string[];
}

export interface OverviewActivity {
  readonly id: string;
  readonly kind: 'ticket' | 'payout' | 'refund' | 'table';
  readonly name: string;
  readonly meta: string;
  readonly amount: string;
  readonly tone: OverviewActivityTone;
}

export interface OverviewRecentOrder {
  readonly id: string;
  readonly buyerName: string;
  readonly amountLabel: string;
  readonly amountTone: 'positive' | 'negative' | 'neutral';
  readonly timeAgo: string;
  readonly ticketSummary: string;
}

export interface OverviewCalendarDay {
  readonly day: number;
  readonly eventCount?: number;
  readonly isToday?: boolean;
  readonly isBlocked?: boolean;
}

export interface OverviewNetworkMember {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  readonly initials: string;
  readonly status: 'Partnered' | 'Invite sent' | 'Active' | 'Ended' | 'Blocked' | 'Rejected';
  readonly statusTone: 'accent' | 'success' | 'neutral';
  readonly accent: 'orange' | 'violet' | 'teal' | 'pink';
}

export interface OverviewData {
  /**
   * `api` once the screen is reading real endpoints. The screen renders a
   * "Fixture data" badge from this, so leaving it at `fixture` while serving
   * real numbers would be a lie told to the user, and setting it to `api` while
   * still serving fixture numbers would be the same lie in reverse.
   */
  readonly dataStatus: 'fixture' | 'api';
  readonly todayLabel: string;
  readonly greeting: string;
  /**
   * `doorsLabel` is optional because the backend has **no doors time**. An event
   * carries `startAt`/`endAt` and nothing else — a "doors open at" field was
   * never modelled, and inferring one (say, an hour before start) would put a
   * time on the screen that no partner ever set. Absent means the card simply
   * does not claim to know.
   */
  readonly nextEvent: OverviewEvent & { readonly doorsLabel?: string };
  readonly trends: readonly OverviewTrendSeries[];
  readonly recentActivity: readonly OverviewActivity[];
  /** `null` means the signed-in role cannot read orders; `[]` is a real empty state. */
  readonly recentOrders: readonly OverviewRecentOrder[] | null;
  readonly calendar: {
    readonly monthLabel: string;
    readonly firstDayOffset: number;
    readonly days: readonly OverviewCalendarDay[];
  };
  readonly upcomingEvents: readonly OverviewEvent[];
  readonly network: readonly OverviewNetworkMember[];
}

export interface OverviewLinks {
  readonly createEvent: string;
  readonly calendar: string;
  readonly events: string;
  readonly finance: string;
  readonly partners: string;
}

export interface PromoterOverviewOrder {
  readonly id: string;
  readonly name: string;
  readonly event: string;
  readonly when: string;
  readonly amount: string;
  readonly initials: string;
}

export interface PromoterOverviewEvent {
  readonly id: string;
  readonly name: string;
  readonly venue: string;
  readonly href: string;
  readonly clicks: number;
  readonly sales: number;
}

export interface PromoterOverviewActivity {
  readonly id: string;
  readonly title: string;
  readonly meta: string;
  readonly time: string;
}

export interface PromoterOverviewData {
  readonly dataStatus: 'fixture';
  readonly totalClicks: number;
  readonly trends: readonly OverviewTrendSeries[];
  readonly latestOrders: readonly PromoterOverviewOrder[];
  readonly upcomingEvents: readonly PromoterOverviewEvent[];
  readonly activity: readonly PromoterOverviewActivity[];
}

export interface PromoterOverviewLinks {
  readonly events: string;
  readonly guests: string;
  readonly analytics: string;
  readonly finance: string;
}

export type PartnerEventStatus =
  | 'Live'
  | 'Draft'
  | 'Review'
  | 'Scheduled'
  | 'Paused'
  | 'Postponed'
  | 'Past'
  | 'Completed'
  | 'Archived'
  | 'Cancelled';
export type PartnerEventParty = 'all' | 'venue' | 'hosts';

export interface PartnerEventArtwork {
  readonly type: 'image' | 'gradient';
  readonly value: string;
  readonly alt?: string;
  readonly file?: File;
}

export interface PartnerEventRecord {
  readonly id: string;
  readonly name: string;
  readonly tag: string;
  readonly status: PartnerEventStatus;
  readonly party: PartnerEventParty;
  readonly venue: string;
  readonly host: string;
  readonly hostInitials: string;
  readonly hostLabel?: string;
  readonly dateLabel: string;
  readonly timeLabel: string;
  readonly dayLabel: string;
  readonly monthLabel: string;
  readonly priceLabel: string;
  readonly sold: number | null;
  readonly capacity: number | null;
  readonly salesCountComplete?: boolean;
  readonly operational?: {
    readonly eventCapacity: number | null;
    readonly venueCapacity: number | null;
    readonly ticketUnitsIssued: number;
    readonly rsvpUnitsIssued: number;
    readonly expectedGuests: number;
    readonly checkedInGuests: number;
    readonly complete: boolean;
  };
  readonly basePriceLabel?: string;
  readonly revenueLabel: string;
  readonly artwork: PartnerEventArtwork;
}

export interface PartnerEventsData {
  readonly dataStatus: 'fixture' | 'api';
  readonly pendingRequestCount: number | null;
  readonly total?: number;
  readonly nextCursor?: string | null;
  readonly complete?: boolean;
  readonly events: readonly PartnerEventRecord[];
}

export type VenueEventsData = PartnerEventsData;
export type HostEventsData = PartnerEventsData;

export type EventDetailMetricTone = 'default' | 'success';

export interface EventDetailMetric {
  readonly label: string;
  readonly value: string;
  readonly suffix?: string;
  readonly tone?: EventDetailMetricTone;
}

export interface EventDetailTierSummary {
  readonly name: string;
  readonly count: string;
  readonly money: string;
  readonly fillPercent: number;
  readonly accent: 'orange' | 'violet' | 'teal';
}

export type EventSalesTone =
  'orange' | 'violet' | 'lavender' | 'teal' | 'pink' | 'yellow' | 'green' | 'red' | 'muted';

export interface EventSalesFunnelStat {
  readonly label: string;
  readonly value: string;
  readonly tone: EventSalesTone;
}

export interface EventSalesFunnelStep {
  readonly label: string;
  readonly count: string;
  readonly fillPercent: number;
  readonly tone: EventSalesTone;
}

export interface EventSalesRevenueRow {
  readonly label: string;
  readonly value: string;
  readonly tone: EventSalesTone;
}

export interface EventSalesGenderSegment {
  readonly label: string;
  readonly percent: number;
  readonly tone: EventSalesTone;
  readonly dashArray: string;
  readonly dashOffset: number;
}

export interface EventSalesAgeBracket {
  readonly label: string;
  readonly percent: string;
  readonly count: string;
  readonly fillPercent: number;
  readonly tone: EventSalesTone;
}

export interface EventSalesCrowdSegment {
  readonly label: string;
  readonly value: string;
  readonly sub: string;
  readonly tone: EventSalesTone;
}

export interface EventSalesLoyaltyTier {
  readonly label: string;
  readonly value: string;
  readonly tone: EventSalesTone;
}

export interface EventSalesComparisonRow {
  readonly name: string;
  readonly sold: string;
  readonly revenue: string;
  readonly fill: string;
  readonly tone: EventSalesTone;
  readonly current?: boolean;
}

export interface EventSalesData {
  readonly funnel: {
    readonly stats: readonly EventSalesFunnelStat[];
    readonly steps: readonly EventSalesFunnelStep[];
    readonly note: string;
  };
  readonly revenue: {
    readonly tiers: readonly EventDetailTierSummary[];
    readonly breakdown: readonly EventSalesRevenueRow[];
  };
  readonly crowd: {
    readonly gender: readonly EventSalesGenderSegment[];
    readonly age: readonly EventSalesAgeBracket[];
    readonly segments: readonly EventSalesCrowdSegment[];
    readonly loyalty: readonly EventSalesLoyaltyTier[];
  };
  readonly comparison: readonly EventSalesComparisonRow[];
}

export type EventSalesView = 'summary' | 'funnel' | 'revenue' | 'crowd' | 'compare';

export type EventGuestFilter = 'All' | 'Online' | 'Walk-in' | 'Checked In';

export interface EventGuestRecord {
  readonly id: string;
  readonly name: string;
  readonly initials: string;
  readonly tier: string;
  readonly tag: 'VIP' | 'Repeat' | 'New';
  readonly arrival: 'Checked in' | 'Not yet';
  readonly origin: 'Online' | 'Walk-in';
  readonly gender: 'F' | 'M';
  readonly ticketCount: string;
  readonly spend: string;
  readonly contact: string;
  readonly lastPurchase: string;
}

export interface EventGuestsData {
  readonly attendeeCount: string;
  readonly guests: readonly EventGuestRecord[];
}

export interface EventWalkInRecord {
  readonly id: string;
  readonly name: string;
  readonly meta: string;
  readonly time: string;
}

export interface EventOperationsData {
  readonly insideNow: string;
  readonly capacity: string;
  readonly occupancyPercent: number;
  readonly expected: string;
  readonly walkIns: readonly EventWalkInRecord[];
}

export type DoorModeRole = 'venue' | 'host';
export type DoorGuestFilter = 'all' | 'online' | 'walk-in' | 'checked-in';

export interface DoorActivityRecord {
  readonly id: string;
  readonly text: string;
  readonly time: string;
  readonly kind: 'incident' | 'note';
}

export interface DoorEventData {
  readonly event: PartnerEventRecord;
  readonly venueLine: string;
  readonly insideNow: number;
  readonly capacity: number;
  readonly expectedCount: number;
  readonly walkInCount: number;
  readonly guests: EventGuestsData['guests'];
  readonly activity: readonly DoorActivityRecord[];
}

export interface DoorModeData {
  readonly dataStatus: 'fixture';
  readonly role: DoorModeRole;
  readonly accent: 'orange' | 'lavender';
  readonly issueCount: number;
  readonly events: readonly DoorEventData[];
}

export type SettingsSection = 'presence' | 'menu' | 'account';
export type SettingsRole = 'venue' | 'host';

export interface SettingsPresenceStat {
  readonly label: string;
  readonly value: string;
}

export interface SettingsMenuItem {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly price: string;
}

export type SettingsAccountIcon = 'business' | 'team' | 'notifications' | 'security';

export interface SettingsAccountRow {
  readonly id: string;
  readonly icon: SettingsAccountIcon;
  readonly title: string;
  readonly description: string;
}

export interface PartnerSettingsData {
  readonly dataStatus: 'fixture';
  readonly role: SettingsRole;
  readonly accent: 'orange' | 'lavender';
  readonly initials: string;
  readonly displayName: string;
  readonly bio: string;
  readonly highlights: readonly string[];
  readonly presenceStats: readonly SettingsPresenceStat[];
  readonly menuLive: boolean;
  readonly menuItems: readonly SettingsMenuItem[];
  readonly accountRows: readonly SettingsAccountRow[];
}

export interface EventPromoterRecord {
  readonly id: string;
  readonly name: string;
  readonly initials: string;
  readonly tickets: string;
  readonly owed: string;
  readonly revenue: string;
  readonly rsvps: string;
  readonly conversion: string;
}

export interface EventPromotersData {
  readonly promoters: readonly EventPromoterRecord[];
}

export interface PartnerEventDetailData {
  readonly dataStatus: 'fixture';
  readonly event: PartnerEventRecord;
  readonly venueLine: string;
  readonly metrics: readonly EventDetailMetric[];
  readonly salesSummary: EventSalesSummary;
  readonly sales: EventSalesData;
  readonly guests: EventGuestsData;
  readonly operations: EventOperationsData;
  readonly promoters: EventPromotersData;
}

export interface EventSalesSummary {
  readonly moneyMade: string;
  readonly moneyDelta: string;
  readonly ticketsSold: string;
  readonly refunds: string;
  readonly moneyTrend: readonly number[];
  readonly tiers: readonly EventDetailTierSummary[];
}

export type PromoterEventAccessState = 'pending' | 'required';

export interface PromoterDiscoverEvent {
  readonly id: string;
  readonly venueId?: string | null;
  readonly name: string;
  readonly venue: string;
  readonly city: string;
  readonly dateLabel: string;
  readonly timeLabel: string;
  readonly summary?: string;
  readonly description?: string;
  readonly eventStatus?: PartnerEventStatus;
  readonly accessState: PromoterEventAccessState | 'public';
  readonly artwork: PartnerEventArtwork;
}

export interface PromoterLinkedEvent {
  readonly id: string;
  readonly venueId?: string | null;
  readonly assignmentId?: string;
  readonly assignmentVersion?: number;
  readonly assignmentStatus?:
    'invited' | 'accepted' | 'active' | 'rejected' | 'revoked' | 'expired' | 'suspended' | 'ended';
  readonly ratePercent?: number;
  readonly flatPaise?: number;
  readonly eligibleTierIds?: readonly string[] | null;
  readonly tierRates?: Readonly<Record<string, { ratePercent: number; flatPaise: number }>>;
  readonly startsAt?: string | null;
  readonly expiresAt?: string | null;
  readonly eventDateTime?: string;
  readonly eventStatus?: PartnerEventStatus;
  readonly name: string;
  readonly venue: string;
  readonly city: string;
  readonly clicks: number | null;
  readonly sales: number | null;
  readonly artwork: PartnerEventArtwork;
  readonly commissionLabel?: string;
}

export interface PromoterEventsData {
  readonly dataStatus: 'fixture' | 'api';
  readonly discoverCount: number;
  readonly linkedCount: number;
  readonly discoverTotal?: number;
  readonly discoverHasMore?: boolean;
  readonly discoverEvents: readonly PromoterDiscoverEvent[];
  readonly linkedEvents: readonly PromoterLinkedEvent[];
  readonly invitations: readonly PromoterLinkedEvent[];
  readonly referralLinks: readonly ReferralLinkDto[];
  readonly referralLinkTotal?: number;
  readonly referralLinksHaveMore?: boolean;
}

export type PartnerKind = 'host' | 'promoter' | 'venue';
export type PartnerSegment = 'hosts' | 'venues' | 'promoters' | 'staff';
export type PartnerSubView = 'connected' | 'discover' | 'requests';
export type PartnerRelationshipStatus = 'Partnered' | 'Invite sent' | 'Waiting on them';
export type PartnerRequestDirection = 'incoming' | 'outgoing';
export type PartnerCardTone = 'orange' | 'violet' | 'teal' | 'pink' | 'gold' | 'indigo' | 'slate';
export type PartnerPermission =
  'Door check-in' | 'Finance view' | 'Event editing' | 'Guest messaging';

export interface PartnerStat {
  readonly label: string;
  readonly value: string;
}

export interface PartnerUpcomingEvent {
  readonly id: string;
  readonly name: string;
  readonly dateLabel: string;
}

export interface PartnerProfile {
  readonly id: string;
  readonly name: string;
  readonly initials: string;
  readonly avatarUrl?: string | null;
  readonly coverUrl?: string | null;
  readonly kind: PartnerKind;
  readonly role: string;
  readonly location: string;
  readonly genres: readonly string[];
  readonly stats: readonly PartnerStat[];
  readonly upcomingEvents: readonly PartnerUpcomingEvent[];
  readonly bio?: string;
  readonly verified: boolean;
  readonly cardTone: PartnerCardTone;

  // Required by discovery/connect flows
  readonly organizationId?: string | undefined;
  readonly venueId?: string | undefined;
}

export interface PartnerRelationship extends PartnerProfile {
  readonly status?: PartnerRelationshipStatus | undefined;
  /** Present when the Host's canonical event-candidate check was available. */
  readonly eventAssignmentAvailability?: 'available' | 'unavailable' | undefined;

  // Required by discovery/connect flows
  readonly organizationId?: string | undefined;
  readonly venueId?: string | undefined;
}

export interface PartnerRequest {
  readonly id: string;
  readonly name: string;
  readonly initials: string;
  readonly kind: PartnerKind;
  readonly direction: PartnerRequestDirection;
  readonly note: string;
  readonly avatarUrl?: string | null;
  readonly coverUrl?: string | null;
  readonly location?: string;
  readonly stats?: readonly PartnerStat[];
  readonly canWithdraw?: boolean;
  /**
   * Present only for rows read from the backend. The request card answers the
   * request through this target; rows without one (fixtures, legacy callers)
   * render their actions disabled.
   */
  readonly target?: {
    readonly graph: 'partnership' | 'promoter-connection';
    readonly id: string;
  };
}

export interface StaffMember {
  readonly id: string;
  readonly name: string;
  readonly initials: string;
  readonly role: string;
  readonly status: 'Active';
  readonly permissions: readonly PartnerPermission[];
  /** Live backend identity (absent on fixture rows). */
  readonly userId?: string | undefined;
  readonly email?: string | null | undefined;
  readonly backendRole?: OrganizationRoleDto | undefined;
  readonly capabilities?: readonly string[] | undefined;
  readonly joinedAt?: string | undefined;
}

export type StaffInviteStatus = 'pending' | 'accepted' | 'revoked' | 'expired';

export interface StaffInvite {
  readonly id: string;
  readonly email: string;
  readonly role: OrganizationRoleDto;
  readonly capabilities: readonly string[];
  readonly status: StaffInviteStatus;
  readonly expiresAt: string;
}

export interface StaffAccess {
  /** True when the viewer holds `staff.manage` (invitations list succeeded). */
  readonly canManage: boolean;
  /** Non-null when the staff slice failed but partnerships still rendered. */
  readonly error?: string | null | undefined;
}

export interface PartnerRelationshipSet {
  readonly connected: readonly PartnerRelationship[];
  readonly discover: readonly PartnerRelationship[];
  readonly requests: {
    readonly incoming: readonly PartnerRequest[];
    readonly outgoing: readonly PartnerRequest[];
  };
}

/** Discover's city filter, sort order and page, as set in the URL. */
export interface PartnerDiscoverView {
  readonly city: string;
  readonly sort: DiscoverPartnersSort;
  readonly page: number;
}

export interface VenuePartnersData {
  readonly dataStatus: 'fixture' | 'api';
  readonly hosts: PartnerRelationshipSet;
  readonly promoters: PartnerRelationshipSet;
  /** Matches across every Discover page. Only set while Discover is open. */
  readonly discoverTotal?: number | undefined;
  readonly staff: readonly StaffMember[];
  readonly staffInvites?: readonly StaffInvite[] | undefined;
  readonly staffAccess?: StaffAccess | undefined;
}

export interface HostPartnersData {
  readonly dataStatus: 'fixture' | 'api';
  readonly venues: PartnerRelationshipSet;
  readonly promoters: PartnerRelationshipSet;
  /** Matches across every Discover page. Only set while Discover is open. */
  readonly discoverTotal?: number | undefined;
  readonly staff: readonly StaffMember[];
  readonly staffInvites?: readonly StaffInvite[] | undefined;
  readonly staffAccess?: StaffAccess | undefined;
}

export type PromoterPartnerTab = 'discover' | 'active' | 'incoming' | 'pending' | 'declined';
export type PromoterPartnerFilter = 'all' | 'venues' | 'hosts';
export type PromoterPartnerState = 'active' | 'discover';

export interface PromoterPartnerRecord extends Omit<PartnerProfile, 'kind'> {
  readonly kind: 'venue' | 'host';
  readonly state: PromoterPartnerState;
  readonly actionLabel: 'Connected' | 'Send Request';
}

export interface PromoterPartnersData {
  readonly dataStatus: 'fixture' | 'api';
  readonly activePartnersCount: number;
  readonly pendingPartnersCount: number;
  readonly venuesCount: number;
  readonly hostsCount: number;
  readonly active: readonly PromoterPartnerRecord[];
  readonly discover: readonly PromoterPartnerRecord[];
  readonly incoming: readonly PartnerRequest[];
  readonly pending: readonly PartnerRequest[];
  readonly declined: readonly PartnerRequest[];
}

export type FinanceView = 'payouts' | 'orders' | 'bank';
export type FinanceDateRange = 'current' | 'all';
export type FinanceAccent = 'orange' | 'lavender';
export type FinancePayoutStatus = 'Paid' | 'Requested' | 'Processing' | 'Failed' | 'Frozen';
export type FinanceOrderStatus = 'Confirmed' | 'Pending' | 'Refunded' | 'Cancelled';
export type FinanceTone = 'positive' | 'warning' | 'negative' | 'neutral';

export interface FinanceMetric {
  readonly label: string;
  readonly value: string;
  readonly detail: string;
  readonly tone?: FinanceTone;
}

/**
 * Payout destination.
 *
 * There is deliberately **no plaintext account number** on this type, and
 * there never was one worth keeping: the backend stores only a `last4` and
 * `bankAccountResponseSchema` exposes only `maskedAccountNumber`, so a field
 * for the full number could only ever have been fed by a fixture. Keeping the
 * type honest about that is the point — if a screen needs the number back, the
 * fix is a re-authenticated reveal endpoint, not re-adding a string field
 * that invites someone to type a real one into it.
 */
export interface FinanceBankAccount {
  readonly bankName: string;
  /** Masked, e.g. `•••• 4412`. The only account number this app ever shows. */
  readonly displayNumber: string;
  readonly ifscCode: string;
  readonly accountHolder: string;
  readonly verified: boolean;
}

/**
 * A card on file for paying platform fees.
 *
 * OPTIONAL, and absent for every API-backed finance screen. Nothing in the
 * backend stores a card: fees go through Razorpay, which tokenizes in a hosted
 * field, and a CVC must never reach our servers under any design. So this type
 * survives only for the fixture, and `FinanceBankCards` renders an honest
 * "no card on file" state when it is missing rather than inventing a number.
 */
export interface FinancePaymentCard {
  readonly label: string;
  readonly displayNumber: string;
  readonly cardNumber: string;
  readonly holder: string;
  readonly expiry: string;
  readonly cvv: string;
}

export interface FinancePayout {
  readonly id: string;
  readonly date: string;
  readonly detail: string;
  readonly status: FinancePayoutStatus;
  readonly amount: string;
}

export interface FinanceOrder {
  readonly id: string;
  readonly name: string;
  readonly initials: string;
  readonly orderNumber: string;
  readonly date: string;
  readonly event: string;
  readonly tickets: number;
  readonly amount: string;
  /**
   * GST included in `amount`, formatted. Absent when the order carried none or
   * has been refunded (the amount is then shown net, so a GST figure would no
   * longer match it).
   */
  readonly gst?: string | undefined;
  readonly status: FinanceOrderStatus;
  readonly avatarTone: 'orange' | 'violet' | 'teal' | 'pink' | 'gold' | 'indigo';
}

export interface FinanceCollectionCoverage {
  readonly loaded: number;
  readonly total: number;
  readonly hasMore: boolean;
}

export interface PartnerFinanceData {
  /**
   * Which world this data came from. `'api'` means every field below is backed
   * by a real read; `'fixture'` means it is a design placeholder. Screens branch
   * on it to refuse to render values the API cannot supply (a card number, a
   * plaintext account) rather than showing a convincing lie.
   */
  readonly dataStatus: 'fixture' | 'api';
  readonly accent: FinanceAccent;
  readonly availableBalance: string;
  /** Period-over-period change, or an honest "nothing to compare" string. */
  readonly balanceDelta: string;
  readonly balanceDetail: string;
  readonly balanceTrend: readonly number[];
  readonly pendingBalance: FinanceMetric;
  readonly reservedBalance: FinanceMetric;
  readonly heldBalance: FinanceMetric;
  readonly paidBalance: FinanceMetric;
  readonly readModel: 'legacy_ledger_v1' | 'financial_journal_v2';
  readonly settlementUnavailableReason?: string | null;
  readonly freshness: { readonly asOf: string; readonly timezone: typeof PRODUCT_TIME_ZONE };
  readonly coverage: {
    readonly ledger: FinanceCollectionCoverage;
    readonly payouts: FinanceCollectionCoverage;
    readonly orders: FinanceCollectionCoverage;
  };
  /** Present only for API-backed screens that can submit a real payout intent. */
  readonly payoutRequest: {
    readonly payoutsEnabled?: boolean | undefined;
    readonly settlementUnavailableReason?: string | null;
    readonly organizationId: string;
    readonly availablePaise: number;
    readonly bankAccountId: string | null;
  } | null;
  readonly nextPayout: FinanceMetric;
  readonly bankAccount: FinanceBankAccount;
  /** Fixture-only — see `FinancePaymentCard`. */
  readonly paymentCard?: FinancePaymentCard;
  readonly payouts: readonly FinancePayout[];
  readonly orders: readonly FinanceOrder[];
}

export type VenueFinanceData = PartnerFinanceData;
export type HostFinanceData = PartnerFinanceData;

export interface PromoterFinanceData {
  readonly dataStatus: 'fixture';
  readonly walletBalance: string;
  readonly walletStatus: string;
  readonly pendingBalance: string;
  readonly instantAvailable: string;
  readonly withdrawalsMessage: string;
  readonly country: string;
  readonly currency: string;
  readonly statementDescriptor: string;
  readonly payoutSchedule: string;
  readonly bankSectionTitle: string;
  readonly bankSetupLabel: string;
  readonly bankSetupNote: string;
  readonly payoutsTitle: string;
  readonly lastUpdated: string;
  readonly emptyPayoutTitle: string;
  readonly emptyPayoutDescription: string;
}

export interface PromoterGuestRecord {
  readonly id: string;
  readonly name: string;
  readonly initials: string;
  readonly tickets: string;
  readonly event: string;
  readonly amount: string;
  readonly commission: string;
  readonly status: 'Ticket';
  readonly when: string;
}

export interface PromoterGuestEventOption {
  readonly id: string;
  readonly name: string;
}

export interface PromoterGuestsData {
  readonly dataStatus: 'fixture';
  readonly totalGuests: number;
  readonly checkedIn: string;
  readonly revenue: string;
  readonly commission: string;
  readonly events: readonly PromoterGuestEventOption[];
  readonly guests: readonly PromoterGuestRecord[];
}

export type PromoterAnalyticsRange = '7D' | '30D' | 'YTD' | 'ALL';
export type PromoterAnalyticsMetric = 'revenue' | 'clicks' | 'sales';

export interface PromoterLinkPerformance {
  readonly id: string;
  readonly name: string;
  readonly path: string;
  readonly clicks: number;
  readonly sales: number;
  readonly conversion: string;
}

export interface PromoterAnalyticsActivity {
  readonly id: string;
  readonly title: string;
  readonly meta: string;
  readonly time: string;
}

export interface PromoterAnalyticsData {
  readonly dataStatus: 'fixture';
  readonly totalClicks: string;
  readonly ticketsSold: string;
  readonly conversionRate: string;
  readonly totalEarnings: string;
  readonly activeLinks: number;
  readonly totalLinks: number;
  readonly topLinks: readonly PromoterLinkPerformance[];
  readonly recentActivity: readonly PromoterAnalyticsActivity[];
}

export interface PromoterLeaderboardEntry {
  readonly id: string;
  readonly name: string;
  readonly initials: string;
  readonly rank: number;
  readonly xp: number;
  readonly tickets?: number;
  readonly avatarTone: 'silver' | 'gold' | 'bronze' | 'red' | 'purple' | 'blue';
}

export interface PromoterLeaderboardData {
  readonly dataStatus: 'fixture';
  readonly podium: readonly PromoterLeaderboardEntry[];
  readonly ranked: readonly PromoterLeaderboardEntry[];
  readonly periods: readonly { readonly value: string; readonly label: string }[];
  readonly cities: readonly { readonly value: string; readonly label: string }[];
}

export type PartnerSearchResultType =
  'event' | 'partner' | 'guest' | 'order' | 'request' | 'finance' | 'settings';
export type PartnerSearchIcon =
  'event' | 'partner' | 'guest' | 'order' | 'request' | 'finance' | 'settings';

export interface PartnerSearchResult {
  readonly id: string;
  readonly type: PartnerSearchResultType;
  readonly group: string;
  readonly title: string;
  readonly subtitle: string;
  readonly href?: string;
  readonly icon: PartnerSearchIcon;
  readonly keywords: readonly string[];
}

export interface PartnerSearchData {
  readonly dataStatus: 'fixture' | 'api' | 'unavailable';
  readonly results: readonly PartnerSearchResult[];
  readonly unavailableReason?: string | undefined;
}

export type PartnerNotificationType = 'payout' | 'request' | 'marketing' | 'operations' | 'system';
export type PartnerNotificationCategory = 'partners' | 'events' | 'finance' | 'ops';
export type PartnerNotificationIcon =
  'finance' | 'partner' | 'marketing' | 'operations' | 'request';

export interface PartnerNotification {
  readonly id: string;
  readonly title?: string;
  readonly description: string;
  readonly time: string;
  readonly type: PartnerNotificationType;
  readonly icon: PartnerNotificationIcon;
  readonly href?: string | undefined;
  readonly unread: boolean;
  readonly decisionSupported?: boolean;
  readonly category: PartnerNotificationCategory;
}

export interface PartnerNotificationsData {
  readonly dataStatus: 'fixture' | 'api' | 'unavailable';
  readonly notifications: readonly PartnerNotification[];
  readonly unavailableReason?: string | undefined;
}

export interface PartnerShellInteractionData {
  readonly dataStatus: 'fixture' | 'api' | 'unavailable';
  readonly search: PartnerSearchData;
  readonly notifications: PartnerNotificationsData;
}

export type SlotRequestStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';
export type SlotRequestDirection = 'incoming' | 'outgoing';
export type SlotRequestAccent = 'orange' | 'lavender';
export type SlotRequestActionKind = 'accept' | 'reject' | 'cancel';

export interface SlotRequestTier {
  readonly name: string;
  readonly price: string;
  readonly quantity: string;
}

export interface SlotRequestEvent {
  readonly name: string;
  readonly description: string;
  readonly imageUrl?: string | null | undefined;
  readonly date: string;
  readonly time: string;
  readonly venue: string;
  /** Catalog-depth fields below are optional: the live wire only fills them as
   *  the backend slice grows; absent ones are hidden, never invented. The
   *  explicit `| undefined` matches the output of the client-side zod schema
   *  under `exactOptionalPropertyTypes`. */
  readonly ticketTier?: string | undefined;
  readonly note?: string | undefined;
  readonly artists?: readonly string[] | undefined;
  readonly promoters?: readonly string[] | undefined;
  readonly tiers?: readonly SlotRequestTier[] | undefined;
  readonly pricing?: readonly string[] | undefined;
  readonly tables?: string | undefined;
  readonly codes?: string | undefined;
}

export interface SlotRequest {
  readonly id: string;
  readonly eventId?: string | undefined;
  readonly hasEventDraft?: boolean | undefined;
  /** Host-owned proposal snapshot; supplied only on the Host outgoing surface. */
  readonly eventDraft?: SlotRequestEventDraft | undefined;
  readonly linkedEventStatus?: string | undefined;
  readonly status: SlotRequestStatus;
  readonly direction: SlotRequestDirection;
  readonly partnerName: string;
  readonly partnerRoleLabel: 'Host' | 'Venue';
  readonly partnerInitials: string;
  readonly venueId?: string | undefined;
  readonly slotId?: string | undefined;
  readonly slotStartTime?: string | undefined;
  readonly slotEndTime?: string | undefined;
  readonly timezone?: string | undefined;
  readonly rejectionReason?: string | null | undefined;
  readonly event: SlotRequestEvent;
}

export interface SlotRequestsData {
  readonly dataStatus: 'fixture' | 'live';
  readonly accent: SlotRequestAccent;
  readonly direction: SlotRequestDirection;
  readonly requests: readonly SlotRequest[];
  readonly venueShareUrl?: string | undefined;
}

export type VenueSlotRequestsData = SlotRequestsData;
export type HostSlotRequestsData = SlotRequestsData;

export type CalendarEventStatus = 'confirmed' | 'pending' | 'blocked';
export type CalendarDayState = 'available' | 'unavailable' | CalendarEventStatus;

export interface CalendarEvent {
  readonly id: string;
  readonly date: string;
  readonly name: string;
  readonly hostName?: string | null;
  readonly time: string;
  readonly status: CalendarEventStatus;
  readonly statusLabel?: string;
  readonly venue: string;
  readonly href?: string;
}

export interface CalendarBlock {
  readonly id: string;
  readonly date: string;
  readonly reason: string;
  readonly from: string;
  readonly to: string;
}

export interface AvailabilitySlot {
  readonly id: string;
  readonly label: string;
  readonly status: 'available' | 'unavailable' | 'pending' | 'booked';
  readonly notes?: string | null;
  readonly startTime?: string;
  readonly endTime?: string;
  readonly timezone?: string | null;
  /** Anonymous intervals inside a published window that cannot be requested. */
  readonly blockedIntervals?: readonly {
    readonly startTime: string;
    readonly endTime: string;
  }[];
}

export interface CalendarDay {
  readonly date: string;
  readonly day: number;
  readonly state: CalendarDayState;
  readonly events: readonly CalendarEvent[];
  readonly slots: readonly AvailabilitySlot[];
}

export interface CalendarMonth {
  readonly key: string;
  readonly label: string;
  readonly firstDayOffset: number;
  readonly daysInMonth: number;
  readonly days: readonly CalendarDay[];
}

export interface PartnerVenueOption {
  readonly id: string;
  readonly name: string;
  readonly meta: string;
  readonly status: 'Partnered';
}

export interface VenueCalendarData {
  readonly dataStatus: 'fixture' | 'live';
  readonly accent: 'orange';
  readonly months: readonly CalendarMonth[];
  readonly blocks: readonly CalendarBlock[];
  readonly complete?: boolean;
}

export interface HostAvailabilityVenue {
  readonly venue: PartnerVenueOption;
  readonly months: readonly CalendarMonth[];
}

export interface HostAvailabilityData {
  readonly dataStatus: 'fixture' | 'live';
  readonly accent: 'lavender';
  readonly venues: readonly HostAvailabilityVenue[];
}

export type EventEditorRole = 'venue' | 'host';
export type EventEditorStep =
  'venue' | 'basics' | 'schedule' | 'tickets' | 'promoters' | 'advanced' | 'media' | 'review';

export interface EventEditorVenueOption {
  readonly id: string;
  readonly name: string;
  readonly meta: string;
  readonly artwork: PartnerEventArtwork;
}

export interface EventEditorPromoterOption {
  readonly id: string;
  readonly name: string;
  readonly initials: string;
  readonly role: string;
}

export interface EventEditorTicketTier {
  readonly id: string;
  readonly name: string;
  readonly price: number;
  /** Event cover charged separately per issued admission entitlement, in paise. */
  readonly coverAmountPaise?: number;
  readonly quantity: number;
  readonly maxPerOrder?: number | undefined;
  readonly accessMode?: 'public' | 'code' | 'invited';
  readonly accessType?: 'ENTRY' | 'VIP' | 'VVIP' | 'TABLE' | 'PACKAGE' | 'RSVP' | undefined;
  readonly audienceType?:
    'GENERAL' | 'MALE' | 'FEMALE' | 'COUPLE' | 'GROUP' | 'STUDENT' | 'MEMBER' | undefined;
  readonly guestCount?: number;
  readonly admissionMode?: 'bundle' | 'per_person' | undefined;
  readonly doorPrice?: number | undefined;
  readonly pricingPhases?: readonly {
    readonly id: string;
    readonly name: string;
    readonly priceInPaise: number;
    readonly startDate: string;
    readonly endDate: string;
    readonly quantity: number | null;
  }[];
  readonly benefits?: readonly string[];
  readonly minAge?: number;
  readonly maxAge?: number;
  readonly minPerOrder?: number | undefined;
  readonly maxPerUser?: number | undefined;
  readonly tableConfig?: {
    readonly capacity: number;
    readonly minimumSpendPaise: number;
    readonly redeemableAmountPaise: number;
    readonly tableCount: number;
  };
  readonly commissionEligible?: boolean;
}

export interface EventEditorMediaDraft {
  readonly titleFont?:
    'classic' | 'eclectic' | 'fancy' | 'digital' | 'literary' | 'impact' | 'modern' | 'condensed';
  readonly youtubeUrl: string;
  readonly gallery: readonly PartnerEventArtwork[];
  readonly spotlights: readonly {
    readonly id: string;
    readonly title: string;
    readonly link: string;
    readonly description: string;
    readonly startTime: string;
    readonly endTime: string;
    readonly artwork?: PartnerEventArtwork;
  }[];
}

export interface EventEditorDraft {
  readonly media?: EventEditorMediaDraft;
  readonly externalVenue?: {
    readonly name: string;
    readonly address: string;
    readonly city?: string;
    readonly region?: string;
    readonly postalCode?: string;
    readonly country?: string;
    readonly mapUrl?: string;
    readonly managerName: string;
    readonly managerPhone: string;
    readonly managerEmail: string;
  };
  readonly externalWorkflowKey?: string;
  readonly name: string;
  readonly description: string;
  readonly venueId: string;
  readonly visibilityMode?: 'public' | 'unlisted' | 'code' | 'invited';
  readonly addressDisclosure?: 'public' | 'after_grant' | 'hidden';
  readonly date: string;
  readonly dateLabel: string;
  readonly time: string;
  readonly genres: readonly string[];
  readonly artists: readonly string[];
  readonly artwork: PartnerEventArtwork;
  readonly ticketTiers: readonly EventEditorTicketTier[];
  readonly selectedPromoterIds: readonly string[];
  readonly tableType: 'none' | 'high' | 'low';
  readonly promoCodes: readonly string[];
  readonly promoCodeSettings?: readonly {
    readonly id: string;
    readonly code: string;
    readonly discountType: 'percent' | 'fixed';
    readonly discountValue: number;
    readonly quantity: number | null;
    readonly endsAt: string;
    readonly fundingOwner: 'host' | 'venue';
  }[];
  readonly pricingRule: string;
  readonly compensation: 'standard' | 'custom' | 'salary';
  readonly commissionRate: number;
  readonly salaryNotes: string;
  readonly endTime?: string;
  readonly tierCommissions?: Record<string, number>;
  readonly salaryAmount?: number;
  readonly salaryPeriod?: string;
  readonly promoterOverrides?: Record<string, Record<string, number>>;
  readonly earlyBirdDiscountPercent?: number;
  readonly lateArrivalChargePercent?: number;
}

export interface EventEditorData {
  readonly dataStatus: 'fixture' | 'api';
  readonly role: EventEditorRole;
  readonly venues: readonly EventEditorVenueOption[];
  readonly promoters: readonly EventEditorPromoterOption[];
  readonly genres: readonly string[];
  readonly extraGenres: readonly string[];
  readonly artworkOptions: readonly PartnerEventArtwork[];
  readonly defaultDraft: EventEditorDraft;
}

export type MarketingRole = 'venue' | 'host';
export type MarketingView = 'compose' | 'history' | 'templates';
export type MarketingChannel = 'whatsapp' | 'sms' | 'email' | 'push';
export type MarketingAudienceType = 'event' | 'all' | 'custom';
export type MarketingDeliveryFilter = 'all' | 'walkin' | 'dinein' | 'online';
export type MarketingCampaignStatus = 'sent' | 'scheduled' | 'draft';

export interface MarketingEventOption {
  readonly id: string;
  readonly name: string;
  readonly date: string;
  readonly venue: string;
  readonly artwork: PartnerEventArtwork;
}

export interface MarketingAudience {
  readonly id: MarketingAudienceType;
  readonly label: string;
  readonly sub: string;
  readonly count: string;
}

export interface MarketingAttendee {
  readonly id: string;
  readonly name: string;
  readonly initials: string;
  readonly contact: string;
  readonly email: string;
  readonly gender: 'F' | 'M' | 'Other';
  readonly source: Exclude<MarketingDeliveryFilter, 'all'>;
  readonly eventId: string;
  readonly date: string;
}

export interface MarketingCampaign {
  readonly id: string;
  readonly title: string;
  readonly meta: string;
  readonly channel: MarketingChannel;
  readonly status: MarketingCampaignStatus;
  readonly eventId?: string;
  readonly audienceLabel: string;
  readonly sent: number;
  readonly read: number;
  readonly clicked: number;
}

export interface MarketingTemplate {
  readonly id: string;
  readonly name: string;
  readonly channel: MarketingChannel;
  readonly preview: string;
}

export interface MarketingSchedule {
  readonly mode: 'now' | 'scheduled';
  readonly date: string;
  readonly time: string;
}

export interface MarketingData {
  readonly dataStatus: 'fixture';
  readonly role: MarketingRole;
  readonly accent: 'orange' | 'lavender';
  readonly events: readonly MarketingEventOption[];
  readonly attendees: readonly MarketingAttendee[];
  readonly campaigns: readonly MarketingCampaign[];
  readonly templates: readonly MarketingTemplate[];
  readonly audiences: readonly MarketingAudience[];
  readonly defaultMessage: string;
  readonly defaultEventId: string;
}

export interface PartnerDataSource {
  getStudioShell(role: StudioRole): Promise<StudioShellData>;
  getVenueOverview(): Promise<OverviewData>;
  getHostOverview(): Promise<OverviewData>;
  getPromoterOverview(): Promise<PromoterOverviewData>;
  getVenueEvents(): Promise<VenueEventsData>;
  getVenueEventDetail(eventId: string): Promise<PartnerEventDetailData | null>;
  getHostEvents(): Promise<HostEventsData>;
  getHostEventDetail(eventId: string): Promise<PartnerEventDetailData | null>;
  getPromoterEvents(): Promise<PromoterEventsData>;
  getVenuePartners(): Promise<VenuePartnersData>;
  getHostPartners(): Promise<HostPartnersData>;
  getPromoterPartners(): Promise<PromoterPartnersData>;
  getVenueFinance(): Promise<VenueFinanceData>;
  getHostFinance(): Promise<HostFinanceData>;
  getPromoterFinance(): Promise<PromoterFinanceData>;
  getPromoterGuests(): Promise<PromoterGuestsData>;
  getPromoterAnalytics(): Promise<PromoterAnalyticsData>;
  getPromoterLeaderboard(): Promise<PromoterLeaderboardData>;
  getVenueSlotRequests(): Promise<VenueSlotRequestsData>;
  getHostSlotRequests(): Promise<HostSlotRequestsData>;
  getVenueCalendar(): Promise<VenueCalendarData>;
  getHostAvailability(): Promise<HostAvailabilityData>;
  getVenueEventEditor(): Promise<EventEditorData>;
  getHostEventEditor(): Promise<EventEditorData>;
  getVenueMarketing(): Promise<MarketingData>;
  getHostMarketing(): Promise<MarketingData>;
  getVenueDoorMode(): Promise<DoorModeData>;
  getHostDoorMode(): Promise<DoorModeData>;
  getVenueSettings(): Promise<PartnerSettingsData>;
  getHostSettings(): Promise<PartnerSettingsData>;
  getPartnerShellInteractions(role: StudioRole): Promise<PartnerShellInteractionData>;
}
