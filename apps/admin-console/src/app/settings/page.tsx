'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { useSession } from '@c1rcle/auth';
import { Button, ErrorState, LoadingState, TextField } from '@c1rcle/ui';

import { useConfirm } from '@/components/admin/confirm-dialog';
import { PageHeader } from '@/components/admin/page-header';
import { getPlatformSettings, listAdmins, updatePlatformSettings } from '@/lib/admin/admin-api';
import { ADMIN_ROLE_LABELS, formatDateTime, formatPaise, StatusBadge } from '@/lib/admin/format';

/** Shows the fee rate as a percentage under the field (e.g. "0.15" → "= 15%"). */
function feeRateHint(draft: string, saved: number | undefined): { hint?: string } {
  const value = draft === '' ? saved : Number(draft);
  if (value === undefined || !Number.isFinite(value) || value < 0 || value > 1) {
    return {};
  }
  return { hint: `= ${String(Math.round(value * 10000) / 100)}%` };
}

/**
 * Shows a paise input's value in the console's money style under the field
 * (e.g. "50000" → "= ₹500.00"), so admins never have to convert paise in
 * their head. Uses the draft while typing, otherwise the saved value.
 */
function paiseHint(draft: string, saved: number | undefined): { hint?: string } {
  const value = draft === '' ? saved : Number(draft);
  if (value === undefined || !Number.isInteger(value) || value < 0) {
    return {};
  }
  return { hint: `= ${formatPaise(value)}` };
}

/**
 * ─── Admin settings ───────────────────────────────────────────────────────────
 * The admin's own profile (read-only — password/account changes go through
 * Better Auth's UI, v1's settings screen was mostly dead code) and, new in
 * Phase 7, the platform-wide settings singleton: the refund approval
 * thresholds the amount-tier logic reads at request time, the platform fee
 * rate, and maintenance mode. Threshold updates take effect on the next
 * refund request — no restart, no migration.
 */
