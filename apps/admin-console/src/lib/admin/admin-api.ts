'use client';

/**
 * Typed repository over the gateway's `/api/v2/admin/*` surface, mirroring the
 * contract schemas from `@c1rcle/contracts` (whose generated files come from
 * the backend). Every mutation is idempotency-keyed so a retry after a network
 * blip replays the same command instead of double-executing.
 */
import { z } from 'zod';

import {
  adminAnalyticsSummaryDtoSchema,
  adminEventDtoSchema,
  adminEventListResponseSchema,
  adminHostDtoSchema,
  adminHostListResponseSchema,
  adminLookupResponseSchema,
  adminLookupResultItemSchema,
  adminOrderDtoSchema,
  adminOrderListResponseSchema,
  adminPromoterOrderInvestigationSchema,
  adminPromoListResponseSchema,
  adminPromoterActionResponseSchema,
  adminPromoterReferralLinkActionResponseSchema,
  adminPromoterAssignmentListResponseSchema,
  adminPromoterSuspendRequestSchema,
  adminRefundRequestDtoSchema,
  adminRefundRequestListResponseSchema,
  adminAuditRecordDtoSchema,
  adminTicketDtoSchema,
  adminTicketListResponseSchema,
  adminTicketEventChangeRefundReviewsSchema,
  adminTicketTransfersResponseSchema,
  adminTicketCoverReconciliationSchema,
  adminEventCoverReconciliationSchema,
  adminEventCoverReversalResponseSchema,
  adminPromoterReferralLinkListResponseSchema,
  adminPromoterRiskFlagsResponseSchema,
  adminUserDtoSchema,
  adminUserListResponseSchema,
  checkoutQuoteResponseSchema,
  adminVenueDtoSchema,
  adminVenueListResponseSchema,
  externalVenueReviewQueueItemSchema,
  externalVenueReviewDecisionSchema,
  approveOnboardingResultSchema,
  completeManualPayoutSchema,
  adminResolveDisputeSchema,
  assignSupportTicketSchema,
  changeSupportTicketPrioritySchema,
  disputeListResponseSchema,
  disputeResponseSchema,
  documentReadUrlDtoSchema,
  financialAdjustmentResultSchema,
  mergeSupportTicketSchema,
  onboardingRequestDtoSchema,
  pageInfoSchema,
  paginatedSchema,
  payoutBatchResultSchema,
  payoutListResponseSchema,
  payoutResponseSchema,
  reconciliationDiscrepancyDtoSchema,
  reconciliationDiscrepancyListResponseSchema,
  type reconciliationDiscrepancyStateSchema,
  reconciliationRunDtoSchema,
  reconciliationRunListResponseSchema,
  resolveReconciliationDiscrepancySchema,
  platformAdminDtoSchema,
  proposedActionDtoSchema,
  proposeActionSchema,
  rejectKycDocumentSchema,
  rejectRefundRequestSchema,
  reconcileRefundRequestSchema,
  resolveProposalSchema,
  resolveSupportTicketSchema,
  requestRefundSchema,
  reviewOnboardingSchema,
  runPayoutBatchSchema,
  supportTicketDtoSchema,
  supportTicketLinkSchema,
  supportTicketListResponseSchema,
  supportTicketMessageSchema,
  platformSettingsDtoSchema,
  platformSettingsUpdateRequestSchema,
  providerChargebackListResponseSchema,
  type adminPromoDtoSchema,
  type adminPromoterAssignmentDtoSchema,
} from '@c1rcle/contracts';

import { getAdminApiClient, getAdminBffClient, newIdempotencyKey } from '@/lib/api';

import type {
  AdminAction,
  AdminPayoutStatus,
  AdminRefundRequestStatus,
  AdminRole,
  DisputeResolutionOutcome,
  DisputeStatus,
  OnboardingStatus,
  OrderStatus,
  ProposalStatus,
  TicketStatus,
  PromoterAssignmentStatus,
  SupportTicketStatus,
  SupportTicketPriority,
  SupportTicketCategory,
} from '@/lib/admin/contract-types';

/* ─── Local response schemas ───────────────────────────────────────────────── */

const refundOutcomeSchema = z.object({
  request: adminRefundRequestDtoSchema,
});

const adminProposalPageSchema = paginatedSchema(proposedActionDtoSchema);
export type AdminProposalPage = z.infer<typeof adminProposalPageSchema>;

const onboardingPageSchema = paginatedSchema(onboardingRequestDtoSchema);
export type OnboardingPage = z.infer<typeof onboardingPageSchema>;

const adminPageSchema = paginatedSchema(platformAdminDtoSchema);
export type AdminPage = z.infer<typeof adminPageSchema>;

/** `adminName` is optional until every deployed API sends it. */
const auditRecordSchema = adminAuditRecordDtoSchema.extend({
  adminName: z.string().nullish(),
});
export type AdminAuditRecord = z.infer<typeof auditRecordSchema>;
const adminAuditPageSchema = paginatedSchema(auditRecordSchema);
const externalVenueReviewQueueSchema = z
  .object({
    items: z.array(externalVenueReviewQueueItemSchema),
    pageInfo: pageInfoSchema.optional(),
  })
  .strict();
export type ExternalVenueReviewQueue = z.infer<typeof externalVenueReviewQueueSchema>;
export type AdminAuditPage = z.infer<typeof adminAuditPageSchema>;
export type AdminPromoterReferralLinkPage = z.infer<
  typeof adminPromoterReferralLinkListResponseSchema
>;

export type AdminRefundRequestPage = z.infer<typeof adminRefundRequestListResponseSchema>;
export type RefundOutcome = z.infer<typeof refundOutcomeSchema>;

/** Page, search text and filters of one admin list request. */
export type AdminListParams = Readonly<Record<string, string | number | undefined>>;

/** An empty value means "no filter", which the gateway expects to be left out. */
function listQuery(params: AdminListParams): Record<string, string | number> {
  return Object.fromEntries(
    Object.entries(params).filter(
      (entry): entry is [string, string | number] => entry[1] !== undefined && entry[1] !== '',
    ),
  );
}

const AUTHORIZED_ACTION: AdminAction = 'ADMIN_PROVISION';

export function listExternalVenueRequests(
  params: AdminListParams = {},
): Promise<ExternalVenueReviewQueue> {
  return getAdminApiClient().get({
    path: '/api/v2/admin/external-venue-requests',
    query: listQuery(params),
    schema: externalVenueReviewQueueSchema,
  });
}

export function decideExternalVenueRequest(
  eventId: string,
  decision: 'approve' | 'reject',
  reason?: string,
): Promise<unknown> {
  const body = externalVenueReviewDecisionSchema.parse({ decision, ...(reason ? { reason } : {}) });
  return getAdminApiClient().post({
    path: `/api/v2/admin/events/${encodeURIComponent(eventId)}/external-venue-review`,
    body,
    schema: adminEventDtoSchema,
    headers: { 'Idempotency-Key': newIdempotencyKey() },
  });
}

