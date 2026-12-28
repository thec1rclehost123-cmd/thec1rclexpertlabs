'use client';

import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';

import { Button, EmptyState, ErrorState, LoadingState } from '@c1rcle/ui';

import { LabeledId } from '@/components/admin/labeled-id';
import {
  ListPager,
  ListToolbar,
  labelOptions,
  useListControls,
} from '@/components/admin/list-controls';
import { PageHeader } from '@/components/admin/page-header';
import { useRecordDetails } from '@/components/admin/record-details';
import { exportAuditCsv, listAdmins, listAudit } from '@/lib/admin/admin-api';
import {
  AUDIT_ACTION_LABELS,
  auditActionTone,
  formatEpochMs,
  StatusBadge,
} from '@/lib/admin/format';
import { changedFields, fieldLabel } from '@/lib/admin/record-fields';

/** Each changed field in plain words: "Status: active → suspended". */
function AuditChanges({
  before,
  after,
}: {
  readonly before: Record<string, unknown> | null;
  readonly after: Record<string, unknown> | null;
}) {
  const changes = changedFields(before, after);
  if (changes.length === 0) {
    return <span className="text-xs text-muted-foreground">No field changes recorded</span>;
  }
  return (
    <ul className="flex flex-col gap-1 text-xs">
      {changes.map((change) => (
        <li key={change.key} className="break-words">
          <span className="text-muted-foreground">{change.label}:</span> {change.before} →{' '}
          <span className="font-medium">{change.after}</span>
        </li>
      ))}
    </ul>
  );
}

export default function AuditDesk() {
  const controls = useListControls({ action: '', targetId: '' });
  const { rowProps, detailsDialog } = useRecordDetails();
  const list = useQuery({
    queryKey: ['admin', 'audit', controls.params],
    queryFn: () => listAudit(controls.params),
    placeholderData: keepPreviousData,
  });

  // Until the API sends `adminName`, the admin list supplies who made a change.
  const namesMissing = list.data?.items.some((record) => !record.adminName) ?? false;
  const admins = useQuery({
    queryKey: ['admin', 'admins', 'directory'],
    queryFn: () => listAdmins({ limit: 100 }),
    enabled: namesMissing,
  });
  const adminEmails = new Map(admins.data?.items.map((admin) => [admin.id, admin.email]));

  const exportMutation = useMutation({
    mutationFn: () => exportAuditCsv(),
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between gap-4">
        <PageHeader
          title="Audit trail"
          description="Immutable log of privileged actions — who changed what, against which target, with the before/after payload and reason."
        />
        <div className="flex items-end gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={exportMutation.isPending}
            onClick={() => {
              exportMutation.mutate();
            }}
            aria-busy={exportMutation.isPending}
          >
            {exportMutation.isPending ? 'Exporting…' : 'Export CSV'}
          </Button>
        </div>
      </div>

      {detailsDialog}
      <ListToolbar
        controls={controls}
        pageInfo={list.data?.pageInfo}
        filters={[
          { key: 'action', label: 'Action', options: labelOptions(AUDIT_ACTION_LABELS) },
          { key: 'targetId', label: 'Target ID' },
        ]}
        placeholder="Action, reason, target, or admin ID"
      />
      {list.isPending ? (
        <LoadingState label="Loading the audit trail…" />
      ) : list.isError ? (
        <ErrorState
          description="The audit trail could not be loaded. Please retry."
          onRetry={() => void list.refetch()}
        />
      ) : list.data.items.length === 0 ? (
        <EmptyState title="No audit records" description="Nothing matches this filter." />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full divide-y divide-border text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3">
                  Action
                </th>
                <th scope="col" className="px-4 py-3">
                  Target
                </th>
                <th scope="col" className="px-4 py-3">
                  Changed by
                </th>
                <th scope="col" className="px-4 py-3">
                  What changed
                </th>
                <th scope="col" className="px-4 py-3">
                  Reason
                </th>
                <th scope="col" className="px-4 py-3">
                  When
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {list.data.items.map((record) => {
                const changedBy = record.adminName ?? adminEmails.get(record.adminId);
                return (
                  <tr
                    key={record.id}
                    {...rowProps(AUDIT_ACTION_LABELS[record.action] ?? record.action, record)}
                  >
                    <td className="px-4 py-3">
                      <StatusBadge
                        label={AUDIT_ACTION_LABELS[record.action] ?? record.action}
                        tone={auditActionTone(record.action)}
                      />
                    </td>
                    <td className="px-4 py-3">
                      {record.targetName !== null ? (
                        <p className="font-medium">{record.targetName}</p>
                      ) : null}
                      <LabeledId
                        label={`${fieldLabel(record.targetType)} ID`}
                        value={record.targetId}
                      />
                    </td>
                    <td className="px-4 py-3">
                      {changedBy === undefined ? (
                        <LabeledId label="Admin ID" value={record.adminId} />
                      ) : (
                        <p className="font-medium">{changedBy}</p>
                      )}
                      <p className="text-xs text-muted-foreground">
                        {record.adminRole ?? 'Role not recorded'}
                      </p>
                    </td>
                    <td className="max-w-md px-4 py-3">
                      <AuditChanges before={record.before} after={record.after} />
                    </td>
                    <td className="max-w-md px-4 py-3 text-muted-foreground">
                      {record.reason ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {formatEpochMs(record.occurredAt)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ListPager
        controls={controls}
        pageInfo={list.data?.pageInfo}
        isUpdating={list.isPlaceholderData}
      />

      {exportMutation.isError ? (
        <p role="alert" className="text-sm text-destructive">
          The CSV could not be generated. Please retry.
        </p>
      ) : null}
    </div>
  );
}
