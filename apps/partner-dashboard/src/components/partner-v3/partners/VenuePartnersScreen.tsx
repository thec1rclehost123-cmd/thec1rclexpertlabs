import { PartnerNetworkScreen, type PartnerRequestActions } from './PartnerNetworkScreen';

import type {
  PartnerDiscoverView,
  PartnerRelationship,
  PartnerSegment,
  PartnerSubView,
  StaffInvite,
  StaffMember,
  VenuePartnersData,
} from '@/data/partner-data-source';

export interface VenuePartnersScreenProps extends PartnerRequestActions<PartnerRelationship> {
  readonly data: VenuePartnersData;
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

export function VenuePartnersScreen({
  data,
  segment = 'hosts',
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
  studioCapability = 'venue',
  isAdmin,
  currentUserId,
  currentUserEmail,
  revokingMemberId = null,
  revokeAccessErrorId = null,
  revokeAccessError = null,
  onRevokeMemberAccess,
}: VenuePartnersScreenProps) {
  return (
    <PartnerNetworkScreen
      data={{
        primary: data.hosts,
        promoters: data.promoters,
        staff: data.staff,
        discoverTotal: data.discoverTotal,
      }}
      baseHref="/partner/venue/partners"
      primarySegment="hosts"
      primaryLabel="Hosts"
      primarySubLabel="My partners"
      segment={segment}
      subView={subView}
      search={search}
      {...(discoverView ? { discoverView } : {})}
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