/* ─── Proposals (dual-control desk) ────────────────────────────────────────── */

export function listProposals(params: AdminListParams = {}): Promise<AdminProposalPage> {
  return getAdminApiClient().get({
    path: '/api/v2/admin/proposals',
    query: listQuery(params),
    schema: adminProposalPageSchema,
  });
}

export interface ProposeActionInput {
  /** AdminAction value the proposal will gate. */
  readonly action: AdminAction;
  readonly reason: string;
  /** Optional structured payload, per-action. */
  readonly payload?: Record<string, unknown>;
}

export function raiseProposal(
  input: ProposeActionInput,
): Promise<z.infer<typeof proposedActionDtoSchema>> {
  return getAdminApiClient().post({
    path: '/api/v2/admin/proposals',
    body: proposeActionSchema.parse({
      action: input.action,
      reason: input.reason,
      ...(input.payload !== undefined ? { payload: input.payload } : {}),
    }),
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: proposedActionDtoSchema,
  });
}

export function approveProposal(
  proposalId: string,
  reason: string,
): Promise<z.infer<typeof proposedActionDtoSchema>> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/proposals/${proposalId}/approve`,
    body: resolveProposalSchema.parse({ reason: reason === '' ? undefined : reason }),
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: proposedActionDtoSchema,
  });
}

export function rejectProposal(
  proposalId: string,
  reason: string,
): Promise<z.infer<typeof proposedActionDtoSchema>> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/proposals/${proposalId}/reject`,
    body: resolveProposalSchema.parse({ reason: reason === '' ? undefined : reason }),
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: proposedActionDtoSchema,
  });
}

export function cancelProposal(
  proposalId: string,
): Promise<z.infer<typeof proposedActionDtoSchema>> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/proposals/${proposalId}/cancel`,
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: proposedActionDtoSchema,
  });
}

/** Completes an approved ADMIN_PROVISION proposal by creating the platform admin. */
export function provisionAdminFromProposal(
  proposalId: string,
): Promise<z.infer<typeof platformAdminDtoSchema>> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/proposals/${proposalId}/provision-admin`,
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: platformAdminDtoSchema,
  });
}

export function isProvisionAction(action: AdminAction): boolean {
  return action === AUTHORIZED_ACTION;
}

const ROLE_UPDATE_ACTION: AdminAction = 'ADMIN_ROLE_UPDATE';

/** Completes an approved ADMIN_ROLE_UPDATE proposal by applying the new role. */
export function updateAdminRoleFromProposal(
  proposalId: string,
): Promise<z.infer<typeof platformAdminDtoSchema>> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/proposals/${proposalId}/update-admin-role`,
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: platformAdminDtoSchema,
  });
}

export function isRoleUpdateAction(action: AdminAction): boolean {
  return action === ROLE_UPDATE_ACTION;
}

/* ─── Onboarding queue ─────────────────────────────────────────────────────── */

export function listOnboardingApplications(params: AdminListParams = {}): Promise<OnboardingPage> {
  return getAdminApiClient().get({
    path: '/api/v2/admin/onboarding/applications',
    query: listQuery(params),
    schema: onboardingPageSchema,
  });
}

/** Fetches one application's full record for the review desks (name-click detail panel). */
export function getOnboardingApplication(
  applicationId: string,
): Promise<z.infer<typeof onboardingRequestDtoSchema>> {
  return getAdminApiClient().get({
    path: `/api/v2/admin/onboarding/applications/${applicationId}`,
    schema: onboardingRequestDtoSchema,
  });
}

export function approveOnboardingApplication(
  applicationId: string,
  note?: string,
): Promise<z.infer<typeof approveOnboardingResultSchema>> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/onboarding/applications/${applicationId}/approve`,
    body: reviewOnboardingSchema.parse({
      note: note === undefined || note === '' ? undefined : note,
    }),
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: approveOnboardingResultSchema,
  });
}

export function rejectOnboardingApplication(
  applicationId: string,
  note?: string,
): Promise<z.infer<typeof onboardingRequestDtoSchema>> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/onboarding/applications/${applicationId}/reject`,
    body: reviewOnboardingSchema.parse({
      note: note === undefined || note === '' ? undefined : note,
    }),
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: onboardingRequestDtoSchema,
  });
}

export function requestOnboardingChanges(
  applicationId: string,
  note?: string,
): Promise<z.infer<typeof onboardingRequestDtoSchema>> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/onboarding/applications/${applicationId}/request-changes`,
    body: reviewOnboardingSchema.parse({
      note: note === undefined || note === '' ? undefined : note,
    }),
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: onboardingRequestDtoSchema,
  });
}

/**
 * Mints a short-lived signed URL so an admin can actually view one uploaded
 * KYC image before deciding on the application. Any admin may call this —
 * viewing isn't itself a decision, so it isn't gated the way approve is.
 */
export function getOnboardingDocumentReadUrl(
  applicationId: string,
  label: string,
): Promise<z.infer<typeof documentReadUrlDtoSchema>> {
  return getAdminApiClient().get({
    path: `/api/v2/admin/onboarding/applications/${applicationId}/documents/${label}/read-url`,
    schema: documentReadUrlDtoSchema,
  });
}

/**
 * KYC desk: marks one uploaded document legitimate. Distinct from
 * approve/reject/request-changes above — this never decides the
 * application, only one document's own review state (see the KYC desk's
 * page-level doc comment for why the two are split).
 */
export function verifyOnboardingDocument(
  applicationId: string,
  label: string,
): Promise<z.infer<typeof onboardingRequestDtoSchema>> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/onboarding/applications/${applicationId}/documents/${label}/verify`,
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: onboardingRequestDtoSchema,
  });
}

/** KYC desk: marks one uploaded document illegitimate/unreadable — reason required. */
export function rejectOnboardingDocument(
  applicationId: string,
  label: string,
  reason: string,
): Promise<z.infer<typeof onboardingRequestDtoSchema>> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/onboarding/applications/${applicationId}/documents/${label}/reject`,
    body: rejectKycDocumentSchema.parse({ reason }),
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: onboardingRequestDtoSchema,
  });
}

/* ─── Refunds ──────────────────────────────────────────────────────────────── */

export function listRefunds(params: AdminListParams = {}): Promise<AdminRefundRequestPage> {
  return getAdminApiClient().get({
    path: '/api/v2/admin/refunds',
    query: listQuery(params),
    schema: adminRefundRequestListResponseSchema,
  });
}

