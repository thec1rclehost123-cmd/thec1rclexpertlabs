'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { isApiClientError } from '@c1rcle/api-client';

import { PageContainer } from '@/components/partner-v3/PagePrimitives';
import { ErrorState, LoadingState } from '@/components/partner-v3/States';
import { useDashboardAuth } from '@/components/providers/DashboardAuthProvider';
import { describeApiError } from '@/lib/api/describe-error';
import {
  resolvePartnershipRequest,
  resolvePromoterRequest,
  sendPartnershipRequest,
  sendPromoterConnectionRequest,
} from '@/lib/api/partner-actions';
import {
  getHostPartnersData,
  getPromoterPartnersData,
  getVenuePartnersData,
} from '@/lib/api/partner-data';

import { HostPartnersScreen } from './HostPartnersScreen';
import { PromoterPartnersScreen } from './PromoterPartnersScreen';
import { VenuePartnersScreen } from './VenuePartnersScreen';

import type {
  HostPartnersData,
  PartnerDiscoverView,
  PartnerRelationship,
  PartnerRequest,
  PartnerSegment,
  PartnerSubView,
  PromoterPartnerFilter,
  PromoterPartnerRecord,
  PromoterPartnersData,
  PromoterPartnerTab,
  StaffInvite,
  StaffMember,
  VenuePartnersData,
} from '@/data/partner-data-source';

type Studio = 'venue' | 'host' | 'promoter';

type LoadState =
  | { readonly status: 'loading' }
  | { readonly status: 'missing-org' }
  | { readonly status: 'error'; readonly message: string }
  | { readonly status: 'ready' };

function errorMessage(error: unknown): string {
  return describeApiError(error, 'Something went wrong. Please try again.');
}

const CONNECT_FALLBACK = 'Could not connect. Please try again.';

/**
 * Connect failures are shown on the partner's card, so they must read as a
 * sentence about that partner — never the gateway's raw "Organization <uuid>
 * not found" (leaks internal ids) or idempotency-key details.
 */
function connectErrorMessage(error: unknown): string {
  if (!isApiClientError(error)) {
    // Our own pre-flight checks ("Select a venue or host…") are safe copy.
    return error instanceof Error && error.message ? error.message : CONNECT_FALLBACK;
  }
  if (error.status === 404 || error.code === 'not_found') {
    return 'This partner is not available right now.';
  }
  if (error.status === 409 || error.code === 'conflict') {
    return "We couldn't confirm your request. Refresh and check Pending.";
  }
  if (error.status === 400) {
    // e.g. "already exists" — the gateway's own sentence is the useful part.
    return errorMessage(error);
  }
  return CONNECT_FALLBACK;
}

/**
 * Client-only partners loader. All partner rows (venues, hosts, promoters)
 * come from the backend (`partnerships` + `promoter-connections` +
 * `discover-partners`); there is deliberately no fixture/dummy
 * fallback — an empty database renders empty states, never
 * fabricated profiles.
 */
