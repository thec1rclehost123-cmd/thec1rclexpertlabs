'use client';

import { useEffect, useState } from 'react';

import { isApiClientError } from '@c1rcle/api-client';

import { Button, IconButton } from '@/components/partner-v3';
import { describeApiError } from '@/lib/api/describe-error';
import { staffApi } from '@/lib/api/staff-api';
import { getActiveOrgId } from '@/lib/org/active-org';
import { useActorRole } from '@/lib/org/use-actor-role';

import styles from './partners.module.css';
import { roleOptionsFor } from './staff-roles';

import type { CreateInvitationRequest } from '@/lib/api/staff-api';

type InviteRole = CreateInvitationRequest['role'];

// Deliberately loose: one @, something before it, a dotted domain after it.
// The gateway is the real authority; this only catches obvious typos early.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateEmail(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return 'Enter an email address to invite.';
  if (!EMAIL_PATTERN.test(trimmed)) {
    return 'Enter a valid email address, like name@example.com.';
  }
  return '';
}

/** Splits a gateway failure into an email-field message and a general notice. */
function splitInviteError(error: unknown): { emailError: string; notice: string } {
  const fallback = "We couldn't send the invite. Please try again.";
  if (isApiClientError(error)) {
    const fieldErrors = error.fieldErrors ?? {};
    const emailMessages = fieldErrors['email'] ?? [];
    const otherDetails = Object.entries(fieldErrors)
      .filter(([field]) => field !== 'email')
      .flatMap(([, messages]) => messages);
    const emailError =
      emailMessages.length > 0 ? 'Enter a valid email address, like name@example.com.' : '';
    if (otherDetails.length > 0) {
      return { emailError, notice: otherDetails.slice(0, 3).join(' ') };
    }
    if (emailError) return { emailError, notice: '' };
    if (error.status === 409) {
      return { emailError: '', notice: 'This person is already a member or has a pending invite.' };
    }
    if (
      (error.status === 400 || error.status === 422) &&
      /validation failed/i.test(error.message)
    ) {
      return {
        emailError: '',
        notice: 'Some details were not accepted. Check the email address and role, then try again.',
      };
    }
    if (error.status === 403) {
      return { emailError: '', notice: "You don't have permission to invite with this role." };
    }
    return { emailError: '', notice: describeApiError(error, fallback) };
  }
  return { emailError: '', notice: describeApiError(error, fallback) };
}