export function approveRefund(refundId: string): Promise<RefundOutcome> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/refunds/${refundId}/approve`,
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: refundOutcomeSchema,
  });
}

export function rejectRefund(
  refundId: string,
  reason: string,
  idempotencyKey = newIdempotencyKey(),
): Promise<RefundOutcome> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/refunds/${refundId}/reject`,
    body: rejectRefundRequestSchema.parse({ reason }),
    headers: { 'idempotency-key': idempotencyKey },
    schema: refundOutcomeSchema,
  });
}

export function executeRefund(
  refundId: string,
  idempotencyKey = newIdempotencyKey(),
): Promise<RefundOutcome> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/refunds/${refundId}/execute`,
    headers: { 'idempotency-key': idempotencyKey },
    schema: refundOutcomeSchema,
  });
}

export function requestOriginalFeeReview(
  refundId: string,
  idempotencyKey = newIdempotencyKey(),
): Promise<RefundOutcome> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/refunds/${encodeURIComponent(refundId)}/policy-remedy`,
    headers: { 'idempotency-key': idempotencyKey },
    schema: refundOutcomeSchema,
  });
}

export function reconcileRefund(
  refundId: string,
  input: z.infer<typeof reconcileRefundRequestSchema>,
  idempotencyKey = newIdempotencyKey(),
): Promise<RefundOutcome> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/refunds/${encodeURIComponent(refundId)}/reconcile`,
    body: reconcileRefundRequestSchema.parse(input),
    headers: { 'idempotency-key': idempotencyKey },
    schema: refundOutcomeSchema,
  });
}

export interface RequestRefundInput {
  readonly targetEntitlementIds?: readonly string[];
  readonly orderId: string;
  readonly amountPaise: number;
  readonly reason: string;
}

export function requestRefund(
  input: RequestRefundInput,
  idempotencyKey = newIdempotencyKey(),
): Promise<RefundOutcome> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/refunds`,
    body: requestRefundSchema.parse(input),
    headers: { 'idempotency-key': idempotencyKey },
    schema: refundOutcomeSchema,
  });
}

export type { AdminRefundRequestStatus };

/* ─── Disputes ─────────────────────────────────────────────────────────────── */

export type AdminDisputePage = z.infer<typeof disputeListResponseSchema>;
export type AdminDispute = z.infer<typeof disputeResponseSchema>;

export function listDisputes(params: AdminListParams = {}): Promise<AdminDisputePage> {
  return getAdminApiClient().get({
    path: '/api/v2/admin/disputes',
    query: listQuery(params),
    schema: disputeListResponseSchema,
  });
}

export interface ResolveDisputeInput {
  readonly disputeId: string;
  readonly outcome: DisputeResolutionOutcome;
  readonly resolutionNote: string;
}

/** Resolves a dispute — TIER2, writes a correcting ledger entry when upheld. */
export function resolveDispute(input: ResolveDisputeInput): Promise<AdminDispute> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/disputes/${input.disputeId}/resolve`,
    body: adminResolveDisputeSchema.parse({
      outcome: input.outcome,
      resolutionNote: input.resolutionNote,
    }),
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: disputeResponseSchema,
  });
}

export const DISPUTE_STATUSES = ['open', 'under_review', 'resolved'] satisfies DisputeStatus[];

/* ─── Orders (platform-wide order list) ───────────────────────────────────── */

export type AdminOrderPage = z.infer<typeof adminOrderListResponseSchema>;
export type AdminOrder = z.infer<typeof adminOrderDtoSchema>;

export function listOrders(params: AdminListParams = {}): Promise<AdminOrderPage> {
  return getAdminApiClient().get({
    path: '/api/v2/admin/orders',
    query: listQuery(params),
    schema: adminOrderListResponseSchema,
  });
}

export type AdminPromoterOrderInvestigation = z.infer<typeof adminPromoterOrderInvestigationSchema>;

export function findOrderByBookingReference(
  bookingReference: string,
): Promise<AdminPromoterOrderInvestigation> {
  return getAdminApiClient().get({
    path: `/api/v2/admin/orders/by-booking-reference/${encodeURIComponent(bookingReference)}`,
    schema: adminPromoterOrderInvestigationSchema,
  });
}

/** Order statuses, derived from the wire schema so the enum can never drift. */
export const ORDER_STATUSES: readonly OrderStatus[] = adminOrderDtoSchema.shape.status.options;

/* ─── Tickets (platform-wide entitlement ledger) ──────────────────────────── */

export type AdminTicketPage = z.infer<typeof adminTicketListResponseSchema>;
export type AdminTicket = z.infer<typeof adminTicketDtoSchema>;

export function listTickets(params: AdminListParams = {}): Promise<AdminTicketPage> {
  return getAdminApiClient().get({
    path: '/api/v2/admin/tickets',
    query: listQuery(params),
    schema: adminTicketListResponseSchema,
  });
}

export type AdminTicketTransfers = z.infer<typeof adminTicketTransfersResponseSchema>;

export function listTicketTransferHistory(ticketId: string): Promise<AdminTicketTransfers> {
  return getAdminApiClient().get({
    path: `/api/v2/admin/tickets/${encodeURIComponent(ticketId)}/transfers`,
    schema: adminTicketTransfersResponseSchema,
  });
}

export type AdminTicketEventChangeRefundReviews = z.infer<
  typeof adminTicketEventChangeRefundReviewsSchema
>;

export function listTicketEventChangeRefundReviews(
  ticketId: string,
): Promise<AdminTicketEventChangeRefundReviews> {
  return getAdminApiClient().get({
    path: `/api/v2/admin/tickets/${encodeURIComponent(ticketId)}/event-change-refund-reviews`,
    schema: adminTicketEventChangeRefundReviewsSchema,
  });
}

export type AdminTicketCoverReconciliation = z.infer<typeof adminTicketCoverReconciliationSchema>;

export type AdminEventCoverReconciliation = z.infer<typeof adminEventCoverReconciliationSchema>;

export function getEventCoverReconciliation(
  eventId: string,
): Promise<AdminEventCoverReconciliation> {
  return getAdminApiClient().get({
    path: `/api/v2/admin/events/${encodeURIComponent(eventId)}/cover-reconciliation`,
    schema: adminEventCoverReconciliationSchema,
  });
}

export function getTicketCoverReconciliation(
  ticketId: string,
): Promise<AdminTicketCoverReconciliation> {
  return getAdminApiClient().get({
    path: `/api/v2/admin/tickets/${encodeURIComponent(ticketId)}/cover-reconciliation`,
    schema: adminTicketCoverReconciliationSchema,
  });
}

export type AdminEventCoverReversal = z.infer<typeof adminEventCoverReversalResponseSchema>;

export function reverseTicketCoverRedemption(
  ticketId: string,
  captureEntryId: string,
  reason: string,
): Promise<AdminEventCoverReversal> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/tickets/${encodeURIComponent(ticketId)}/cover-redemptions/${encodeURIComponent(captureEntryId)}/reverse`,
    body: { reason },
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: adminEventCoverReversalResponseSchema,
  });
}

