'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { EmptyState, ErrorState, LoadingState } from '@c1rcle/ui';

import { LabeledId } from '@/components/admin/labeled-id';
import {
  ListPager,
  ListToolbar,
  useListControls,
  labelOptions,
} from '@/components/admin/list-controls';
import { PageHeader } from '@/components/admin/page-header';
import { useRecordDetails } from '@/components/admin/record-details';
import { listProviderChargebacks } from '@/lib/admin/admin-api';
import {
  CHARGEBACK_STATUS_LABELS,
  formatDateTime,
  formatPaise,
  StatusBadge,
} from '@/lib/admin/format';

export default function ChargebacksDesk() {
  const controls = useListControls({ status: '' });
  const { rowProps, detailsDialog } = useRecordDetails();
  const list = useQuery({
    queryKey: ['admin', 'chargebacks', 'list', controls.params],
    queryFn: () => listProviderChargebacks(controls.params),
    // Keep the current rows on screen while the next page or search loads.
    placeholderData: keepPreviousData,
  });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Provider chargebacks"
        description="Razorpay dispute cases and deadlines. Open cases hold related partner payable until provider resolution or reconciliation."
      />
      {detailsDialog}
      <ListToolbar
        controls={controls}
        pageInfo={list.data?.pageInfo}
        filters={[
          { key: 'status', label: 'Status', options: labelOptions(CHARGEBACK_STATUS_LABELS) },
        ]}
        placeholder="Case, payment or order ID, or reason"
      />
      {list.isPending ? (
        <LoadingState label="Loading chargeback cases…" />
      ) : list.isError ? (
        <ErrorState
          description="Chargeback cases could not be loaded."
          onRetry={() => {
            void list.refetch();
          }}
        />
      ) : list.data.items.length === 0 && controls.isNarrowed ? (
        <EmptyState title="No matches" description="Try another search or filter." />
      ) : list.data.items.length === 0 ? (
        <EmptyState title="No chargeback cases" description="No provider disputes are recorded." />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full divide-y divide-border text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Case</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Provider state</th>
                <th className="px-4 py-3">Reason</th>
                <th className="px-4 py-3">Respond by</th>
                <th className="px-4 py-3">Evidence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {list.data.items.map((item) => (
                <tr key={`${item.paymentId}:${item.disputeId}`} {...rowProps('Chargeback', item)}>
                  <td className="px-4 py-3 font-mono text-xs">
                    <LabeledId label="Case ID" value={item.disputeId} />
                    <LabeledId label="Payment ID" value={item.paymentId} />
                  </td>
                  <td className="px-4 py-3 font-medium">{formatPaise(item.amountPaise)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      label={item.status.replaceAll('_', ' ')}
                      tone={
                        item.status === 'won'
                          ? 'success'
                          : item.status === 'lost'
                            ? 'destructive'
                            : 'warning'
                      }
                    />
                  </td>
                  <td className="max-w-sm px-4 py-3 text-muted-foreground">
                    {item.reasonCode ?? 'Not supplied'}
                    {item.reasonDescription ? <p>{item.reasonDescription}</p> : null}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {item.respondBy ? formatDateTime(item.respondBy) : 'Not supplied'}
                  </td>
                  <td className="px-4 py-3 capitalize">{item.evidenceState}</td>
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
    </div>
  );
}
