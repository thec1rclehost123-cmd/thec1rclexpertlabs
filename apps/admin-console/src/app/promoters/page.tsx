'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { Button, EmptyState, ErrorState, LoadingState } from '@c1rcle/ui';

import { useConfirm } from '@/components/admin/confirm-dialog';
import { PageHeader } from '@/components/admin/page-header';
import {
  exportPromotersCsv,
  listPromoterAssignments,
  PROMOTER_REASON_MIN_LENGTH,
  reinstatePromoter,
  suspendPromoter,
} from '@/lib/admin/admin-api';
import {
  formatDateTime,
  formatPaise,
  promoterAssignmentStatusTone,
  PROMOTER_ASSIGNMENT_STATUS_LABELS,
  shortId,
  StatusBadge,
} from '@/lib/admin/format';

interface PromoterAction {
  readonly promoterId: string;
  readonly reason: string;
}

export default function PromotersDesk() {
  const queryClient = useQueryClient();
  const { confirm, dialog } = useConfirm();

  const list = useQuery({
    queryKey: ['admin', 'promoters'],
    queryFn: () => listPromoterAssignments(100),
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'promoters'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'overview'] });
  };

  const suspendMutation = useMutation({
    mutationFn: ({ promoterId, reason }: PromoterAction) => suspendPromoter(promoterId, reason),
    onSuccess: invalidate,
  });

  const reinstateMutation = useMutation({
    mutationFn: ({ promoterId, reason }: PromoterAction) => reinstatePromoter(promoterId, reason),
    onSuccess: invalidate,
  });

  const reasonField = (label: string, placeholder: string) => ({
    required: true,
    label,
    placeholder,
    minLength: PROMOTER_REASON_MIN_LENGTH,
  });

  const exportMutation = useMutation({
    mutationFn: () => exportPromotersCsv(),
  });

  return (
    <div className="flex flex-col gap-6">
      {dialog}
      <div className="flex items-start justify-between gap-4">
        <PageHeader
          title="Promoters"
          description="Platform-wide promoter assignments, across every event. V2 has no standalone promoter entity — a promoter is an organization member with a versioned commission assignment per event. Suspending a promoter bulk-transitions all of their assignments — a Tier-2 command, idempotent (a repeat suspend is a no-op)."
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

      {list.isPending ? (
        <LoadingState label="Loading promoter assignments…" />
      ) : list.isError ? (
        <ErrorState
          description="Promoter assignments could not be loaded. Please retry."
          onRetry={() => void list.refetch()}
        />
      ) : list.data.items.length === 0 ? (
        <EmptyState title="No promoter assignments" description="Nothing has been assigned yet." />
      ) : (
        <div className="table-sticky-actions overflow-x-auto rounded-lg border border-border">
          <table className="w-full divide-y divide-border text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3">
                  Promoter
                </th>
                <th scope="col" className="px-4 py-3">
                  Event
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Rate
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Flat fee
                </th>
                <th scope="col" className="px-4 py-3">
                  Status
                </th>
                <th scope="col" className="px-4 py-3">
                  Assigned
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {list.data.items.map((assignment) => (
                <tr key={assignment.id}>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                    {shortId(assignment.promoterId)}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                    {shortId(assignment.eventId)}
                  </td>
                  <td className="px-4 py-3 text-right">{assignment.ratePercent}%</td>
                  <td className="px-4 py-3 text-right">
                    {assignment.flatPaise > 0 ? formatPaise(assignment.flatPaise) : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      label={PROMOTER_ASSIGNMENT_STATUS_LABELS[assignment.status]}
                      tone={promoterAssignmentStatusTone(assignment.status)}
                    />
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {formatDateTime(assignment.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    {assignment.status === 'active' ? (
                      <div className="flex justify-end">
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={suspendMutation.isPending}
                          onClick={() => {
                            void confirm({
                              title: 'Suspend this promoter?',
                              consequence:
                                'Every assignment this promoter holds is suspended, across all events. They stop earning commission until reinstated.',
                              confirmLabel: 'Yes, suspend',
                              tone: 'destructive',
                              reason: reasonField(
                                'Reason',
                                'Why is this promoter being suspended?',
                              ),
                              details: (
                                <>
                                  <p>
                                    <span className="text-muted-foreground">Promoter ID:</span>{' '}
                                    <span className="break-all font-mono text-xs">
                                      {assignment.promoterId}
                                    </span>
                                  </p>
                                  <p>
                                    <span className="text-muted-foreground">Event ID:</span>{' '}
                                    <span className="break-all font-mono text-xs">
                                      {assignment.eventId}
                                    </span>
                                  </p>
                                </>
                              ),
                            }).then((result) => {
                              if (result !== null) {
                                suspendMutation.mutate({
                                  promoterId: assignment.promoterId,
                                  reason: result.reason,
                                });
                              }
                            });
                          }}
                          aria-busy={suspendMutation.isPending}
                        >
                          {suspendMutation.isPending ? 'Suspending…' : 'Suspend'}
                        </Button>
                      </div>
                    ) : assignment.status === 'suspended' ? (
                      <div className="flex justify-end">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={reinstateMutation.isPending}
                          onClick={() => {
                            void confirm({
                              title: 'Reinstate this promoter?',
                              consequence:
                                'The promoter becomes active again and can earn commission on this event straight away.',
                              confirmLabel: 'Yes, reinstate',
                              reason: reasonField(
                                'Reason',
                                'Why is this promoter being reinstated?',
                              ),
                              details: (
                                <>
                                  <p>
                                    <span className="text-muted-foreground">Promoter ID:</span>{' '}
                                    <span className="break-all font-mono text-xs">
                                      {assignment.promoterId}
                                    </span>
                                  </p>
                                  <p>
                                    <span className="text-muted-foreground">Event ID:</span>{' '}
                                    <span className="break-all font-mono text-xs">
                                      {assignment.eventId}
                                    </span>
                                  </p>
                                </>
                              ),
                            }).then((result) => {
                              if (result !== null) {
                                reinstateMutation.mutate({
                                  promoterId: assignment.promoterId,
                                  reason: result.reason,
                                });
                              }
                            });
                          }}
                          aria-busy={reinstateMutation.isPending}
                        >
                          {reinstateMutation.isPending ? 'Reinstating…' : 'Reinstate'}
                        </Button>
                      </div>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {suspendMutation.isError ? (
        <p role="alert" className="text-sm text-destructive">
          The promoter could not be suspended. It is safe to retry — the request is
          idempotency-keyed.
        </p>
      ) : null}
      {reinstateMutation.isError ? (
        <p role="alert" className="text-sm text-destructive">
          The promoter could not be reinstated. It is safe to retry — the request is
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