const adminTransferFreezeResponseSchema = z.object({
  id: z.string(),
  entitlementId: z.string(),
  eventId: z.string(),
  status: z.enum(['frozen', 'expired']),
  resolvedAt: z.iso.datetime(),
});

const adminTransferReleaseResponseSchema = z.object({
  id: z.string(),
  entitlementId: z.string(),
  eventId: z.string(),
  status: z.literal('frozen'),
  lockReleased: z.literal(true),
});

export function freezeTicketTransfer(transferId: string, reason: string) {
  return getAdminApiClient().post({
    path: `/api/v2/admin/ticket-transfers/${encodeURIComponent(transferId)}/freeze`,
    body: { reason },
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: adminTransferFreezeResponseSchema,
  });
}

export function releaseFrozenTicketTransfer(transferId: string, reason: string) {
  return getAdminApiClient().post({
    path: `/api/v2/admin/ticket-transfers/${encodeURIComponent(transferId)}/release`,
    body: { reason },
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: adminTransferReleaseResponseSchema,
  });
}

const complimentaryAllocationSchema = z.object({
  id: z.string(),
  eventId: z.string(),
  organizationId: z.string(),
  tierId: z.string(),
  category: z.enum(['artist', 'staff', 'sponsor', 'press', 'influencer']),
  reason: z.string(),
  quota: z.number().int(),
  claimedCount: z.number().int(),
  status: z.enum(['active', 'closed']),
  expiresAt: z.iso.datetime().nullable(),
  createdBy: z.string(),
  createdAt: z.iso.datetime(),
});
const complimentaryAllocationPageSchema = z.object({
  items: z.array(complimentaryAllocationSchema),
  pageInfo: z.object({
    page: z.number(),
    pageSize: z.number(),
    total: z.number(),
    hasNextPage: z.boolean(),
  }),
});
const complimentaryIssueSchema = z.object({
  allocation: complimentaryAllocationSchema,
  claim: z.object({
    id: z.string(),
    recipientUserId: z.string(),
    holderName: z.string(),
    status: z.string(),
  }),
  orderId: z.string(),
  entitlements: z.array(z.object({ id: z.string(), unitKind: z.literal('complimentary') }).loose()),
});
export type AdminComplimentaryAllocation = z.infer<typeof complimentaryAllocationSchema>;

export function listComplimentaryAllocations(eventId: string) {
  return getAdminApiClient().get({
    path: `/api/v2/admin/events/${encodeURIComponent(eventId)}/complimentary-allocations`,
    query: { limit: 100 },
    schema: complimentaryAllocationPageSchema,
  });
}

export function createComplimentaryAllocation(input: {
  eventId: string;
  tierId: string;
  category: AdminComplimentaryAllocation['category'];
  reason: string;
  quota: number;
}) {
  const { eventId, ...body } = input;
  return getAdminApiClient().post({
    path: `/api/v2/admin/events/${encodeURIComponent(eventId)}/complimentary-allocations`,
    body,
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: complimentaryAllocationSchema,
  });
}

export function issueComplimentaryClaim(input: {
  allocationId: string;
  recipientUserId: string;
  holderName: string;
}) {
  return getAdminApiClient().post({
    path: `/api/v2/admin/complimentary-allocations/${encodeURIComponent(input.allocationId)}/claims`,
    body: { recipientUserId: input.recipientUserId, holderName: input.holderName },
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: complimentaryIssueSchema,
  });
}

export function revokeComplimentaryClaim(claimId: string, reason: string) {
  return getAdminApiClient().post({
    path: `/api/v2/admin/complimentary-claims/${encodeURIComponent(claimId)}/revoke`,
    body: { reason },
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: z.object({
      claimId: z.string(),
      claimStatus: z.literal('revoked'),
      entitlementId: z.string(),
      entitlementStatus: z.literal('void'),
    }),
  });
}

const waitlistOfferResultSchema = z.union([
  z.object({ offered: z.literal(false) }),
  z.object({
    entry: z
      .object({
        id: z.string(),
        status: z.literal('offered'),
        offerExpiresAt: z.iso.datetime(),
      })
      .loose(),
    holdId: z.string(),
    expiresAt: z.iso.datetime(),
    pricing: checkoutQuoteResponseSchema,
  }),
]);

export function offerNextWaitlistedGuest(eventId: string, tierId: string) {
  return getAdminApiClient().post({
    path: `/api/v2/admin/events/${encodeURIComponent(eventId)}/tiers/${encodeURIComponent(tierId)}/waitlist/offer-next`,
    body: {},
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: waitlistOfferResultSchema,
  });
}

const adminWaitlistPageSchema = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      eventId: z.string(),
      organizationId: z.string(),
      tierId: z.string(),
      sequence: z.number().int().positive(),
      status: z.enum(['waiting', 'offered', 'accepted', 'expired', 'cancelled']),
      offeredAt: z.iso.datetime().nullable(),
      offerExpiresAt: z.iso.datetime().nullable(),
      resolvedAt: z.iso.datetime().nullable(),
    }),
  ),
  pageInfo: z.object({
    page: z.number(),
    pageSize: z.number(),
    total: z.number(),
    hasNextPage: z.boolean(),
    nextCursor: z.string().nullable(),
  }),
});

export function listWaitlistForAdmin(
  eventId: string,
  tierId: string,
  cursor: string | null = null,
) {
  return getAdminApiClient().get({
    path: `/api/v2/admin/events/${encodeURIComponent(eventId)}/tiers/${encodeURIComponent(tierId)}/waitlist`,
    query: { limit: 100, ...(cursor ? { cursor } : {}) },
    schema: adminWaitlistPageSchema,
  });
}

export const TICKET_STATUSES: readonly TicketStatus[] = adminTicketDtoSchema.shape.status.options;

/* ─── Promotions (cross-event promo code list) ─────────────────────────────── */

export type AdminPromoPage = z.infer<typeof adminPromoListResponseSchema>;
export type AdminPromo = z.infer<typeof adminPromoDtoSchema>;

export function listPromotions(params: AdminListParams = {}): Promise<AdminPromoPage> {
  return getAdminApiClient().get({
    path: '/api/v2/admin/promotions',
    query: listQuery(params),
    schema: adminPromoListResponseSchema,
  });
}

/* ─── Promoters (cross-event commission assignment list) ───────────────────── */

export type AdminPromoterAssignmentPage = z.infer<typeof adminPromoterAssignmentListResponseSchema>;
export type AdminPromoterAssignment = z.infer<typeof adminPromoterAssignmentDtoSchema>;

