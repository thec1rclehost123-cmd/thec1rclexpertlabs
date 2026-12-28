'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { Button, EmptyState, ErrorState, LoadingState } from '@c1rcle/ui';

import { useConfirm } from '@/components/admin/confirm-dialog';
import { LabeledId } from '@/components/admin/labeled-id';
import {
  ListPager,
  ListToolbar,
  useListControls,
  labelOptions,
} from '@/components/admin/list-controls';
import { PageHeader } from '@/components/admin/page-header';
import { useRecordDetails } from '@/components/admin/record-details';
import {
  exportHostsCsv,
  listHosts,
  reinstateOrganization,
  suspendOrganization,
} from '@/lib/admin/admin-api';
import {
  formatDateTime,
  StatusBadge,
  HOST_STATUS_LABELS,
  hostStatusTone,
} from '@/lib/admin/format';

interface Suspending {
  readonly organizationId: string;
}

export default function HostsDesk() {
  const queryClient = useQueryClient();
  const { confirm, dialog } = useConfirm();
  const [suspending, setSuspending] = useState<Suspending | null>(null);

  const controls = useListControls({ status: '' });
  const { rowProps, detailsDialog } = useRecordDetails();
  const list = useQuery({
    queryKey: ['admin', 'hosts', 'list', controls.params],
    queryFn: () => listHosts(controls.params),
    // Keep the current rows on screen while the next page or search loads.
    placeholderData: keepPreviousData,
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'hosts'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'overview'] });
  };

  const suspendMutation = useMutation({
    mutationFn: () => {
      if (suspending === null) {
        throw new Error('No organization selected');
      }
      return suspendOrganization(suspending.organizationId);
    },
    onSuccess: () => {
      setSuspending(null);
      invalidate();
    },
  });

  const reinstateMutation = useMutation({
    mutationFn: (organizationId: string) => reinstateOrganization(organizationId),
    onSuccess: invalidate,
  });

  const exportMutation = useMutation({
    mutationFn: () => exportHostsCsv(),
  });

  return (
    <div className="flex flex-col gap-6">
      {dialog}
      <div className="flex items-start justify-between gap-4">
        <PageHeader
          title="Hosts"
          description="Organizer organizations and their platform fee. Suspend/reinstate are Tier-2 commands — a single ops/admin decision, recorded to the audit trail. Commission adjustments are a separate Tier-3 proposal action, not a direct edit."
        />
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

      {detailsDialog}
      <ListToolbar
        controls={controls}
        pageInfo={list.data?.pageInfo}
        filters={[{ key: 'status', label: 'Status', options: labelOptions(HOST_STATUS_LABELS) }]}
        placeholder="Name, handle or host or owner ID"
      />
      {list.isPending ? (
        <LoadingState label="Loading hosts…" />
      ) : list.isError ? (
        <ErrorState
          description="Hosts could not be loaded. Please retry."
          onRetry={() => void list.refetch()}
        />
      ) : list.data.items.length === 0 && controls.isNarrowed ? (
        <EmptyState title="No matches" description="Try another search or filter." />
      ) : list.data.items.length === 0 ? (
        <EmptyState title="No hosts" description="No organizer organizations yet." />
      ) : (
        <div className="table-sticky-actions overflow-x-auto rounded-lg border border-border">
          <table className="w-full divide-y divide-border text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3">
                  Host
                </th>
                <th scope="col" className="px-4 py-3">
                  Status
                </th>
                <th scope="col" className="px-4 py-3">
                  Platform fee
                </th>
                <th scope="col" className="px-4 py-3">
                  Members
                </th>
                <th scope="col" className="px-4 py-3">
                  Created
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {list.data.items.map((host) => (
                <tr key={host.id} {...rowProps(host.name, host)}>
                  <td className="px-4 py-3">
                    <p className="font-medium">{host.name}</p>
                    <div className="mt-0.5 flex flex-col gap-0.5">
                      <LabeledId label="Handle" value={host.slug} copyable={false} />
                      <LabeledId label="Host ID" value={host.id} />
                      <LabeledId label="Owner user ID" value={host.ownerId} />
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      label={HOST_STATUS_LABELS[host.status]}
                      tone={hostStatusTone(host.status)}
                    />
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{host.platformFeePercent}%</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {host.memberCount.toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {formatDateTime(host.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    {host.status === 'archived' ? (
                      <p className="text-right text-xs text-muted-foreground">—</p>
                    ) : host.status === 'active' ? (
                      suspending?.organizationId === host.id ? (
                        <div className="flex justify-end items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={suspendMutation.isPending}
                            onClick={() => {
                              setSuspending(null);
                            }}
                          >
                            Cancel
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={suspendMutation.isPending}
                            onClick={() => {
                              suspendMutation.mutate();
                            }}
                            aria-busy={suspendMutation.isPending}
                          >
                            {suspendMutation.isPending ? 'Suspending…' : 'Confirm suspend'}
                          </Button>
                        </div>
                      ) : (
                        <div className="flex justify-end">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setSuspending({ organizationId: host.id });
                            }}
                          >
                            Suspend
                          </Button>
                        </div>
                      )
                    ) : (
                      <div className="flex justify-end">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={reinstateMutation.isPending}
                          onClick={() => {
                            void confirm({
                              title: 'Reinstate this host?',
                              consequence:
                                'The host becomes active again and can run events and sell tickets straight away.',
                              confirmLabel: 'Yes, reinstate',
                              details: (
                                <>
                                  <p>
                                    <span className="text-muted-foreground">Host:</span> {host.name}
                                  </p>
                                </>
                              ),
                            }).then((result) => {
                              if (result !== null) {
                                reinstateMutation.mutate(host.id);
                              }
                            });
                          }}
                          aria-busy={reinstateMutation.isPending}
                        >
                          {reinstateMutation.isPending ? 'Reinstating…' : 'Reinstate'}
                        </Button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <ListPager
        controls={controls}
        pageInfo={list.data?.pageInfo}
        isUpdating={list.isPlaceholderData}
      />

      {suspendMutation.isError ? (
        <p role="alert" className="text-sm text-destructive">
          The organization could not be suspended. It is safe to retry — the request is
          idempotency-keyed.
        </p>
      ) : null}
      {reinstateMutation.isError ? (
        <p role="alert" className="text-sm text-destructive">
          The organization could not be reinstated. It is safe to retry — the request is
          idempotency-keyed.
        </p>
      ) : null}
      {exportMutation.isError ? (
        <p role="alert" className="text-sm text-destructive">
          The CSV could not be generated. Please retry.
        </p>
      ) : null}
    </div>
  );
}
