import Link from 'next/link';
import { useState } from 'react';

import { useSessionStore } from '@c1rcle/auth';
import { PRODUCT_TIME_ZONE, ROLE_LABELS_DTO } from '@c1rcle/contracts';

import { Avatar } from '@/components/partner-v3/Avatar';
import { Badge } from '@/components/partner-v3/Badge';
import { Button } from '@/components/partner-v3/Button';
import { PageContainer } from '@/components/partner-v3/PagePrimitives';
import { SearchInput } from '@/components/partner-v3/SearchInput';
import { EmptyState } from '@/components/partner-v3/States';
import { describeApiError } from '@/lib/api/describe-error';
import { DISCOVER_PAGE_SIZE } from '@/lib/api/partner-data';
import { staffApi } from '@/lib/api/staff-api';

import { PartnerCard } from './PartnerCard';
import { PartnerProfilePanel } from './PartnerProfilePanel';
import { PartnerRequestCard } from './PartnerRequestCard';
import styles from './partners.module.css';
import { PartnerStaffEditRoleDialog } from './PartnerStaffEditRoleDialog';
import { AddStaffButton, PartnerStaffInviteDialog } from './PartnerStaffInviteDialog';

import type {
  PartnerDiscoverView,
  PartnerRelationship,
  PartnerRelationshipSet,
  PartnerRequest,
  PartnerSegment,
  PartnerSubView,
  StaffInvite,
  StaffMember,
} from '@/data/partner-data-source';

/** `host` → `Host`, so invite rows read as words, not codes. */
function formatCapabilities(capabilities: readonly string[]): string {
  return capabilities.map((c) => c.charAt(0).toUpperCase() + c.slice(1)).join(', ');
}

export interface PartnerNetworkData {
  readonly primary: PartnerRelationshipSet;
  readonly promoters: PartnerRelationshipSet;
  readonly staff: readonly StaffMember[];
  readonly discoverTotal?: number | undefined;
}

export interface PartnerRequestActions<TPartner> {
  readonly pendingRequestId?: string | null;
  readonly pendingRequestAction?: 'approve' | 'reject' | null;
  readonly requestErrorId?: string | null;
  readonly requestError?: string | null;
  readonly connectingPartnerId?: string | null;
  readonly connectErrorId?: string | null;
  readonly connectError?: string | null;
  readonly onApproveRequest?: ((request: PartnerRequest) => void) | undefined;
  readonly onRejectRequest?: ((request: PartnerRequest) => void) | undefined;
  readonly onConnectPartner?: ((partner: TPartner) => void) | undefined;
}