export function listPromoterAssignments(
  params: AdminListParams = {},
): Promise<AdminPromoterAssignmentPage> {
  return getAdminApiClient().get({
    path: '/api/v2/admin/promoters',
    query: listQuery(params),
    schema: adminPromoterAssignmentListResponseSchema,
  });
}

export function listPromoterReferralLinks(
  promoterId: string,
  limit = 50,
): Promise<AdminPromoterReferralLinkPage> {
  return getAdminApiClient().get({
    path: `/api/v2/admin/promoters/${promoterId}/referral-links`,
    query: { limit },
    schema: adminPromoterReferralLinkListResponseSchema,
  });
}

export function listPromoterRiskFlags(promoterId: string) {
  return getAdminApiClient().get({
    path: `/api/v2/admin/promoters/${promoterId}/risk-flags`,
    schema: adminPromoterRiskFlagsResponseSchema,
  });
}

export function deactivatePromoterReferralLink(linkId: string, reason: string) {
  return getAdminApiClient().post({
    path: `/api/v2/admin/promoter-links/${linkId}/deactivate`,
    body: adminPromoterSuspendRequestSchema.parse({ reason }),
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: adminPromoterReferralLinkActionResponseSchema,
  });
}

export const PROMOTER_ASSIGNMENT_STATUSES: readonly PromoterAssignmentStatus[] = [
  'active',
  'ended',
  'suspended',
];

export type AdminPromoterActionResponse = z.infer<typeof adminPromoterActionResponseSchema>;

/**
 * Suspends every assignment a promoter (an org member) currently holds —
 * PROMOTER_SUSPEND is a TIER2 direct command, idempotent (a repeat suspend
 * is a no-op returning `affectedAssignments: 0`). The gateway requires a reason.
 */
export function suspendPromoter(
  promoterId: string,
  reason: string,
): Promise<AdminPromoterActionResponse> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/promoters/${promoterId}/suspend`,
    body: adminPromoterSuspendRequestSchema.parse({ reason }),
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: adminPromoterActionResponseSchema,
  });
}

/** Reverses `suspendPromoter` — PROMOTER_REINSTATE is a TIER2 direct command. */
export function reinstatePromoter(
  promoterId: string,
  reason: string,
): Promise<AdminPromoterActionResponse> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/promoters/${promoterId}/reinstate`,
    body: adminPromoterSuspendRequestSchema.parse({ reason }),
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: adminPromoterActionResponseSchema,
  });
}

/* ─── Admins ───────────────────────────────────────────────────────────────── */

export function listAdmins(params: AdminListParams = {}): Promise<AdminPage> {
  return getAdminApiClient().get({
    path: '/api/v2/admin/admins',
    query: listQuery(params),
    schema: adminPageSchema,
  });
}

export function revokeAdmin(adminId: string): Promise<z.infer<typeof platformAdminDtoSchema>> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/admins/${adminId}/revoke`,
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: platformAdminDtoSchema,
  });
}

export type { AdminRole };

/* ─── Audit trail ──────────────────────────────────────────────────────────── */

export function listAudit(params: AdminListParams = {}): Promise<AdminAuditPage> {
  return getAdminApiClient().get({
    path: '/api/v2/admin/audit',
    query: listQuery(params),
    schema: adminAuditPageSchema,
  });
}

export const ADMIN_AUDIT_ACTIONS = [
  'EVENT_PAUSE',
  'EVENT_RESUME',
  'ONBOARDING_APPROVE',
  'VENUE_SUSPEND',
  'VENUE_REINSTATE',
  'ORGANIZATION_SUSPEND',
  'ORGANIZATION_REINSTATE',
  'FINANCIAL_REFUND',
  'PAYOUT_BATCH_RUN',
  'DISPUTE_RESOLVE',
  'USER_BAN',
  'USER_UNBAN',
  'PAYOUT_FREEZE',
  'PAYOUT_RELEASE',
  'ADMIN_PROVISION',
  'ADMIN_ROLE_UPDATE',
  'COMMISSION_ADJUST',
  'PROMOTER_SUSPEND',
  'PROMOTER_REINSTATE',
  'PROMOTER_LINK_DEACTIVATE',
] satisfies AdminAction[];

export const ADMIN_ROLES = ['super', 'admin', 'ops', 'finance', 'support'] satisfies AdminRole[];

export const PROPOSAL_STATUSES = [
  'pending',
  'approved',
  'rejected',
  'cancelled',
] satisfies ProposalStatus[];

export const ONBOARDING_STATUSES = [
  'submitted',
  'changes_requested',
  'approved',
  'rejected',
] satisfies OnboardingStatus[];

export const REFUND_STATUSES = [
  'pending',
  'approved',
  'executing',
  'rejected',
  'settled',
  'failed',
] satisfies AdminRefundRequestStatus[];

/**
 * `type` stays open text here: an unknown record type must show up as a plain
 * result, not make the whole search fail, when the API ships a type first.
 */
const lookupResponseSchema = adminLookupResponseSchema.extend({
  items: z.array(adminLookupResultItemSchema.extend({ type: z.string() })),
});
export type LookupResponse = z.infer<typeof lookupResponseSchema>;

/** Finds records by name, email, booking reference or exact ID. */
export function globalLookup(query: string): Promise<LookupResponse> {
  return getAdminApiClient().get({
    path: '/api/v2/admin/lookup',
    query: { q: query },
    schema: lookupResponseSchema,
  });
}

/** Platform-wide revenue/ticket/event summary. Bounded scan — see backend doc comment. */
export function getAnalyticsSummary(): Promise<z.infer<typeof adminAnalyticsSummaryDtoSchema>> {
  return getAdminApiClient().get({
    path: '/api/v2/admin/analytics',
    schema: adminAnalyticsSummaryDtoSchema,
  });
}

/* ─── Platform settings (Phase 7 editor) ───────────────────────────────────── */

export type PlatformSettings = z.infer<typeof platformSettingsDtoSchema>;

export function getPlatformSettings(): Promise<PlatformSettings> {
  return getAdminApiClient().get({
    path: '/api/v2/admin/settings/platform',
    schema: platformSettingsDtoSchema,
  });
}

/** Merge-update: only supplied fields are overwritten (idempotency-keyed). */
export function updatePlatformSettings(
  patch: z.infer<typeof platformSettingsUpdateRequestSchema>,
): Promise<PlatformSettings> {
  return getAdminApiClient().put({
    path: '/api/v2/admin/settings/platform',
    body: platformSettingsUpdateRequestSchema.parse(patch),
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: platformSettingsDtoSchema,
  });
}

/* ─── System health ───────────────────────────────────────────────────────────
 * Not part of the frozen `@c1rcle/contracts` wire — `/internal/*` are ops/probe
 * endpoints (unauthenticated by design, same ones a load balancer polls), not
 * business contract routes, so their schemas live here rather than in the
 * generated contracts package. Real checks only: v1's health screen claimed a
 * "Vision AI Node" and "CDN Edge" status that didn't exist anywhere in the
 * codebase (see the V1 audit doc) — this surfaces exactly what
 * `createReadinessChecks` actually checks (Firestore, storage, Redis, payment
 * provider config), nothing invented for the UI.
 */
