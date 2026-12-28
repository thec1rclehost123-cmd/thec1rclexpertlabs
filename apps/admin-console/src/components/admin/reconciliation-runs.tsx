'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { Button, EmptyState, ErrorState, LoadingState } from '@c1rcle/ui';

import { LabeledId } from '@/components/admin/labeled-id';
import { ListPager, ListToolbar, useListControls } from '@/components/admin/list-controls';
import { useRecordDetails } from '@/components/admin/record-details';
import { listReconciliationRuns } from '@/lib/admin/admin-api';
import { formatDateTime, StatusBadge } from '@/lib/admin/format';

const RUN_STATUS = {
  running: { label: 'Running', tone: 'warning' },
  completed: { label: 'Completed', tone: 'success' },
  failed: { label: 'Failed', tone: 'destructive' },
} as const;

/** Past reconciliation runs; choosing one filters the discrepancies above. */
export function ReconciliationRuns({
  onShowDiscrepancies,
}: {
  readonly onShowDiscrepancies: (runId: string) => void;
}) {
  // `?q=` on this page belongs to the discrepancy list.
  const controls = useListControls({}, { fromUrl: false });
  const { rowProps, detailsDialog } = useRecordDetails();
  const runs = useQuery({
    queryKey: ['admin', 'reconciliation', 'runs', controls.params],
    queryFn: () => listReconciliationRuns(controls.params),
    placeholderData: keepPreviousData,
  });

  return (
    <section aria-labelledby="reconciliation-runs-title" className="flex flex-col gap-4">
      <h2 id="reconciliation-runs-title" className="text-lg font-semibold">
        Past runs
      </h2>
      {detailsDialog}
      <ListToolbar
        controls={controls}
        pageInfo={runs.data?.pageInfo}
        searchLabel="Search runs"
        placeholder="Run ID, status or requester ID"
      />
      {runs.isPending ? (
        <LoadingState label="Loading runs…" />
      ) : runs.isError ? (
        <ErrorState
          description="Past runs could not be loaded. Please retry."
          onRetry={() => void runs.refetch()}
        />
      ) : runs.data.items.length === 0 ? (
        <EmptyState
          title={controls.isNarrowed ? 'No matches' : 'No runs yet'}
          description={
            controls.isNarrowed ? 'Try another search.' : 'Runs appear here once started.'
          }
        />
      ) : (
        <div className="table-sticky-actions overflow-x-auto rounded-lg border border-border">
          <table className="w-full divide-y divide-border text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Run</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Completed</th>
                <th className="px-4 py-3">Discrepancies</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {runs.data.items.map((run) => (
                <tr key={run.id} {...rowProps('Reconciliation run', run)}>
                  <td className="px-4 py-3">
                    <p className="font-medium">Started {formatDateTime(run.startedAt)}</p>
                    <LabeledId label="Run ID" value={run.id} />
                    <LabeledId label="Requested by" value={run.requestedBy} />
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge {...RUN_STATUS[run.status]} />
                    {run.failureReason === null ? null : (
                      <p className="mt-1 text-xs text-destructive">{run.failureReason}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {run.completedAt === null ? '—' : formatDateTime(run.completedAt)}
                  </td>
                  <td className="px-4 py-3">{run.discrepancyCount}</td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        onShowDiscrepancies(run.id);
                      }}
                    >
                      Show discrepancies
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <ListPager
        controls={controls}
        pageInfo={runs.data?.pageInfo}
        isUpdating={runs.isPlaceholderData}
      />
    </section>
  );
}
