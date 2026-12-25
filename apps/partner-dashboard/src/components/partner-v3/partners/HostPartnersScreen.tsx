import { PartnerNetworkScreen, type PartnerRequestActions } from './PartnerNetworkScreen';

import type {
  PartnerDiscoverView,
  HostPartnersData,
  PartnerRelationship,
  PartnerSegment,
  PartnerSubView,
  StaffInvite,
  StaffMember,
} from '@/data/partner-data-source';

export interface HostPartnersScreenProps extends PartnerRequestActions<PartnerRelationship> {
  readonly data: HostPartnersData;
  readonly segment?: PartnerSegment;
  readonly subView?: PartnerSubView;
  readonly search?: string;
  readonly discoverView?: PartnerDiscoverView;
  readonly profileId?: string;
  readonly organizationId?: string;
  readonly staffInvites?: readonly StaffInvite[];
  readonly staffCanManage?: boolean;
  readonly staffError?: string | null;
  readonly revokingInviteId?: string | null;
  readonly revokeErrorId?: string | null;
  readonly revokeError?: string | null;
  readonly onRevokeInvite?: ((invite: StaffInvite) => void) | undefined;
  readonly onStaffChanged?: (() => void) | undefined;
  readonly studioCapability?: 'venue' | 'host';
  readonly isAdmin?: boolean;
  readonly currentUserId?: string | undefined;
  readonly currentUserEmail?: string | undefined;
  /** For revoking active members (not invites) */
  readonly revokingMemberId?: string | null;
  readonly revokeAccessErrorId?: string | null;
  readonly revokeAccessError?: string | null;
  readonly onRevokeMemberAccess?: ((member: StaffMember) => void) | undefined;
}

export function HostPartnersScreen({
  data,
  segment = 'venues',
  subView = 'connected',
  search = '',
  discoverView,
  profileId,
  organizationId,
  pendingRequestId,
  pendingRequestAction,
  requestErrorId,
  requestError,
  connectingPartnerId,
  connectErrorId,
  connectError,
  onApproveRequest,
  onRejectRequest,
  onConnectPartner,
  staffInvites = data.staffInvites ?? [],
  staffCanManage = data.staffAccess ? data.staffAccess.canManage : true,
  staffError = data.staffAccess?.error ?? null,
  revokingInviteId = null,
  revokeErrorId = null,
  revokeError = null,
  onRevokeInvite,
  onStaffChanged,
  studioCapability = 'host',
  isAdmin,
  currentUserId,
  currentUserEmail,
  revokingMemberId = null,
  revokeAccessErrorId = null,
  revokeAccessError = null,
  onRevokeMemberAccess,
}: HostPartnersScreenProps) {
  return (
    <PartnerNetworkScreen
      data={{
        primary: data.venues,
        promoters: data.promoters,
        staff: data.staff,
        discoverTotal: data.discoverTotal,
      }}
      baseHref="/partner/host/partners"
      primarySegment="venues"
      primaryLabel="Venues"
      primarySubLabel={segment === 'promoters' ? 'My Promoters' : 'My Venues'}
      segment={segment}
      subView={subView}
      search={search}
      {...(discoverView ? { discoverView } : {})}
      showSearch={segment === 'staff'}
      hostAccent
      {...(profileId ? { profileId } : {})}
      {...(organizationId ? { organizationId } : {})}
      pendingRequestId={pendingRequestId ?? null}
      pendingRequestAction={pendingRequestAction ?? null}
      requestErrorId={requestErrorId ?? null}
      requestError={requestError ?? null}
      connectingPartnerId={connectingPartnerId ?? null}
      connectErrorId={connectErrorId ?? null}
      connectError={connectError ?? null}
      onApproveRequest={onApproveRequest}
      onRejectRequest={onRejectRequest}
      onConnect={onConnectPartner}
      staffInvites={staffInvites}
      staffCanManage={staffCanManage}
      staffError={staffError}
      revokingInviteId={revokingInviteId}
      revokeErrorId={revokeErrorId}
      revokeError={revokeError}
      onRevokeInvite={onRevokeInvite}
      onStaffChanged={onStaffChanged}
      studioCapability={studioCapability}
      {...(isAdmin !== undefined ? { isAdmin } : {})}
      {...(currentUserId ? { currentUserId } : {})}
      {...(currentUserEmail ? { currentUserEmail } : {})}
      revokingMemberId={revokingMemberId}
      revokeAccessErrorId={revokeAccessErrorId}
      revokeAccessError={revokeAccessError}
      {...(onRevokeMemberAccess ? { onRevokeMemberAccess } : {})}
    />
  );
}