const readinessResponseSchema = z.object({
  ok: z.boolean(),
  checks: z.record(z.string(), z.enum(['up', 'down'])),
});

const versionResponseSchema = z.object({
  version: z.string(),
  buildSha: z.string(),
  commit: z.string(),
  startedAt: z.string(),
});

/**
 * Both routes below call this app's own `/api/health/*` BFF, not the gateway
 * directly: the gateway's `/api/v2/internal/{readiness,version}` are
 * deliberately locked behind a shared-secret header at the nginx edge (a
 * browser can never legitimately hold that secret), so the BFF route holds
 * it server-side and forwards the response same-origin. The BFF relays the
 * gateway's body with 200 even when readiness itself is failing, so a
 * dependency that is down shows up in `checks` rather than as an error.
 */
export function getSystemReadiness(): Promise<z.infer<typeof readinessResponseSchema>> {
  return getAdminBffClient().get({
    path: '/api/health/readiness',
    schema: readinessResponseSchema,
    retries: 0,
  });
}

export function getSystemVersion(): Promise<z.infer<typeof versionResponseSchema>> {
  return getAdminBffClient().get({
    path: '/api/health/version',
    schema: versionResponseSchema,
    retries: 0,
  });
}

/* ─── Directory (venues / events / hosts / users) ─────────────────────────── */

export type AdminVenuePage = z.infer<typeof adminVenueListResponseSchema>;

export function listVenues(params: AdminListParams = {}): Promise<AdminVenuePage> {
  return getAdminApiClient().get({
    path: '/api/v2/admin/venues',
    query: listQuery(params),
    schema: adminVenueListResponseSchema,
  });
}

/** Suspends a venue outright — VENUE_SUSPEND is a TIER2 command (no proposal). */
export function suspendVenue(venueId: string): Promise<z.infer<typeof adminVenueDtoSchema>> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/venues/${venueId}/suspend`,
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: adminVenueDtoSchema,
  });
}

/** Reinstates a suspended venue — VENUE_REINSTATE is a TIER2 command (no proposal). */
export function reinstateVenue(venueId: string): Promise<z.infer<typeof adminVenueDtoSchema>> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/venues/${venueId}/reinstate`,
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: adminVenueDtoSchema,
  });
}

export type AdminEventPage = z.infer<typeof adminEventListResponseSchema>;

export function listEvents(params: AdminListParams = {}): Promise<AdminEventPage> {
  return getAdminApiClient().get({
    path: '/api/v2/admin/events',
    query: listQuery(params),
    schema: adminEventListResponseSchema,
  });
}

/**
 * Admin pause/resume override — EVENT_PAUSE/EVENT_RESUME are TIER1 (any
 * active admin, merely logged). `pauseEvent` sets `adminOverride: true`
 * so the partner UI can tell an admin halt apart from a self-pause.
 */
export function pauseEvent(eventId: string): Promise<z.infer<typeof adminEventDtoSchema>> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/events/${eventId}/pause`,
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: adminEventDtoSchema,
  });
}

export function resumeEvent(eventId: string): Promise<z.infer<typeof adminEventDtoSchema>> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/events/${eventId}/resume`,
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: adminEventDtoSchema,
  });
}

/**
 * Admin force-complete — EVENT_FORCE_PAUSE is TIER1 (any active admin, merely
 * logged). The admin-only FSM edge that force-ends a past event whose lifecycle
 * never transitioned on its own (a `published` event whose sales window closed,
 * a `started` event that never hit `ended`). Stamps `adminOverride: true`.
 */
export function forceCompleteEvent(eventId: string): Promise<z.infer<typeof adminEventDtoSchema>> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/events/${eventId}/force-complete`,
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: adminEventDtoSchema,
  });
}

export type AdminHostPage = z.infer<typeof adminHostListResponseSchema>;

export function listHosts(params: AdminListParams = {}): Promise<AdminHostPage> {
  return getAdminApiClient().get({
    path: '/api/v2/admin/hosts',
    query: listQuery(params),
    schema: adminHostListResponseSchema,
  });
}

/**
 * Suspend/reinstate an organization — host/venue/promoter are capabilities
 * on an org's members in v2, not separate entity types, so this single pair
 * of TIER2 commands covers what v1 called host-suspend/promoter-suspend.
 */
export function suspendOrganization(
  organizationId: string,
): Promise<z.infer<typeof adminHostDtoSchema>> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/organizations/${organizationId}/suspend`,
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: adminHostDtoSchema,
  });
}

export function reinstateOrganization(
  organizationId: string,
): Promise<z.infer<typeof adminHostDtoSchema>> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/organizations/${organizationId}/reinstate`,
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: adminHostDtoSchema,
  });
}

export type AdminUserPage = z.infer<typeof adminUserListResponseSchema>;

export function listUsers(params: AdminListParams = {}): Promise<AdminUserPage> {
  return getAdminApiClient().get({
    path: '/api/v2/admin/users',
    query: listQuery(params),
    schema: adminUserListResponseSchema,
  });
}

/** Bans a user outright — USER_BAN is a TIER2 command (no proposal). */
export function banUser(
  userId: string,
  reason?: string,
): Promise<z.infer<typeof adminUserDtoSchema>> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/users/${userId}/ban`,
    body: reason === undefined || reason === '' ? undefined : { reason },
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: adminUserDtoSchema,
  });
}

/** Reverses `banUser` — USER_UNBAN is a TIER2 command (no proposal). */
export function unbanUser(userId: string): Promise<z.infer<typeof adminUserDtoSchema>> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/users/${userId}/unban`,
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: adminUserDtoSchema,
  });
}

/* ─── Payouts (administrative control desk) ───────────────────────────────── */

export type AdminPayoutPage = z.infer<typeof payoutListResponseSchema>;

export function listPayouts(params: AdminListParams = {}): Promise<AdminPayoutPage> {
  return getAdminApiClient().get({
    path: '/api/v2/admin/payouts',
    query: listQuery(params),
    schema: payoutListResponseSchema,
  });
}

/**
 * Freeze/release are TIER3 (dual control) — they execute from an approved
 * PAYOUT_FREEZE / PAYOUT_RELEASE proposal. The desk raises the proposal, a
 * second admin approves it, then calls execute on the approved proposal.
 */
export function freezePayoutFromProposal(
  proposalId: string,
): Promise<z.infer<typeof payoutResponseSchema>> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/proposals/${proposalId}/freeze-payout`,
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: payoutResponseSchema,
  });
}

