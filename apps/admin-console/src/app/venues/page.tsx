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
import { exportVenuesCsv, listVenues, reinstateVenue, suspendVenue } from '@/lib/admin/admin-api';
import {
  formatDateTime,
  StatusBadge,
  venueStatusTone,
  VENUE_STATUS_LABELS,
} from '@/lib/admin/format';

interface Suspending {
  readonly venueId: string;
}

export default function VenuesDesk() {
  const queryClient = useQueryClient();
  const { confirm, dialog } = useConfirm();
  const [suspending, setSuspending] = useState<Suspending | null>(null);

  const controls = useListControls({ status: '' });
  const { rowProps, detailsDialog } = useRecordDetails();
  const list = useQuery({
    queryKey: ['admin', 'venues', 'list', controls.params],
    queryFn: () => listVenues(controls.params),
    // Keep the current rows on screen while the next page or search loads.
    placeholderData: keepPreviousData,
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'venues'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'overview'] });
  };

  const suspendMutation = useMutation({
    mutationFn: () => {
      if (suspending === null) {
        throw new Error('No venue selected');
      }
      return suspendVenue(suspending.venueId);
    },
    onSuccess: () => {
      setSuspending(null);
      invalidate();
    },
  });

  const reinstateMutation = useMutation({
    mutationFn: (venueId: string) => reinstateVenue(venueId),
    onSuccess: invalidate,
  });

  const exportMutation = useMutation({
    mutationFn: () => exportVenuesCsv(),
  });

  return (
    <div className="flex flex-col gap-6">
      {dialog}
      <div className="flex items-start justify-between gap-4">
        <PageHeader
          title="Venues"
          description="All registered venues. Suspending is a Tier-2 command — a single ops/admin decision, recorded to the audit trail, and idempotent (a repeat suspend is a no-op)."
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
        filters={[{ key: 'status', label: 'Status', options: labelOptions(VENUE_STATUS_LABELS) }]}
        placeholder="Name, handle, city or ID"
      />
      {list.isPending ? (
        <LoadingState label="Loading venues…" />
      ) : list.isError ? (
        <ErrorState
          description="Venues could not be loaded. Please retry."
          onRetry={() => void list.refetch()}
        />
      ) : list.data.items.length === 0 && controls.isNarrowed ? (
        <EmptyState title="No matches" description="Try another search or filter." />
      ) : list.data.items.length === 0 ? (
        <EmptyState title="No venues" description="Nothing is registered yet." />
      ) : (
        <div className="table-sticky-actions overflow-x-auto rounded-lg border border-border">
          <table className="w-full divide-y divide-border text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3">
                  Venue
                </th>
                <th scope="col" className="px-4 py-3">
                  City
                </th>
                <th scope="col" className="px-4 py-3">
                  Capacity
                </th>
                <th scope="col" className="px-4 py-3">
                  Status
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
              {list.data.items.map((venue) => (
                <tr key={venue.id} {...rowProps(venue.name, venue)}>
                  <td className="px-4 py-3">
                    <p className="font-medium">{venue.name}</p>
                    <div className="mt-0.5 flex flex-col gap-0.5">
                      <LabeledId label="Handle" value={venue.slug} copyable={false} />
                      <LabeledId label="Host ID" value={venue.organizationId} />
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{venue.city ?? '—'}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {venue.capacity === null ? '—' : venue.capacity.toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      label={VENUE_STATUS_LABELS[venue.status]}
                      tone={venueStatusTone(venue.status)}
                    />
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {formatDateTime(venue.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    {venue.status === 'active' ? (
                      <div className="flex justify-end gap-2">
                        {suspending?.venueId === venue.id ? (
                          <div className="flex items-center gap-2">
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
                                setSuspending({ venueId: venue.id });
                              }}
                            >
                              Suspend
                            </Button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="flex justify-end">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={reinstateMutation.isPending}
                          onClick={() => {
                            void confirm({
                              title: 'Reinstate this venue?',
                              consequence:
                                'The venue becomes active again and can be used for events straight away.',
                              confirmLabel: 'Yes, reinstate',
                              details: (
                                <>
                                  <p>
                                    <span className="text-muted-foreground">Venue:</span>{' '}
                                    {venue.name}
                                  </p>
                                </>
                              ),
                            }).then((result) => {
                              if (result !== null) {
                                reinstateMutation.mutate(venue.id);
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
          The venue could not be suspended. It is safe to retry — the request is idempotency-keyed.
        </p>
      ) : null}
      {reinstateMutation.isError ? (
        <p role="alert" className="text-sm text-destructive">
          The venue could not be reinstated. It is safe to retry — the request is idempotency-keyed.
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