export default function SettingsDesk() {
  const { user } = useSession();
  const queryClient = useQueryClient();
  const { confirm, dialog } = useConfirm();

  const admins = useQuery({
    queryKey: ['admin', 'admins', 'self'],
    queryFn: () => listAdmins({ limit: 100 }),
    enabled: user !== null,
  });

  const self = admins.data?.items.find((admin) => admin.id === user?.id) ?? null;

  const platformSettings = useQuery({
    queryKey: ['admin', 'settings', 'platform'],
    queryFn: () => getPlatformSettings(),
    enabled: user !== null,
  });

  const [feeRateDraft, setFeeRateDraft] = useState('');
  const [singleDraft, setSingleDraft] = useState('');
  const [dualDraft, setDualDraft] = useState('');

  const settings = platformSettings.data;

  // Mirrors the Commissions desk's validate-before-enable pattern: an empty
  // field means "leave unchanged" (valid), a non-empty field must parse to
  // something the backend schema will actually accept. Without this, a
  // non-numeric string reaches `Number()` as NaN, which zod then rejects
  // deep inside the mutation with a generic "Save failed" and no indication
  // of which field or why.
  const feeRateValid =
    feeRateDraft === '' ||
    (Number.isFinite(Number(feeRateDraft)) &&
      Number(feeRateDraft) >= 0 &&
      Number(feeRateDraft) <= 1);
  const singleValid =
    singleDraft === '' || (Number.isInteger(Number(singleDraft)) && Number(singleDraft) >= 0);
  const dualValid =
    dualDraft === '' || (Number.isInteger(Number(dualDraft)) && Number(dualDraft) >= 0);
  const draftsValid = feeRateValid && singleValid && dualValid;

  const saveMutation = useMutation({
    mutationFn: () =>
      updatePlatformSettings({
        platformFeeRate: feeRateDraft === '' ? undefined : Number(feeRateDraft),
        refundSingleApproverThresholdPaise: singleDraft === '' ? undefined : Number(singleDraft),
        refundDualApproverThresholdPaise: dualDraft === '' ? undefined : Number(dualDraft),
        maintenanceMode: settings?.maintenanceMode,
      }),
    onSuccess: (updated) => {
      void queryClient.setQueryData(['admin', 'settings', 'platform'], updated);
      setFeeRateDraft('');
      setSingleDraft('');
      setDualDraft('');
    },
  });

  const maintenanceMutation = useMutation({
    mutationFn: (maintenanceMode: boolean) => updatePlatformSettings({ maintenanceMode }),
    onSuccess: (updated) => {
      void queryClient.setQueryData(['admin', 'settings', 'platform'], updated);
    },
  });

  const dirty = feeRateDraft !== '' || singleDraft !== '' || dualDraft !== '';

  return (
    <div className="flex flex-col gap-6">
      {dialog}
      <PageHeader
        title="Settings"
        description="Your admin profile and platform-wide settings. To change your password or account details, use your sign-in account."
      />

      {user === null ? (
        <ErrorState description="You are signed out. Please sign in again to see your settings." />
      ) : admins.isPending ? (
        <LoadingState label="Loading profile…" />
      ) : admins.isError ? (
        <ErrorState
          description="Your admin record could not be loaded. Please retry."
          onRetry={() => void admins.refetch()}
        />
      ) : (
        <div className="max-w-lg rounded-lg border border-border p-6">
          <dl className="flex flex-col gap-4 text-sm">
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">Email</dt>
              <dd className="mt-1">{user.email}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Platform role
              </dt>
              <dd className="mt-1">
                {self === null ? (
                  <span className="text-muted-foreground">
                    No platform admin role assigned to this account
                  </span>
                ) : (
                  <StatusBadge
                    label={ADMIN_ROLE_LABELS[self.role]}
                    tone={self.isActive ? 'success' : 'muted'}
                  />
                )}
              </dd>
            </div>
            {self !== null ? (
              <div>
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                  Admin since
                </dt>
                <dd className="mt-1 text-muted-foreground">{formatDateTime(self.createdAt)}</dd>
              </div>
            ) : null}
          </dl>
        </div>
      )}

      {platformSettings.isPending ? (
        <LoadingState label="Loading platform settings…" />
      ) : platformSettings.isError ? (
        <div className="max-w-2xl">
          <ErrorState
            description="Platform settings could not be loaded. Please retry."
            onRetry={() => void platformSettings.refetch()}
          />
        </div>
      ) : (
        <div className="max-w-2xl rounded-lg border border-border p-6">
          <h2 className="text-sm font-semibold">Platform settings</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Changes take effect immediately for new orders and refund requests.
            {settings !== undefined ? ` Last updated ${formatDateTime(settings.updatedAt)}.` : ''}
          </p>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <TextField
              label="Platform fee rate"
              type="number"
              min={0}
              max={1}
              step={0.01}
              value={feeRateDraft}
              onChange={(event) => {
                setFeeRateDraft(event.target.value);
              }}
              placeholder={settings !== undefined ? String(settings.platformFeeRate) : ''}
              {...feeRateHint(feeRateDraft, settings?.platformFeeRate)}
              {...(feeRateDraft !== '' && !feeRateValid
                ? { error: 'Enter a value between 0 and 1 — for example, 0.15 means 15%.' }
                : {})}
            />
            <TextField
              label="One-approver limit (in paise)"
              type="number"
              min={0}
              step={100}
              value={singleDraft}
              onChange={(event) => {
                setSingleDraft(event.target.value);
              }}
              {...paiseHint(singleDraft, settings?.refundSingleApproverThresholdPaise)}
              placeholder={
                settings !== undefined ? String(settings.refundSingleApproverThresholdPaise) : ''
              }
              {...(singleDraft !== '' && !singleValid
                ? { error: 'Enter a whole number of paise (100 paise = ₹1).' }
                : {})}
            />
            <TextField
              label="Two-approver limit (in paise)"
              type="number"
              min={0}
              step={100}
              value={dualDraft}
              onChange={(event) => {
                setDualDraft(event.target.value);
              }}
              {...paiseHint(dualDraft, settings?.refundDualApproverThresholdPaise)}
              placeholder={
                settings !== undefined ? String(settings.refundDualApproverThresholdPaise) : ''
              }
              {...(dualDraft !== '' && !dualValid
                ? { error: 'Enter a whole number of paise (100 paise = ₹1).' }
                : {})}
            />
            <div className="flex items-end gap-2">
              <Button
                variant="primary"
                disabled={!dirty || !draftsValid || saveMutation.isPending}
                onClick={() => {
                  saveMutation.mutate();
                }}
              >
                {saveMutation.isPending ? 'Saving…' : 'Save'}
              </Button>
              {dirty ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setFeeRateDraft('');
                    setSingleDraft('');
                    setDualDraft('');
                  }}
                >
                  Reset
                </Button>
              ) : null}
              {saveMutation.isError ? (
                <span role="alert" className="text-xs text-destructive">
                  The changes could not be saved. Please try again.
                </span>
              ) : null}
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
            <div>
              <p className="text-sm font-medium">Maintenance mode</p>
              <p className="text-xs text-muted-foreground">
                {settings?.maintenanceMode
                  ? 'On — parts of the platform are paused for users until you turn it off.'
                  : 'Off — the platform is running normally.'}
              </p>
            </div>
            <Button
              variant={settings?.maintenanceMode ? 'destructive' : 'outline'}
              size="sm"
              disabled={maintenanceMutation.isPending}
              onClick={() => {
                const turnOn = settings?.maintenanceMode !== true;
                void confirm(
                  turnOn
                    ? {
                        title: 'Turn on maintenance mode?',
                        consequence:
                          'Parts of the platform will be paused for all users until you turn it off again.',
                        confirmLabel: 'Yes, turn on',
                        tone: 'destructive',
                      }
                    : {
                        title: 'Turn off maintenance mode?',
                        consequence:
                          'The platform goes back to normal for all users straight away.',
                        confirmLabel: 'Yes, turn off',
                      },
                ).then((result) => {
                  if (result !== null) {
                    maintenanceMutation.mutate(turnOn);
                  }
                });
              }}
            >
              {maintenanceMutation.isPending
                ? 'Updating…'
                : settings?.maintenanceMode
                  ? 'Turn off'
                  : 'Turn on'}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