export function releasePayoutFromProposal(
  proposalId: string,
): Promise<z.infer<typeof payoutResponseSchema>> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/proposals/${proposalId}/release-payout`,
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: payoutResponseSchema,
  });
}

export function isPayoutProposalAction(action: AdminAction): boolean {
  return action === 'PAYOUT_FREEZE' || action === 'PAYOUT_RELEASE';
}

/**
 * Executes an approved freeze/release proposal — the second half of the
 * dual-control flow (first half: raise + approve on the Proposals desk).
 */
export function executePayoutProposal(
  proposal: z.infer<typeof proposedActionDtoSchema>,
): Promise<z.infer<typeof payoutResponseSchema>> {
  return proposal.action === 'PAYOUT_FREEZE'
    ? freezePayoutFromProposal(proposal.id)
    : releasePayoutFromProposal(proposal.id);
}

/** PAIR_BATCH_RUN is a TIER2 direct command — no proposal needed. */
export function runPayoutBatch(
  payoutIds: string[],
): Promise<z.infer<typeof payoutBatchResultSchema>> {
  return getAdminApiClient().post({
    path: '/api/v2/admin/payouts/batch-run',
    body: runPayoutBatchSchema.parse({ payoutIds }),
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: payoutBatchResultSchema,
  });
}

export function completeManualPayout(
  payoutId: string,
  input: z.infer<typeof completeManualPayoutSchema>,
): Promise<z.infer<typeof payoutResponseSchema>> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/payouts/${payoutId}/complete`,
    body: completeManualPayoutSchema.parse(input),
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: payoutResponseSchema,
  });
}

export const PAYOUT_STATUSES = [
  'requested',
  'processing',
  'paid',
  'failed',
  'frozen',
] satisfies AdminPayoutStatus[];

/* ─── Financial reconciliation ───────────────────────────────────────────── */

export type ReconciliationDiscrepancyState = z.infer<typeof reconciliationDiscrepancyStateSchema>;
export type ReconciliationDiscrepancyPage = z.infer<
  typeof reconciliationDiscrepancyListResponseSchema
>;

export function listReconciliationDiscrepancies(
  params: AdminListParams = {},
): Promise<ReconciliationDiscrepancyPage> {
  return getAdminApiClient().get({
    path: '/api/v2/admin/reconciliation/discrepancies',
    query: listQuery(params),
    schema: reconciliationDiscrepancyListResponseSchema,
  });
}

export type ReconciliationRunPage = z.infer<typeof reconciliationRunListResponseSchema>;

export function listReconciliationRuns(
  params: AdminListParams = {},
): Promise<ReconciliationRunPage> {
  return getAdminApiClient().get({
    path: '/api/v2/admin/reconciliation/runs',
    query: listQuery(params),
    schema: reconciliationRunListResponseSchema,
  });
}

export function runReconciliation(): Promise<z.infer<typeof reconciliationRunDtoSchema>> {
  return getAdminApiClient().post({
    path: '/api/v2/admin/reconciliation/runs',
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: reconciliationRunDtoSchema,
  });
}

export function retryReconciliationDiscrepancy(
  discrepancyId: string,
): Promise<z.infer<typeof reconciliationRunDtoSchema>> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/reconciliation/discrepancies/${discrepancyId}/retry`,
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: reconciliationRunDtoSchema,
  });
}

export function resolveReconciliationDiscrepancy(
  discrepancyId: string,
  reason: string,
): Promise<ReconciliationDiscrepancyPage['items'][number]> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/reconciliation/discrepancies/${discrepancyId}/resolve`,
    body: resolveReconciliationDiscrepancySchema.parse({ reason }),
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: reconciliationDiscrepancyDtoSchema,
  });
}

export type ProviderChargebackPage = z.infer<typeof providerChargebackListResponseSchema>;

export function listProviderChargebacks(
  params: AdminListParams = {},
): Promise<ProviderChargebackPage> {
  return getAdminApiClient().get({
    path: '/api/v2/admin/chargebacks',
    query: listQuery(params),
    schema: providerChargebackListResponseSchema,
  });
}

export function postApprovedFinancialAdjustment(
  proposalId: string,
): Promise<z.infer<typeof financialAdjustmentResultSchema>> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/proposals/${proposalId}/post-financial-adjustment`,
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: financialAdjustmentResultSchema,
  });
}

/* ─── Support desk (Phase 7 tickets) ──────────────────────────────────────── */

export type AdminSupportTicketPage = z.infer<typeof supportTicketListResponseSchema>;
export type AdminSupportTicket = z.infer<typeof supportTicketDtoSchema>;

/** Ticket queues, derived from the wire schema so the enum can never drift. */
export const SUPPORT_TICKET_STATUSES: readonly SupportTicketStatus[] =
  supportTicketDtoSchema.shape.status.options;
export const SUPPORT_TICKET_PRIORITIES: readonly SupportTicketPriority[] =
  supportTicketDtoSchema.shape.priority.options;
export const SUPPORT_TICKET_CATEGORIES: readonly SupportTicketCategory[] =
  supportTicketDtoSchema.shape.category.options;

/** Same parameters as every other list; this endpoint names the search `search`. */
export function listSupportTickets({
  q,
  ...params
}: AdminListParams = {}): Promise<AdminSupportTicketPage> {
  return getAdminApiClient().get({
    path: '/api/v2/admin/support/tickets',
    query: listQuery({ ...params, search: q }),
    schema: supportTicketListResponseSchema,
  });
}

export function getSupportTicket(ticketId: string): Promise<AdminSupportTicket> {
  return getAdminApiClient().get({
    path: `/api/v2/admin/support/tickets/${ticketId}`,
    schema: supportTicketDtoSchema,
  });
}

/** Every desk mutation is idempotency-keyed — a retry replays, never double-executes. */

export function assignSupportTicket(
  ticketId: string,
  userId: string,
  name: string,
): Promise<AdminSupportTicket> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/support/tickets/${ticketId}/assign`,
    body: assignSupportTicketSchema.parse({ userId, name }),
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: supportTicketDtoSchema,
  });
}

export function changeSupportTicketPriority(
  ticketId: string,
  priority: SupportTicketPriority,
): Promise<AdminSupportTicket> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/support/tickets/${ticketId}/priority`,
    body: changeSupportTicketPrioritySchema.parse({ priority }),
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: supportTicketDtoSchema,
  });
}

export function sendAdminSupportReply(
  ticketId: string,
  content: string,
): Promise<AdminSupportTicket> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/support/tickets/${ticketId}/reply`,
    body: supportTicketMessageSchema.parse({ content }),
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: supportTicketDtoSchema,
  });
}

