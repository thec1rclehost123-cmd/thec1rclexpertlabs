'use client';

import { useEffect, useRef, useState } from 'react';

import { canManageRoleDto, assignableRoleSchema, organizationRoleSchema } from '@c1rcle/contracts';

import { Avatar, Button, IconButton } from '@/components/partner-v3';
import { describeApiError } from '@/lib/api/describe-error';
import { staffApi } from '@/lib/api/staff-api';
import { getActiveOrgId } from '@/lib/org/active-org';
import { useActorRole } from '@/lib/org/use-actor-role';

import styles from './partners.module.css';
import { roleOptionsFor } from './staff-roles';

import type { StaffMember } from '@/data/partner-data-source';
import type { UpdateMemberRoleRequest } from '@/lib/api/staff-api';

type EditableRole = UpdateMemberRoleRequest['role'];

function errorMessage(error: unknown): string {
  return describeApiError(error, 'Something went wrong. Please try again.');
}

/** The member's current role if it is one the picker can show, else null. */
function getInitialRole(backendRole?: string): EditableRole | null {
  const parsed = assignableRoleSchema.safeParse(backendRole);
  return parsed.success ? parsed.data : null;
}

export function PartnerStaffEditRoleDialog({
  member,
  onClose,
  onUpdated,
  organizationId,
}: {
  readonly member: StaffMember;
  readonly onClose: () => void;
  readonly onUpdated?: (() => void) | undefined;
  readonly organizationId?: string | undefined;
}) {
  const dialogRef = useRef<HTMLElement>(null);
  const initialRole = getInitialRole(member.backendRole);
  // The ladder: only roles below your own can be assigned, and only to people
  // below you. The server enforces it too; this avoids offering refused choices.
  const actorRole = useActorRole(organizationId ?? getActiveOrgId());
  const roleOptions = roleOptionsFor(actorRole);
  const targetRole = organizationRoleSchema.safeParse(member.backendRole);
  const canManageTarget =
    actorRole !== null && targetRole.success && canManageRoleDto(actorRole, targetRole.data);
  const [role, setRole] = useState<EditableRole | null>(initialRole);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const previousFocus = document.activeElement;
    const focusable = () =>
      Array.from(
        dialogRef.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), [href]',
        ) ?? [],
      );
    focusable()[0]?.focus();
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'Tab') {
        const items = focusable();
        const first = items[0];
        const last = items.at(-1);
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => {
      window.removeEventListener('keydown', handleEscape);
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, [onClose]);

  const canSubmit = role !== null && role !== initialRole && canManageTarget && !submitting;
  const accessDetails =
    member.permissions.length > 0 ? member.permissions : (member.capabilities ?? []);

  const handleProceed = () => {
    if (role === null) return;
    setSubmitting(true);
    setNotice('');

    const run = async () => {
      let orgId = organizationId ?? getActiveOrgId();
      if (!orgId) {
        try {
          const { resolveBrowserOrganizationId } =
            await import('@/lib/org/resolve-browser-organization');
          orgId = await resolveBrowserOrganizationId('venue');
        } catch {
          // ignore error
        }
      }
      if (!orgId) {
        setSubmitting(false);
        setNotice('No active organization selected.');
        return;
      }

      const targetUserId = member.userId ?? member.id;
      try {
        await staffApi.updateMemberRole(orgId, targetUserId, { role });
        onUpdated?.();
        onClose();
      } catch (error: unknown) {
        setSubmitting(false);
        setNotice(errorMessage(error));
      }
    };

    void run();
  };

  return (
    <div className={styles['dialogRoot']} role="presentation">
      <button
        type="button"
        className={styles['dialogScrim']}
        aria-label="Close edit role dialog"
        onClick={onClose}
      />
      <section
        ref={dialogRef}
        className={styles['staffDialog']}
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-role-title"
      >
        <div className={styles['dialogHeader']}>
          <div>
            <span className={styles['sectionKicker']}>Team access</span>
            <h2 id="edit-role-title">Edit staff role</h2>
            <p>Modify permissions and role assignment for this team member.</p>
          </div>
          <IconButton label="Close edit role dialog" onClick={onClose}>
            ×
          </IconButton>
        </div>

        <div className={styles['memberSummary']}>
          <Avatar name={member.name} />
          <div>
            <h3>{member.name}</h3>
            {member.email ? <p>{member.email}</p> : null}
            <span className={styles['currentRoleTag']}>Current role: {member.role}</span>
          </div>
        </div>

        {accessDetails.length > 0 ? (
          <details className={styles['currentAccess']}>
            <summary>Current access</summary>
            <ul>
              {accessDetails.map((permission) => (
                <li key={permission}>{permission}</li>
              ))}
            </ul>
          </details>
        ) : null}
        <fieldset className={styles['permissionFieldset']}>
          <legend>New Role</legend>
          <div className={styles['permissionOptions']}>
            {actorRole !== null && !canManageTarget ? (
              <p className={styles['dialogNotice']}>
                Your role cannot change this person’s access.
              </p>
            ) : null}
            {roleOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                className={[
                  styles['permissionToggle'],
                  role === option.value ? styles['permissionToggleActive'] : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                aria-pressed={role === option.value}
                onClick={() => {
                  setRole(option.value);
                  setNotice('');
                }}
              >
                <span aria-hidden="true">{role === option.value ? '✓' : '+'}</span>
                {option.label} · {option.hint}
              </button>
            ))}
          </div>
        </fieldset>

        {notice ? (
          <p className={styles['dialogNotice']} role="status">
            {notice}
          </p>
        ) : null}

        <div className={styles['dialogActions']}>
          <Button type="button" variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="button" variant="primary" disabled={!canSubmit} onClick={handleProceed}>
            {submitting ? 'Saving…' : 'Save role'}
          </Button>
        </div>
      </section>
    </div>
  );
}