export function StudioPartnersClient({
  studio,
  segment,
  subView,
  search,
  discoverView,
  profileId,
  promoterTab,
  promoterFilter,
}: {
  readonly studio: Studio;
  readonly segment: PartnerSegment;
  readonly subView: PartnerSubView;
  readonly search: string;
  readonly discoverView: PartnerDiscoverView;
  readonly profileId?: string;
  readonly promoterTab: PromoterPartnerTab;
  readonly promoterFilter: PromoterPartnerFilter;
}) {
  const auth = useDashboardAuth();
  const currentRole = auth.profile?.activeMembership?.role;
  const isOrgAdmin = currentRole === 'admin' || currentRole === 'owner';
  const activeOrganizationId = auth.profile?.activeMembership?.partnerId;
  const currentUserId = auth.profile?.uid;
  const currentUserEmail = auth.profile?.email ?? undefined;

  const [venueData, setVenueData] = useState<VenuePartnersData | null>(null);
  const [hostData, setHostData] = useState<HostPartnersData | null>(null);
  const [promoterData, setPromoterData] = useState<PromoterPartnersData | null>(null);
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [retryCount, setRetryCount] = useState(0);
  const [pendingRequestId, setPendingRequestId] = useState<string | null>(null);
  const [pendingRequestAction, setPendingRequestAction] = useState<'approve' | 'reject' | null>(
    null,
  );
  const [requestErrorId, setRequestErrorId] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [connectingPartnerId, setConnectingPartnerId] = useState<string | null>(null);
  const [connectErrorId, setConnectErrorId] = useState<string | null>(null);
  const [connectError, setConnectError] = useState<string | null>(null);
  const [revokingInviteId, setRevokingInviteId] = useState<string | null>(null);
  const [revokeErrorId, setRevokeErrorId] = useState<string | null>(null);
  const [revokeError, setRevokeError] = useState<string | null>(null);
  const [revokingMemberId, setRevokingMemberId] = useState<string | null>(null);
  const [revokeAccessErrorId, setRevokeAccessErrorId] = useState<string | null>(null);
  const [revokeAccessError, setRevokeAccessError] = useState<string | null>(null);
  // B2: one Idempotency-Key per user intent (e.g. `requestId:approve`). A
  // retry of the same gesture reuses the same key so a partial server-side
  // write can never be double-applied via a fresh key.
  const intentKeysRef = useRef(new Map<string, string>());
  const intentKey = (intent: string): string => {
    let key = intentKeysRef.current.get(intent);
    if (!key) {
      key = crypto.randomUUID();
      intentKeysRef.current.set(intent, key);
    }
    return key;
  };

  const { city, sort, page } = discoverView;
  useEffect(() => {
    let mounted = true;
    const discoverKind =
      subView !== 'discover' || segment === 'staff'
        ? null
        : segment === 'promoters'
          ? 'promoter'
          : segment === 'venues'
            ? 'venue'
            : 'host';
    const active = discoverKind ? ({ kind: discoverKind, city, sort, page } as const) : undefined;
    async function load() {
      try {
        if (studio === 'venue') {
          const data = await getVenuePartnersData(search, active);
          if (mounted) {
            setVenueData(data);
            setState({ status: 'ready' });
          }
        } else if (studio === 'host') {
          const data = await getHostPartnersData(search, active);
          if (mounted) {
            setHostData(data);
            setState({ status: 'ready' });
          }
        } else {
          const data = await getPromoterPartnersData(search);
          if (mounted) {
            setPromoterData(data);
            setState({ status: 'ready' });
          }
        }
      } catch (error) {
        if (!mounted) return;
        const message = error instanceof Error ? error.message : String(error);
        if (message === 'No active organization selected') {
          setState({ status: 'missing-org' });
        } else {
          setState({ status: 'error', message });
        }
      }
    }
    void load();
    return () => {
      mounted = false;
    };
  }, [studio, retryCount, search, segment, subView, city, sort, page]);

  const reload = useCallback(() => {
    setState({ status: 'loading' });
    setRetryCount((count) => count + 1);
  }, []);

  const handleApproveRequest = useCallback(
    (request: PartnerRequest) => {
      setPendingRequestId(request.id);
      setPendingRequestAction('approve');
      setRequestErrorId(null);
      setRequestError(null);
      const run = async () => {
        const key = intentKey(`${studio}:${request.kind}:${request.id}:approve`);
        if (studio === 'promoter') {
          await resolvePromoterRequest(request.id, 'approve', undefined, key);
        } else {
          await resolvePartnershipRequest(request.id, request.kind, 'approve', undefined, key);
        }
      };
      void run()
        .then(() => {
          setPendingRequestId(null);
          setPendingRequestAction(null);
          reload();
        })
        .catch((error: unknown) => {
          setPendingRequestId(null);
          setPendingRequestAction(null);
          setRequestErrorId(request.id);
          setRequestError(errorMessage(error));
        });
    },
    [reload, studio],
  );

  const handleRejectRequest = useCallback(
    (request: PartnerRequest) => {
      setPendingRequestId(request.id);
      setPendingRequestAction('reject');
      setRequestErrorId(null);
      setRequestError(null);
      const run = async () => {
        const key = intentKey(`${studio}:${request.kind}:${request.id}:reject`);
        if (studio === 'promoter') {
          await resolvePromoterRequest(request.id, 'reject', undefined, key);
        } else {
          await resolvePartnershipRequest(request.id, request.kind, 'reject', undefined, key);
        }
      };
      void run()
        .then(() => {
          setPendingRequestId(null);
          setPendingRequestAction(null);
          reload();
        })
        .catch((error: unknown) => {
          setPendingRequestId(null);
          setPendingRequestAction(null);
          setRequestErrorId(request.id);
          setRequestError(errorMessage(error));
        });
    },
    [reload, studio],
  );

  const handleConnectPartner = useCallback(
    (partner: PartnerRelationship | PromoterPartnerRecord) => {
      setConnectingPartnerId(partner.id);
      setConnectErrorId(null);
      setConnectError(null);
      const run = async () => {
        if (partner.kind === 'promoter') {
          await sendPromoterConnectionRequest({
            studio,
            candidateKind: 'promoter',
            candidateOrganizationId: partner.organizationId ?? partner.id,
            idempotencyKey: intentKey(`${studio}:connect:${partner.id}`),
          });
          return;
        }
        if (studio === 'promoter') {
          await sendPromoterConnectionRequest({
            studio: 'promoter',
            candidateKind: partner.kind === 'venue' ? 'venue' : 'host',
            candidateOrganizationId: partner.organizationId ?? partner.id,
            candidateVenueId: (partner as PartnerRelationship).venueId ?? null,
            idempotencyKey: intentKey(`${studio}:connect:${partner.id}`),
          });
          return;
        }
        // Venue ↔ host partnership.
        await sendPartnershipRequest({
          studio: studio === 'venue' ? 'venue' : 'host',
          candidateVenueId:
            (partner as PartnerRelationship).venueId ??
            (partner.kind === 'venue' ? partner.id : null),
          candidateOrganizationId: partner.organizationId ?? partner.id,
          idempotencyKey: intentKey(`${studio}:connect:${partner.id}`),
        });
      };
      void run()
        .then(() => {
          setConnectingPartnerId(null);
          reload();
        })
        .catch((error: unknown) => {
          // A clear refusal (4xx) ends this intent: the next click is a new
          // request and needs a new Idempotency-Key, or the gateway rejects
          // the reused key. Network/server failures keep the key so a retry
          // can never double-create the request.
          if (isApiClientError(error) && !error.isRetryable) {
            intentKeysRef.current.delete(`${studio}:connect:${partner.id}`);
          }
          setConnectingPartnerId(null);
          setConnectErrorId(partner.id);
          setConnectError(connectErrorMessage(error));
        });
    },
    [reload, studio],
  );

  const handleRevokeInvite = useCallback(
    (invite: StaffInvite) => {
      setRevokingInviteId(invite.id);
      setRevokeErrorId(null);
      setRevokeError(null);
      const run = async () => {
        const { getActiveOrgId } = await import('@/lib/org/active-org');
        const orgId = getActiveOrgId();
        if (!orgId) throw new Error('No active organization selected');
        const { staffApi } = await import('@/lib/api/staff-api');
        await staffApi.revokeInvitation(invite.id);
        reload();
      };
      void run()
        .catch((err: unknown) => {
          setRevokeErrorId(invite.id);
          setRevokeError(errorMessage(err));
        })
        .finally(() => {
          setRevokingInviteId(null);
        });
    },
    [reload],
  );

  const handleRevokeMemberAccess = useCallback(
    (member: StaffMember) => {
      const targetUserId = member.userId ?? member.id;
      setRevokingMemberId(targetUserId);
      setRevokeAccessErrorId(null);
      setRevokeAccessError(null);
      const run = async () => {
        const { getActiveOrgId } = await import('@/lib/org/active-org');
        const orgId = getActiveOrgId();
        if (!orgId) throw new Error('No active organization selected');
        const { staffApi } = await import('@/lib/api/staff-api');
        await staffApi.removeMember(orgId, targetUserId);
        reload();
      };
      void run()
        .catch((err: unknown) => {
          setRevokeAccessErrorId(targetUserId);
          setRevokeAccessError(err instanceof Error ? err.message : String(err));
        })
        .finally(() => {
          setRevokingMemberId(null);
        });
    },
    [reload],
  );

  if (state.status === 'loading') {
    return (
      <PageContainer>
        <LoadingState label="Loading partners…" />
      </PageContainer>
    );
  }

  if (state.status === 'missing-org') {
    return (
      <PageContainer>
        <ErrorState
          title="No organization selected"
          description="Select an organization to load partners from the backend."
        />
      </PageContainer>
    );
  }

  if (state.status === 'error') {
    return (
      <PageContainer>
        <ErrorState
          title="Couldn't load partners"
          description="Partner data could not be loaded from the backend. Check your connection and try again."
          onRetry={() => {
            setState({ status: 'loading' });
            setRetryCount((count) => count + 1);
          }}
        />
      </PageContainer>
    );
  }

  if (studio === 'venue' && venueData) {
    return (
      <VenuePartnersScreen
        data={venueData}
        segment={segment}
        subView={subView}
        search={search}
        discoverView={discoverView}
        {...(profileId ? { profileId } : {})}
        pendingRequestId={pendingRequestId}
        pendingRequestAction={pendingRequestAction}
        requestErrorId={requestErrorId}
        requestError={requestError}
        connectingPartnerId={connectingPartnerId}
        connectErrorId={connectErrorId}
        connectError={connectError}
        onApproveRequest={handleApproveRequest}
        onRejectRequest={handleRejectRequest}
        onConnectPartner={handleConnectPartner}
        staffInvites={venueData.staffInvites ?? []}
        staffCanManage={venueData.staffAccess ? venueData.staffAccess.canManage : true}
        staffError={venueData.staffAccess?.error ?? null}
        revokingInviteId={revokingInviteId}
        revokeErrorId={revokeErrorId}
        revokeError={revokeError}
        onRevokeInvite={handleRevokeInvite}
        onStaffChanged={reload}
        studioCapability="venue"
        isAdmin={isOrgAdmin}
        revokingMemberId={revokingMemberId}
        revokeAccessErrorId={revokeAccessErrorId}
        revokeAccessError={revokeAccessError}
        onRevokeMemberAccess={handleRevokeMemberAccess}
        {...(activeOrganizationId ? { organizationId: activeOrganizationId } : {})}
        {...(currentUserId ? { currentUserId } : {})}
        {...(currentUserEmail ? { currentUserEmail } : {})}
      />
    );
  }

  if (studio === 'host' && hostData) {
    return (
      <HostPartnersScreen
        data={hostData}
        segment={segment}
        subView={subView}
        search={search}
        discoverView={discoverView}
        {...(profileId ? { profileId } : {})}
        pendingRequestId={pendingRequestId}
        pendingRequestAction={pendingRequestAction}
        requestErrorId={requestErrorId}
        requestError={requestError}
        connectingPartnerId={connectingPartnerId}
        connectErrorId={connectErrorId}
        connectError={connectError}
        onApproveRequest={handleApproveRequest}
        onRejectRequest={handleRejectRequest}
        onConnectPartner={handleConnectPartner}
        staffInvites={hostData.staffInvites ?? []}
        staffCanManage={hostData.staffAccess ? hostData.staffAccess.canManage : true}
        staffError={hostData.staffAccess?.error ?? null}
        revokingInviteId={revokingInviteId}
        revokeErrorId={revokeErrorId}
        revokeError={revokeError}
        onRevokeInvite={handleRevokeInvite}
        onStaffChanged={reload}
        studioCapability="host"
        isAdmin={isOrgAdmin}
        revokingMemberId={revokingMemberId}
        revokeAccessErrorId={revokeAccessErrorId}
        revokeAccessError={revokeAccessError}
        onRevokeMemberAccess={handleRevokeMemberAccess}
        {...(activeOrganizationId ? { organizationId: activeOrganizationId } : {})}
        {...(currentUserId ? { currentUserId } : {})}
        {...(currentUserEmail ? { currentUserEmail } : {})}
      />
    );
  }

  if (studio === 'promoter' && promoterData) {
    return (
      <PromoterPartnersScreen
        data={promoterData}
        tab={promoterTab}
        filter={promoterFilter}
        search={search}
        pendingRequestId={pendingRequestId}
        pendingRequestAction={pendingRequestAction}
        requestErrorId={requestErrorId}
        requestError={requestError}
        connectingPartnerId={connectingPartnerId}
        connectErrorId={connectErrorId}
        connectError={connectError}
        onApproveRequest={handleApproveRequest}
        onRejectRequest={handleRejectRequest}
        onConnectPartner={handleConnectPartner}
      />
    );
  }

  return null;
}