export interface PartnerNetworkScreenProps {
  readonly data: PartnerNetworkData;
  readonly baseHref: string;
  readonly primarySegment: 'hosts' | 'venues';
  readonly primaryLabel: 'Hosts' | 'Venues';
  readonly primarySubLabel: 'My partners' | 'My Venues' | 'My Promoters';
  readonly segment?: PartnerSegment;
  readonly subView?: PartnerSubView;
  readonly search?: string;
  /** Filter, sort and page for Discover. Without it Discover is one plain list. */
  readonly discoverView?: PartnerDiscoverView;
  readonly profileId?: string;
  readonly showSearch?: boolean;
  readonly hostAccent?: boolean;
  /** Server-resolved org, handed to the request-card action islands. */
  readonly organizationId?: string;
  readonly pendingRequestId?: string | null;
  readonly pendingRequestAction?: 'approve' | 'reject' | null;
  readonly requestErrorId?: string | null;
  readonly requestError?: string | null;
  readonly connectingPartnerId?: string | null;
  readonly connectErrorId?: string | null;
  readonly connectError?: string | null;
  readonly onApproveRequest?: ((request: PartnerRequest) => void) | undefined;
  readonly onRejectRequest?: ((request: PartnerRequest) => void) | undefined;
  readonly onConnect?: ((partner: PartnerRelationship) => void) | undefined;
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

const DISCOVER_SORTS = [
  { value: 'name_asc', label: 'A to Z' },
  { value: 'name_desc', label: 'Z to A' },
  { value: 'newest', label: 'Newest' },
] as const;

interface QueryState extends PartnerDiscoverView {
  readonly segment: PartnerSegment;
  readonly subView: PartnerSubView;
  readonly search: string;
  readonly profileId: string | undefined;
}

const filterBySearch = <T extends { readonly name: string }>(
  records: readonly T[],
  search: string,
) => {
  const normalized = search.trim().toLowerCase();
  return normalized
    ? records.filter((record) => record.name.toLowerCase().includes(normalized))
    : records;
};

const relationshipRecords = (
  data: PartnerNetworkData,
  segment: 'hosts' | 'venues' | 'promoters',
  subView: PartnerSubView,
): readonly PartnerRelationship[] =>
  data[segment === 'promoters' ? 'promoters' : 'primary'][
    subView === 'connected' ? 'connected' : 'discover'
  ];

function formatJoinedDate(isoString?: string): string {
  if (!isoString) return '';
  try {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleDateString('en-US', {
      timeZone: PRODUCT_TIME_ZONE,
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return '';
  }
}

function RevokeAccessConfirmDialog({
  member,
  revoking,
  revokeError,
  onConfirm,
  onClose,
}: {
  readonly member: StaffMember;
  readonly revoking: boolean;
  readonly revokeError: string | null;
  readonly onConfirm: (member: StaffMember) => void;
  readonly onClose: () => void;
}) {
  return (
    <div className={styles['dialogRoot']} role="presentation">
      <button
        type="button"
        className={styles['dialogScrim']}
        aria-label="Close revoke access dialog"
        onClick={onClose}
      />
      <section
        className={[styles['staffDialog'], styles['revokeConfirmDialog']].join(' ')}
        role="dialog"
        aria-modal="true"
        aria-labelledby="revoke-access-title"
      >
        <div className={styles['dialogHeader']}>
          <div>
            <span className={styles['sectionKicker']}>Team access</span>
            <h2 id="revoke-access-title">Revoke access?</h2>
          </div>
        </div>
        <div className={styles['revokeConfirmBody']}>
          <p>
            This will remove <span className={styles['revokeConfirmName']}>{member.name}</span> from
            your organization. They will immediately lose all access.
          </p>
          <p>Current role: {member.role}</p>
        </div>
        {revokeError ? (
          <p className={styles['revokeErrorNotice']} role="alert">
            {revokeError}
          </p>
        ) : null}
        <div className={styles['revokeConfirmActions']}>
          <Button type="button" variant="secondary" onClick={onClose} disabled={revoking}>
            Cancel
          </Button>
          <button
            type="button"
            className={styles['buttonDanger']}
            disabled={revoking}
            onClick={() => {
              onConfirm(member);
            }}
          >
            {revoking ? 'Revoking…' : 'Revoke access'}
          </button>
        </div>
      </section>
    </div>
  );
}

function RevokeInviteConfirmDialog({
  invite,
  onConfirm,
  onClose,
}: {
  readonly invite: StaffInvite;
  readonly onConfirm: (invite: StaffInvite) => void;
  readonly onClose: () => void;
}) {
  return (
    <div className={styles['dialogRoot']} role="presentation">
      <button
        type="button"
        className={styles['dialogScrim']}
        aria-label="Close revoke invite dialog"
        onClick={onClose}
      />
      <section
        className={[styles['staffDialog'], styles['revokeConfirmDialog']].join(' ')}
        role="dialog"
        aria-modal="true"
        aria-labelledby="revoke-invite-title"
      >
        <div className={styles['dialogHeader']}>
          <div>
            <span className={styles['sectionKicker']}>Pending invite</span>
            <h2 id="revoke-invite-title">Revoke invite?</h2>
          </div>
        </div>
        <div className={styles['revokeConfirmBody']}>
          <p>
            The invite sent to <span className={styles['revokeConfirmName']}>{invite.email}</span>{' '}
            will stop working. They won&apos;t be able to join unless you invite them again.
          </p>
          <p>Invited role: {ROLE_LABELS_DTO[invite.role]}</p>
        </div>
        <div className={styles['revokeConfirmActions']}>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <button
            type="button"
            className={styles['buttonDanger']}
            onClick={() => {
              onConfirm(invite);
            }}
          >
            Revoke invite
          </button>
        </div>
      </section>
    </div>
  );
}

function StaffList({
  staff,
  invites,
  search,
  canManage,
  isAdmin = canManage,
  currentUserId,
  currentUserEmail,
  organizationId,
  onStaffChanged,
  staffError,
  revokingInviteId,
  revokeErrorId,
  revokeError,
  onRevokeInvite,
  revokingMemberId,
  revokeAccessErrorId,
  revokeAccessError,
  onRevokeMemberAccess,
}: {
  readonly staff: readonly StaffMember[];
  readonly invites: readonly StaffInvite[];
  readonly search: string;
  readonly canManage: boolean;
  readonly isAdmin?: boolean;
  readonly currentUserId?: string | undefined;
  readonly currentUserEmail?: string | undefined;
  readonly organizationId?: string | undefined;
  readonly onStaffChanged?: (() => void) | undefined;
  readonly staffError: string | null;
  readonly revokingInviteId: string | null;
  readonly revokeErrorId: string | null;
  readonly revokeError: string | null;
  readonly onRevokeInvite?: ((invite: StaffInvite) => void) | undefined;
  readonly revokingMemberId: string | null;
  readonly revokeAccessErrorId: string | null;
  readonly revokeAccessError: string | null;
  readonly onRevokeMemberAccess?: ((member: StaffMember) => void) | undefined;
}) {
  const sessionState = useSessionStore();
  const sessionUser = sessionState.session?.user;
  const effectiveUserId = currentUserId ?? sessionUser?.id;
  const effectiveUserEmail = currentUserEmail ?? sessionUser?.email;
  const [editingMember, setEditingMember] = useState<StaffMember | null>(null);
  const [revokingMemberCandidate, setRevokingMemberCandidate] = useState<StaffMember | null>(null);
  const [reinvitingCandidate, setReinvitingCandidate] = useState<StaffInvite | null>(null);
  const [revokingInviteCandidate, setRevokingInviteCandidate] = useState<StaffInvite | null>(null);
  const [revokedOpen, setRevokedOpen] = useState(false);
  // Resend is self-contained here: one call, one short notice per invite.
  const [resendingInviteId, setResendingInviteId] = useState<string | null>(null);
  const [resendNotice, setResendNotice] = useState<{
    readonly id: string;
    readonly message: string;
    readonly failed: boolean;
  } | null>(null);
  const handleResendInvite = (invite: StaffInvite) => {
    setResendingInviteId(invite.id);
    setResendNotice(null);
    staffApi
      .resendInvitation(invite.id)
      .then(() => {
        setResendNotice({
          id: invite.id,
          failed: false,
          message: `Invite resent to ${invite.email}. Use the password from this latest email; any earlier temporary password no longer works.`,
        });
      })
      .catch((error: unknown) => {
        setResendNotice({
          id: invite.id,
          failed: true,
          message: describeApiError(error, 'Could not resend the invite.'),
        });
      })
      .finally(() => {
        setResendingInviteId(null);
      });
  };
  const normalized = search.trim().toLowerCase();
  const members = normalized
    ? staff.filter(
        (member) =>
          member.name.toLowerCase().includes(normalized) ||
          (member.email?.toLowerCase().includes(normalized) ?? false) ||
          member.role.toLowerCase().includes(normalized),
      )
    : staff;
  const pendingInvites = invites.filter(
    (invite) =>
      invite.status === 'pending' &&
      (!normalized || invite.email.toLowerCase().includes(normalized)),
  );

  const activeMemberEmails = new Set(staff.map((m) => m.email?.toLowerCase()).filter(Boolean));
  const pendingInviteEmails = new Set(
    invites.filter((i) => i.status === 'pending').map((i) => i.email.toLowerCase()),
  );

  const revokedMap = new Map<string, StaffInvite>();
  for (const invite of invites) {
    if (invite.status === 'revoked') {
      const emailLower = invite.email.toLowerCase();
      if (!activeMemberEmails.has(emailLower) && !pendingInviteEmails.has(emailLower)) {
        if (!revokedMap.has(emailLower)) {
          revokedMap.set(emailLower, invite);
        }
      }
    }
  }

  const revokedStaff = Array.from(revokedMap.values()).filter(
    (invite) => !normalized || invite.email.toLowerCase().includes(normalized),
  );

  if (staffError) {
    return <EmptyState title="Couldn't load staff" description={staffError} />;
  }

  if (staff.length === 0 && pendingInvites.length === 0 && revokedStaff.length === 0) {
    return (
      <EmptyState
        title="No staff yet"
        description="Invite your team by email — they appear here once they accept."
      />
    );
  }

  if (
    normalized &&
    members.length === 0 &&
    pendingInvites.length === 0 &&
    revokedStaff.length === 0
  ) {
    return (
      <EmptyState title="No staff found" description="Try a different name or clear the search." />
    );
  }

  return (
    <div className={styles['staffSection']}>
      {pendingInvites.length > 0 ? (
        <section>
          <h2 className={styles['requestSectionHeading']}>Pending invites</h2>
          <div className={styles['requestList']}>
            {pendingInvites.map((invite) => (
              <article className={styles['requestCard']} key={invite.id}>
                <div className={styles['partnerIdentity']}>
                  <Avatar name={invite.email} />
                  <div>
                    <div className={styles['requestNameRow']}>
                      <h3>{invite.email}</h3>
                      <Badge tone="neutral">Invite sent</Badge>
                    </div>
                    <p>
                      {ROLE_LABELS_DTO[invite.role]}
                      {invite.capabilities.length > 0
                        ? ` · ${formatCapabilities(invite.capabilities)}`
                        : ''}
                    </p>
                    {revokeErrorId === invite.id && revokeError ? (
                      <p role="alert">{revokeError}</p>
                    ) : null}
                    {resendNotice?.id === invite.id ? (
                      <p
                        className={`${styles['resendNotice']} ${
                          resendNotice.failed
                            ? styles['resendNoticeError']
                            : styles['resendNoticeSuccess']
                        }`}
                        role={resendNotice.failed ? 'alert' : 'status'}
                      >
                        <span aria-hidden="true">{resendNotice.failed ? '!' : '✓'}</span>
                        <span>{resendNotice.message}</span>
                      </p>
                    ) : null}
                  </div>
                </div>
                {canManage && onRevokeInvite ? (
                  <div className={styles['requestActions']}>
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={resendingInviteId === invite.id || revokingInviteId === invite.id}
                      onClick={() => {
                        handleResendInvite(invite);
                      }}
                    >
                      {resendingInviteId === invite.id ? 'Resending…' : 'Resend'}
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={revokingInviteId === invite.id}
                      onClick={() => {
                        setRevokingInviteCandidate(invite);
                      }}
                    >
                      {revokingInviteId === invite.id ? 'Revoking…' : 'Revoke'}
                    </Button>
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        </section>
      ) : null}
      {members.length > 0 ? (
        <div className={styles['staffGrid']}>
          {members.map((member) => {
            const isSameUser =
              Boolean(effectiveUserId) &&
              (member.userId === effectiveUserId || member.id === effectiveUserId);
            const isSameEmail =
              Boolean(effectiveUserEmail) &&
              member.email?.toLowerCase() === effectiveUserEmail?.toLowerCase();
            const isYou = isSameUser || isSameEmail;
            return (
              <article className={styles['staffCard']} key={member.id}>
                <div className={styles['staffSummary']}>
                  <span className={styles['staffAvatar']} aria-hidden="true">
                    {member.name
                      .split(/\s+/)
                      .map((part) => part[0])
                      .slice(0, 2)
                      .join('')}
                  </span>
                  <span className={styles['staffSummaryCopy']}>
                    <strong>{member.name}</strong>
                    <span className={styles['staffRoleText']}>{member.role}</span>
                  </span>
                </div>
                <div className={styles['staffExpanded']}>
                  <div className={styles['staffExpandedMeta']}>
                    <Badge tone="success">{member.status}</Badge>
                    {isYou ? <Badge tone="accent">You</Badge> : null}
                  </div>
                  <div className={styles['staffDetails']}>
                    {member.email ? (
                      <p className={styles['staffDetailItem']}>
                        <span className={styles['staffDetailLabel']}>Email</span>{' '}
                        <span className={styles['staffDetailValue']} title={member.email}>
                          {member.email}
                        </span>
                      </p>
                    ) : null}
                    {member.joinedAt ? (
                      <p className={styles['staffDetailItem']}>
                        <span className={styles['staffDetailLabel']}>Joined</span>{' '}
                        <span className={styles['staffDetailValue']}>
                          {formatJoinedDate(member.joinedAt)}
                        </span>
                      </p>
                    ) : null}
                  </div>
                  {isAdmin ? (
                    <div className={styles['staffCardActions']}>
                      {member.backendRole === 'owner' ? (
                        <span className={styles['ownerBadge']} title="Owner role cannot be changed">
                          Owner (Primary)
                        </span>
                      ) : (
                        <>
                          <Button
                            type="button"
                            variant="secondary"
                            onClick={() => {
                              setEditingMember(member);
                            }}
                          >
                            Manage access
                          </Button>
                          {!isYou && onRevokeMemberAccess ? (
                            <div className={styles['staffCardActionsRight']}>
                              <button
                                type="button"
                                className={styles['buttonDanger']}
                                disabled={revokingMemberId === (member.userId ?? member.id)}
                                title="Revoke this member's access"
                                onClick={() => {
                                  setRevokingMemberCandidate(member);
                                }}
                              >
                                {revokingMemberId === (member.userId ?? member.id)
                                  ? 'Revoking…'
                                  : 'Revoke access'}
                              </button>
                              {revokeAccessErrorId === (member.userId ?? member.id) &&
                              revokeAccessError ? (
                                <p role="alert" className={styles['revokeErrorNotice']}>
                                  {revokeAccessError}
                                </p>
                              ) : null}
                            </div>
                          ) : null}
                        </>
                      )}
                    </div>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      ) : normalized ? (
        <EmptyState
          title="No staff found"
          description="Try a different name or clear the search."
        />
      ) : null}
      {revokedStaff.length > 0 ? (
        <div className={styles['revokedAccess']} data-open={revokedOpen ? 'true' : 'false'}>
          <button
            type="button"
            className={styles['revokedAccessToggle']}
            aria-expanded={revokedOpen}
            aria-controls="revoked-access-panel"
            onClick={() => {
              setRevokedOpen((open) => !open);
            }}
          >
            Revoked access <span>{revokedStaff.length}</span>
          </button>
          <div
            id="revoked-access-panel"
            className={styles['revokedAccessPanel']}
            inert={!revokedOpen}
          >
            <div className={styles['requestList']}>
              {revokedStaff.map((item) => (
                <article className={styles['requestCard']} key={item.id}>
                  <div className={styles['partnerIdentity']}>
                    <Avatar name={item.email} />
                    <div>
                      <div className={styles['requestNameRow']}>
                        <h3>{item.email}</h3>
                        <Badge tone="warning">Revoked</Badge>
                      </div>
                      <p>
                        {ROLE_LABELS_DTO[item.role]}
                        {item.capabilities.length > 0
                          ? ` · ${formatCapabilities(item.capabilities)}`
                          : ''}
                      </p>
                    </div>
                  </div>
                  {canManage ? (
                    <div className={styles['requestActions']}>
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => {
                          setReinvitingCandidate(item);
                        }}
                      >
                        Add again
                      </Button>
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          </div>
        </div>
      ) : null}
      {!canManage ? (
        <p className={styles['dialogNotice']}>
          Only team members with staff-management access can invite or revoke staff.
        </p>
      ) : null}
      {editingMember ? (
        <PartnerStaffEditRoleDialog
          member={editingMember}
          onClose={() => {
            setEditingMember(null);
          }}
          {...(onStaffChanged ? { onUpdated: onStaffChanged } : {})}
          {...(organizationId ? { organizationId } : {})}
        />
      ) : null}
      {revokingMemberCandidate ? (
        <RevokeAccessConfirmDialog
          member={revokingMemberCandidate}
          revoking={
            revokingMemberId === (revokingMemberCandidate.userId ?? revokingMemberCandidate.id)
          }
          revokeError={
            revokeAccessErrorId === (revokingMemberCandidate.userId ?? revokingMemberCandidate.id)
              ? revokeAccessError
              : null
          }
          onClose={() => {
            setRevokingMemberCandidate(null);
          }}
          onConfirm={(member) => {
            onRevokeMemberAccess?.(member);
            setRevokingMemberCandidate(null);
          }}
        />
      ) : null}
      {revokingInviteCandidate ? (
        <RevokeInviteConfirmDialog
          invite={revokingInviteCandidate}
          onClose={() => {
            setRevokingInviteCandidate(null);
          }}
          onConfirm={(invite) => {
            onRevokeInvite?.(invite);
            setRevokingInviteCandidate(null);
          }}
        />
      ) : null}
      {reinvitingCandidate ? (
        <PartnerStaffInviteDialog
          initialEmail={reinvitingCandidate.email}
          initialRole={
            reinvitingCandidate.role === 'admin' ||
            reinvitingCandidate.role === 'manager' ||
            reinvitingCandidate.role === 'member'
              ? reinvitingCandidate.role
              : 'member'
          }
          defaultCapability={
            reinvitingCandidate.capabilities.includes('venue')
              ? 'venue'
              : reinvitingCandidate.capabilities.includes('host')
                ? 'host'
                : undefined
          }
          {...(organizationId ? { organizationId } : {})}
          onClose={() => {
            setReinvitingCandidate(null);
          }}
          onInvited={() => {
            setReinvitingCandidate(null);
            onStaffChanged?.();
          }}
        />
      ) : null}
    </div>
  );
}

export function PartnerNetworkScreen({
  data,
  baseHref,
  primarySegment,
  primaryLabel,
  primarySubLabel,
  segment = primarySegment,
  subView = 'connected',
  search = '',
  discoverView,
  profileId,
  showSearch = true,
  hostAccent = false,
  organizationId,
  pendingRequestId = null,
  pendingRequestAction = null,
  requestErrorId = null,
  requestError = null,
  connectingPartnerId = null,
  connectErrorId = null,
  connectError = null,
  onApproveRequest,
  onRejectRequest,
  onConnect,
  staffInvites = [],
  staffCanManage = true,
  staffError = null,
  revokingInviteId = null,
  revokeErrorId = null,
  revokeError = null,
  onRevokeInvite,
  onStaffChanged,
  studioCapability,
  isAdmin = staffCanManage,
  currentUserId,
  currentUserEmail,
  revokingMemberId = null,
  revokeAccessErrorId = null,
  revokeAccessError = null,
  onRevokeMemberAccess,
}: PartnerNetworkScreenProps) {
  // Staff search filters live as the user types; the GET form still syncs the URL on Enter.
  const [staffQuery, setStaffQuery] = useState(search);
  const { city, sort, page } = discoverView ?? { city: '', sort: 'name_asc' as const, page: 1 };
  const state: QueryState = { segment, subView, search, profileId, city, sort, page };
  const discovering = subView === 'discover' && segment !== 'staff' && discoverView !== undefined;
  const pageCount = Math.max(1, Math.ceil((data.discoverTotal ?? 0) / DISCOVER_PAGE_SIZE));
  const partnerSet =
    segment === 'staff' ? null : segment === primarySegment ? data.primary : data.promoters;
  const records =
    segment === 'hosts' || segment === 'venues' || segment === 'promoters'
      ? // The server already searched Discover, and it matches more than the shown name.
        filterBySearch(relationshipRecords(data, segment, subView), discovering ? '' : search)
      : [];
  const requests =
    partnerSet && subView === 'requests'
      ? [
          ...filterBySearch(partnerSet.requests.incoming, search),
          ...filterBySearch(partnerSet.requests.outgoing, search),
        ]
      : [];
  // Global search links a partner as `?profile=<id>` without knowing whether it
  // is a host/venue or a promoter, so look across both lists, current one first.
  const profileSets = partnerSet
    ? [partnerSet, partnerSet === data.primary ? data.promoters : data.primary]
    : [];
  const profile = profileId
    ? profileSets
        .flatMap((set) => [...set.connected, ...set.discover])
        .find((item) => item.id === profileId)
    : undefined;
  const rootClass = hostAccent ? styles['hostPartners'] : '';
  const hrefFor = (overrides: Partial<QueryState> = {}) => {
    const next = { ...state, ...overrides };
    const params = new URLSearchParams();
    if (next.segment !== primarySegment) params.set('tab', next.segment);
    if (next.segment !== 'staff' && next.subView !== 'connected') params.set('view', next.subView);
    if (next.search) params.set('search', next.search);
    if (next.segment !== 'staff' && next.subView === 'discover') {
      if (next.city) params.set('city', next.city);
      if (next.sort !== 'name_asc') params.set('sort', next.sort);
      if (next.page > 1) params.set('page', String(next.page));
    }
    if (next.profileId) params.set('profile', next.profileId);
    const query = params.toString();
    return `${baseHref}${query ? `?${query}` : ''}`;
  };
  const segmentItems = [
    { value: primarySegment, label: primaryLabel },
    { value: 'promoters' as const, label: 'Promoters' },
    { value: 'staff' as const, label: 'Staff' },
  ];
  const subViewItems = [
    { value: 'connected' as const, label: primarySubLabel },
    { value: 'discover' as const, label: 'Discover' },
    { value: 'requests' as const, label: 'Requests' },
  ];

  return (
    <PageContainer>
      <div className={rootClass}>
        <header className={styles['partnersHeader']}>
          <div className={styles['partnersTitle']}>
            <h1>Partners</h1>
          </div>
          <div className={styles['partnersHeaderActions']}>
            <nav className={styles['segmentTabs']} aria-label="Partner type">
              {segmentItems.map((item) => (
                <Link
                  key={item.value}
                  href={hrefFor({
                    segment: item.value,
                    subView: 'connected',
                    profileId: undefined,
                  })}
                  className={segment === item.value ? styles['segmentTabActive'] : ''}
                  aria-current={segment === item.value ? 'page' : undefined}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
        </header>
        {segment !== 'staff' ? (
          <nav className={styles['subTabs']} aria-label={`${segment} partner views`}>
            {subViewItems.map((item) => (
              <Link
                key={item.value}
                href={hrefFor({ subView: item.value, profileId: undefined })}
                className={subView === item.value ? styles['subTabActive'] : ''}
                aria-current={subView === item.value ? 'page' : undefined}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        ) : null}
        {showSearch ? (
          segment === 'staff' ? (
            <div className={[styles['partnerToolbar'], styles['partnerToolbarStaff']].join(' ')}>
              <form className={styles['staffSearchForm']} action={baseHref} method="get">
                <input type="hidden" name="tab" value={segment} />
                <SearchInput
                  className={styles['staffSearchInput']}
                  name="search"
                  value={staffQuery}
                  onChange={(event) => {
                    setStaffQuery(event.target.value);
                  }}
                  placeholder="Search staff"
                  aria-label="Search staff"
                />
              </form>
              <AddStaffButton
                {...(hostAccent ? { buttonClassName: styles['hostPrimaryButton'] } : {})}
                {...(studioCapability ? { defaultCapability: studioCapability } : {})}
                {...(onStaffChanged ? { onInvited: onStaffChanged } : {})}
                {...(organizationId ? { organizationId } : {})}
                disabled={!staffCanManage}
                disabledTitle="You need staff-management access to invite staff"
              />
              {staffQuery ? (
                <Link
                  className={styles['clearSearch']}
                  href={hrefFor({ search: '', profileId: undefined })}
                  onClick={() => {
                    setStaffQuery('');
                  }}
                >
                  Clear
                </Link>
              ) : null}
            </div>
          ) : (
            <form className={styles['partnerToolbar']} action={baseHref} method="get">
              <input type="hidden" name="tab" value={segment} />
              <input type="hidden" name="view" value={subView} />
              <SearchInput
                name="search"
                key={search}
                defaultValue={search}
                placeholder="Search partners"
                aria-label="Search partners"
              />
              {discovering ? (
                <>
                  {sort !== 'name_asc' ? <input type="hidden" name="sort" value={sort} /> : null}
                  <SearchInput
                    name="city"
                    key={`city:${city}`}
                    defaultValue={city}
                    maxLength={100}
                    placeholder="City"
                    aria-label="Filter by city"
                  />
                </>
              ) : null}
              <Button type="submit" variant="secondary">
                Search
              </Button>
              {search || (discovering && city) ? (
                <Link
                  className={styles['clearSearch']}
                  href={hrefFor({ search: '', city: '', page: 1, profileId: undefined })}
                >
                  Clear
                </Link>
              ) : null}
            </form>
          )
        ) : null}
        {discovering ? (
          <nav className={styles['subTabs']} aria-label="Sort partners">
            {DISCOVER_SORTS.map((item) => (
              <Link
                key={item.value}
                href={hrefFor({ sort: item.value, page: 1, profileId: undefined })}
                className={sort === item.value ? styles['subTabActive'] : ''}
                aria-current={sort === item.value ? 'true' : undefined}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        ) : null}
        {subView === 'requests' && segment !== 'staff' ? (
          requests.length ? (
            <div className={styles['requestList']}>
              {requests.map((request) => (
                <PartnerRequestCard
                  key={`${request.direction}-${request.id}`}
                  request={request}
                  hostAccent={hostAccent}
                  pendingRequestId={pendingRequestId ?? null}
                  pendingRequestAction={pendingRequestAction ?? null}
                  requestErrorId={requestErrorId ?? null}
                  requestError={requestError ?? null}
                  onApproveRequest={onApproveRequest}
                  onRejectRequest={onRejectRequest}
                  {...(organizationId ? { organizationId } : {})}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              title="No requests found"
              description="Incoming and outgoing partner requests will appear here."
            />
          )
        ) : segment === 'staff' ? (
          <StaffList
            staff={data.staff}
            invites={staffInvites}
            search={staffQuery}
            canManage={staffCanManage}
            isAdmin={isAdmin}
            staffError={staffError}
            revokingInviteId={revokingInviteId}
            revokeErrorId={revokeErrorId}
            revokeError={revokeError}
            {...(currentUserId ? { currentUserId } : {})}
            {...(currentUserEmail ? { currentUserEmail } : {})}
            {...(organizationId ? { organizationId } : {})}
            {...(onRevokeInvite ? { onRevokeInvite } : {})}
            {...(onStaffChanged ? { onStaffChanged } : {})}
            revokingMemberId={revokingMemberId}
            revokeAccessErrorId={revokeAccessErrorId}
            revokeAccessError={revokeAccessError}
            {...(onRevokeMemberAccess ? { onRevokeMemberAccess } : {})}
          />
        ) : records.length ? (
          <div className={profile ? styles['partnerResultsWithProfile'] : undefined}>
            <div className={styles['partnerGrid']}>
              {records.map((partner) => (
                <PartnerCard
                  key={partner.id}
                  partner={partner}
                  href={hrefFor({ profileId: partner.id })}
                />
              ))}
            </div>
            {profile ? (
              <PartnerProfilePanel
                partner={profile}
                closeHref={hrefFor({ profileId: undefined })}
                {...(hostAccent ? { primaryButtonClassName: styles['hostPrimaryButton'] } : {})}
                hostAccent={hostAccent}
                connecting={connectingPartnerId === profile.id}
                connectError={connectErrorId === profile.id ? (connectError ?? null) : null}
                onConnect={onConnect}
                {...(organizationId ? { organizationId } : {})}
              />
            ) : null}
          </div>
        ) : (
          <EmptyState
            title="No partners found"
            description={
              subView === 'discover'
                ? search || city || page > 1
                  ? 'Try a different name or city, or clear the search.'
                  : 'No partners are available to discover right now.'
                : 'Try a different search or explore the discover view.'
            }
            action={
              subView === 'discover' ? undefined : (
                <Link
                  className={styles['emptyLink']}
                  href={hrefFor({ search: '', subView: 'discover', profileId: undefined })}
                >
                  Browse discover
                </Link>
              )
            }
          />
        )}
        {discovering && (pageCount > 1 || page > 1) ? (
          <nav className={styles['discoverPages']} aria-label="Discover pages">
            {page > 1 ? (
              <Link href={hrefFor({ page: Math.min(page - 1, pageCount), profileId: undefined })}>
                Previous
              </Link>
            ) : null}
            <span>
              Page {page} of {pageCount} · {data.discoverTotal ?? 0} partners
            </span>
            {page < pageCount ? (
              <Link href={hrefFor({ page: page + 1, profileId: undefined })}>Next</Link>
            ) : null}
          </nav>
        ) : null}
      </div>
    </PageContainer>
  );
}