export function PartnerStaffInviteDialog({
  onClose,
  onInvited,
  defaultCapability,
  organizationId,
  initialEmail,
  initialRole,
}: {
  readonly onClose: () => void;
  readonly onInvited?: (() => void) | undefined;
  readonly defaultCapability?: 'venue' | 'host' | undefined;
  readonly organizationId?: string | undefined;
  readonly initialEmail?: string | undefined;
  readonly initialRole?: InviteRole | undefined;
}) {
  const [email, setEmail] = useState(initialEmail ?? '');
  // Only the roles this person may hand out are offered; the server enforces
  // the same ladder, this just avoids offering choices it would refuse.
  const actorRole = useActorRole(organizationId ?? getActiveOrgId());
  const roleOptions = roleOptionsFor(actorRole);
  const [chosenRole, setRole] = useState<InviteRole | null>(initialRole ?? null);
  const role: InviteRole | null =
    chosenRole !== null && roleOptions.some((option) => option.value === chosenRole)
      ? chosenRole
      : (roleOptions[roleOptions.length - 1]?.value ?? null);
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState('');
  const [emailError, setEmailError] = useState('');

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEscape);
    return () => {
      window.removeEventListener('keydown', handleEscape);
    };
  }, [onClose]);

  const canSubmit = email.trim().length > 0 && confirmed && !submitting && role !== null;

  const handleProceed = () => {
    const trimmedEmail = email.trim();
    const emailProblem = validateEmail(trimmedEmail);
    if (emailProblem) {
      setEmailError(emailProblem);
      document.getElementById('staff-email')?.focus();
      return;
    }
    if (role === null) {
      setNotice('Pick a role first.');
      return;
    }
    setSubmitting(true);
    setNotice('');

    const run = async () => {
      let orgId = organizationId ?? getActiveOrgId();
      if (!orgId) {
        try {
          const { resolveBrowserOrganizationId } =
            await import('@/lib/org/resolve-browser-organization');
          orgId = await resolveBrowserOrganizationId(defaultCapability ?? 'venue');
        } catch {
          // ignore error
        }
      }
      if (!orgId) {
        setSubmitting(false);
        setNotice('No active organization selected. Select an organization first.');
        return;
      }

      try {
        await staffApi.createInvitation(orgId, {
          email: trimmedEmail,
          role,
          ...(defaultCapability ? { capabilities: [defaultCapability] } : {}),
        });
        onInvited?.();
        onClose();
      } catch (error: unknown) {
        setSubmitting(false);
        const split = splitInviteError(error);
        setEmailError(split.emailError);
        setNotice(split.notice);
        if (split.emailError) document.getElementById('staff-email')?.focus();
      }
    };

    void run();
  };

  return (
    <div className={styles['dialogRoot']} role="presentation">
      <button
        type="button"
        className={styles['dialogScrim']}
        aria-label="Close add staff dialog"
        onClick={onClose}
      />
      <section
        className={styles['staffDialog']}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-staff-title"
      >
        <div className={styles['dialogHeader']}>
          <div>
            <span className={styles['sectionKicker']}>Team access</span>
            <h2 id="add-staff-title">{initialEmail ? 'Add staff again' : 'Add staff'}</h2>
            <p>
              {initialEmail
                ? 'Re-invite this staff member. A new invitation will be sent with fresh temporary credentials.'
                : "Invite a teammate by email. We'll send them a link to join with the role you pick."}
            </p>
          </div>
          <IconButton label="Close add staff dialog" onClick={onClose}>
            ×
          </IconButton>
        </div>
        <div className={styles['fieldGroup']}>
          <label className={styles['fieldLabel']} htmlFor="staff-email">
            Email
            <input
              id="staff-email"
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setEmailError('');
                setNotice('');
              }}
              onBlur={() => {
                if (email.trim()) setEmailError(validateEmail(email));
              }}
              placeholder="teammate@email.com"
              autoComplete="email"
              aria-invalid={emailError ? true : undefined}
              aria-describedby={emailError ? 'staff-email-error' : undefined}
            />
          </label>
          {emailError ? (
            <p id="staff-email-error" className={styles['fieldError']} role="alert">
              {emailError}
            </p>
          ) : null}
        </div>
        <fieldset className={styles['permissionFieldset']}>
          <legend>Role</legend>
          <div className={styles['permissionOptions']}>
            {roleOptions.length === 0 ? (
              <p className={styles['dialogNotice']}>
                {actorRole === null
                  ? 'Checking what you can assign…'
                  : 'Your role cannot invite team members.'}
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
        <label className={styles['confirmLabel']}>
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(event) => {
              setConfirmed(event.target.checked);
              setNotice('');
            }}
          />{' '}
          <span>
            I confirm this person should have{' '}
            {roleOptions.find((o) => o.value === role)?.label ?? 'this'} access
            {defaultCapability ? ` on this ${defaultCapability} organisation` : ''}.
          </span>
        </label>
        {notice ? (
          <p className={styles['dialogNotice']} role="status">
            {notice}
          </p>
        ) : null}
        <Button type="button" variant="primary" disabled={!canSubmit} onClick={handleProceed}>
          {submitting ? 'Sending…' : 'Send invite'}
        </Button>
      </section>
    </div>
  );
}

export function AddStaffButton({
  buttonClassName,
  defaultCapability,
  onInvited,
  disabled = false,
  disabledTitle,
  organizationId,
}: {
  readonly buttonClassName?: string;
  readonly defaultCapability?: 'venue' | 'host' | undefined;
  readonly onInvited?: (() => void) | undefined;
  readonly disabled?: boolean;
  readonly disabledTitle?: string | undefined;
  readonly organizationId?: string | undefined;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        type="button"
        variant="primary"
        className={buttonClassName}
        disabled={disabled}
        {...(disabled && disabledTitle ? { title: disabledTitle } : {})}
        onClick={() => {
          setOpen(true);
        }}
      >
        Add staff
      </Button>
      {open && !disabled ? (
        <PartnerStaffInviteDialog
          onClose={() => {
            setOpen(false);
          }}
          {...(onInvited ? { onInvited } : {})}
          {...(defaultCapability ? { defaultCapability } : {})}
          {...(organizationId ? { organizationId } : {})}
        />
      ) : null}
    </>
  );
}