export function addSupportInternalNote(
  ticketId: string,
  content: string,
): Promise<AdminSupportTicket> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/support/tickets/${ticketId}/notes`,
    body: supportTicketMessageSchema.parse({ content }),
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: supportTicketDtoSchema,
  });
}

export interface SupportTicketLinkInput {
  readonly venueId?: string;
  readonly eventId?: string;
  readonly orderId?: string;
  readonly organizationId?: string;
  readonly userId?: string;
}

export function linkSupportTicket(
  ticketId: string,
  links: SupportTicketLinkInput,
): Promise<AdminSupportTicket> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/support/tickets/${ticketId}/link`,
    body: supportTicketLinkSchema.parse(links),
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: supportTicketDtoSchema,
  });
}

export function resolveSupportTicket(
  ticketId: string,
  reason: string,
): Promise<AdminSupportTicket> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/support/tickets/${ticketId}/resolve`,
    body: resolveSupportTicketSchema.parse({ reason }),
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: supportTicketDtoSchema,
  });
}

export function mergeSupportTicket(
  ticketId: string,
  duplicateTicketId: string,
): Promise<AdminSupportTicket> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/support/tickets/${ticketId}/merge`,
    body: mergeSupportTicketSchema.parse({ duplicateTicketId }),
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: supportTicketDtoSchema,
  });
}

export function escalateSupportTicket(ticketId: string): Promise<AdminSupportTicket> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/support/tickets/${ticketId}/escalate`,
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: supportTicketDtoSchema,
  });
}

export function closeSupportTicket(ticketId: string): Promise<AdminSupportTicket> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/support/tickets/${ticketId}/close`,
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: supportTicketDtoSchema,
  });
}

export function reopenSupportTicket(ticketId: string): Promise<AdminSupportTicket> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/support/tickets/${ticketId}/reopen`,
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: supportTicketDtoSchema,
  });
}

export function restoreSupportTicket(ticketId: string): Promise<AdminSupportTicket> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/support/tickets/${ticketId}/restore`,
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: supportTicketDtoSchema,
  });
}

/** Soft-deletes a ticket (kept for audit). Deleted tickets are hidden unless `includeDeleted`. */
export function deleteSupportTicket(ticketId: string): Promise<AdminSupportTicket> {
  return getAdminApiClient().delete({
    path: `/api/v2/admin/support/tickets/${ticketId}`,
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: supportTicketDtoSchema,
  });
}

/* ─── Commissions (platform fee per organization, TIER3 dual control) ─────── */

/**
 * `platformFeePercent` is a whole-number percent (0–100) — the domain model's
 * only constraint (see `adjustPlatformFeePercent`). The desk raises a
 * COMMISSION_ADJUST proposal, a second admin approves it on the Proposals
 * desk, then execution applies the new rate from the proposal payload.
 */
export interface CommissionAdjustInput {
  readonly organizationId: string;
  readonly newRatePercent: number;
  readonly reason: string;
}

export function raiseCommissionAdjustProposal(
  input: CommissionAdjustInput,
): Promise<z.infer<typeof proposedActionDtoSchema>> {
  return raiseProposal({
    action: 'COMMISSION_ADJUST',
    reason: input.reason,
    payload: {
      organizationId: input.organizationId,
      platformFeePercent: input.newRatePercent,
    },
  });
}

export function isCommissionAction(action: AdminAction): boolean {
  return action === 'COMMISSION_ADJUST';
}

/** Executes an approved COMMISSION_ADJUST proposal — the second admin step. */
export function adjustCommissionFromProposal(
  proposalId: string,
): Promise<z.infer<typeof adminHostDtoSchema>> {
  return getAdminApiClient().post({
    path: `/api/v2/admin/proposals/${proposalId}/adjust-commission`,
    headers: { 'idempotency-key': newIdempotencyKey() },
    schema: adminHostDtoSchema,
  });
}

/* ─── Audit CSV export ─────────────────────────────────────────────────────── */

/**
 * Downloads the CSV export. The api-client's `fetchText` returns the raw body
 * so we can hand it to a blob without a JSON schema being involved.
 */
export async function exportAuditCsv(fileName = 'admin-audit.csv'): Promise<void> {
  const csv = await getAdminApiClient().fetchText({
    path: '/api/v2/admin/audit/export.csv',
  });
  downloadCsv(csv, fileName);
}

/**
 * User directory CSV export — email is redacted server-side for
 * non-super/non-finance admins, same rule v1 used.
 */
export async function exportUsersCsv(fileName = 'users.csv'): Promise<void> {
  const csv = await getAdminApiClient().fetchText({
    path: '/api/v2/admin/users/export.csv',
  });
  downloadCsv(csv, fileName);
}

export async function exportVenuesCsv(fileName = 'venues.csv'): Promise<void> {
  const csv = await getAdminApiClient().fetchText({
    path: '/api/v2/admin/venues/export.csv',
  });
  downloadCsv(csv, fileName);
}

export async function exportEventsCsv(fileName = 'events.csv'): Promise<void> {
  const csv = await getAdminApiClient().fetchText({
    path: '/api/v2/admin/events/export.csv',
  });
  downloadCsv(csv, fileName);
}

export async function exportHostsCsv(fileName = 'hosts.csv'): Promise<void> {
  const csv = await getAdminApiClient().fetchText({
    path: '/api/v2/admin/hosts/export.csv',
  });
  downloadCsv(csv, fileName);
}

export async function exportPromotersCsv(fileName = 'promoters.csv'): Promise<void> {
  const csv = await getAdminApiClient().fetchText({
    path: '/api/v2/admin/promoters/export.csv',
  });
  downloadCsv(csv, fileName);
}

export async function exportOrdersCsv(fileName = 'orders.csv'): Promise<void> {
  const csv = await getAdminApiClient().fetchText({
    path: '/api/v2/admin/orders/export.csv',
  });
  downloadCsv(csv, fileName);
}

export async function exportTicketsCsv(fileName = 'tickets.csv'): Promise<void> {
  const csv = await getAdminApiClient().fetchText({
    path: '/api/v2/admin/tickets/export.csv',
  });
  downloadCsv(csv, fileName);
}

export async function exportPromotionsCsv(fileName = 'promotions.csv'): Promise<void> {
  const csv = await getAdminApiClient().fetchText({
    path: '/api/v2/admin/promotions/export.csv',
  });
  downloadCsv(csv, fileName);
}

export async function exportRefundsCsv(fileName = 'refunds.csv'): Promise<void> {
  const csv = await getAdminApiClient().fetchText({
    path: '/api/v2/admin/refunds/export.csv',
  });
  downloadCsv(csv, fileName);
}

function downloadCsv(csv: string, fileName: string): void {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
