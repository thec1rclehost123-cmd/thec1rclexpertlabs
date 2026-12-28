'use client';

import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';

import { Button, EmptyState, ErrorState, LoadingState } from '@c1rcle/ui';

import { CopyableId } from '@/components/admin/labeled-id';
import {
  ListPager,
  ListToolbar,
  useListControls,
  YES_NO_OPTIONS,
} from '@/components/admin/list-controls';
import { PageHeader } from '@/components/admin/page-header';
import { useRecordDetails } from '@/components/admin/record-details';
import { exportPromotionsCsv, listPromotions } from '@/lib/admin/admin-api';
import { formatDateTime, formatPaise, StatusBadge } from '@/lib/admin/format';

export default function PromotionsDesk() {
  const controls = useListControls({ isActive: '' });
  const { rowProps, detailsDialog } = useRecordDetails();
  const list = useQuery({
    queryKey: ['admin', 'promotions', 'list', controls.params],
    queryFn: () => listPromotions(controls.params),
    // Keep the current rows on screen while the next page or search loads.
    placeholderData: keepPreviousData,
  });

  const exportMutation = useMutation({
    mutationFn: () => exportPromotionsCsv(),
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between gap-4">
        <PageHeader
          title="Promotions"
          description="Platform-wide promo codes, across every event. Read-only — codes are created by partners on their own event. Discount value is a percent when the type is percent, paise otherwise."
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
        filters={[{ key: 'isActive', label: 'Active', options: YES_NO_OPTIONS }]}
        placeholder="Code, name or promotion, event or host ID"
      />
      {list.isPending ? (
        <LoadingState label="Loading promotions…" />
      ) : list.isError ? (
        <ErrorState
          description="Promotions could not be loaded. Please retry."
          onRetry={() => void list.refetch()}
        />
      ) : list.data.items.length === 0 && controls.isNarrowed ? (
        <EmptyState title="No matches" description="Try another search or filter." />
      ) : list.data.items.length === 0 ? (
        <EmptyState title="No promo codes" description="No partner has created one yet." />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full divide-y divide-border text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3">
                  Code
                </th>
                <th scope="col" className="px-4 py-3">
                  Type
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Discount
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Redemptions
                </th>
                <th scope="col" className="px-4 py-3">
                  Status
                </th>
                <th scope="col" className="px-4 py-3">
                  Created
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {list.data.items.map((promo) => (
                <tr key={promo.id} {...rowProps('Promotion', promo)}>
                  <td className="px-4 py-3 font-mono text-xs">
                    {promo.code}
                    <p className="font-sans text-xs text-muted-foreground">
                      {promo.name} ·{' '}
                      {promo.eventId !== null ? (
                        <>
                          event <CopyableId value={promo.eventId} />
                        </>
                      ) : (
                        'all events'
                      )}
                    </p>
                  </td>
                  <td className="px-4 py-3 capitalize text-muted-foreground">
                    {promo.type.replace('_', ' ')}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {promo.discountType === 'percent'
                      ? `${promo.discountValue.toString()}%`
                      : formatPaise(promo.discountValue)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {promo.redemptionCount}
                    {promo.maxRedemptions !== null ? `/${promo.maxRedemptions.toString()}` : ''}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      label={promo.isActive ? 'Active' : 'Inactive'}
                      tone={promo.isActive ? 'success' : 'muted'}
                    />
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {formatDateTime(promo.createdAt)}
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

      {exportMutation.isError ? (
        <p role="alert" className="text-sm text-destructive">
          The CSV could not be generated. Please retry.
        </p>
      ) : null}
    </div>
  );
}
