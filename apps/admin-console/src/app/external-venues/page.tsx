'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { Button, EmptyState, ErrorState, LoadingState } from '@c1rcle/ui';

import { LabeledId } from '@/components/admin/labeled-id';
import {
  ListPager,
  ListToolbar,
  labelOptions,
  useListControls,
} from '@/components/admin/list-controls';
import { PageHeader } from '@/components/admin/page-header';
import { decideExternalVenueRequest, listExternalVenueRequests } from '@/lib/admin/admin-api';
import { formatDateTime } from '@/lib/admin/format';

const REVIEW_STATUS_LABELS = {
  pending: 'Pending review',
  approved: 'Approved',
  rejected: 'Rejected',
  all: 'All',
} as const;

export default function ExternalVenuesDesk() {
  const queryClient = useQueryClient();
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const controls = useListControls({ status: 'pending' });
  const list = useQuery({
    queryKey: ['admin', 'external-venues', controls.params],
    queryFn: () => listExternalVenueRequests(controls.params),
    placeholderData: keepPreviousData,
  });
  const mutation = useMutation({
    mutationFn: ({ eventId, decision }: { eventId: string; decision: 'approve' | 'reject' }) =>
      decideExternalVenueRequest(eventId, decision, reasons[eventId]),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'external-venues'] });
    },
  });

  return (
    <main className="flex flex-col gap-6">
      <PageHeader
        title="External venues"
        description="Review event-scoped locations for physical venues that do not have a C1RCLE Venue account. Contact details below are private and visible only to authorized reviewers."
      />
      <ListToolbar
        controls={controls}
        pageInfo={list.data?.pageInfo}
        filters={[
          {
            key: 'status',
            label: 'Status',
            options: labelOptions(REVIEW_STATUS_LABELS),
            allowAny: false,
          },
        ]}
        placeholder="Event, venue, city, contact or ID"
      />
      {list.isPending ? <LoadingState label="Loading external venue requests…" /> : null}
      {list.isError ? (
        <ErrorState
          description="External venue requests could not be loaded."
          onRetry={() => void list.refetch()}
        />
      ) : null}
      {list.data?.items.length === 0 ? (
        <EmptyState
          title="No external venue requests"
          description="Nothing matches this search and status."
        />
      ) : null}
      <div className="grid gap-4">
        {list.data?.items.map((item) => (
          <section key={item.eventId} className="rounded-xl border border-border bg-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">{item.location.name}</h2>
                <p className="text-sm text-muted-foreground">Event: {item.title}</p>
                <p className="text-sm text-muted-foreground">
                  Submitted {formatDateTime(item.submittedAt)}
                </p>
              </div>
              <span className="rounded-full border border-border px-3 py-1 text-xs">
                {REVIEW_STATUS_LABELS[item.status]}
              </span>
            </div>
            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="font-medium">Public location</dt>
                <dd>
                  {item.location.address}
                  {item.location.city ? `, ${item.location.city}` : ''}
                  {item.location.region ? `, ${item.location.region}` : ''}
                  {item.location.postalCode ? ` ${item.location.postalCode}` : ''}
                  {item.location.country ? `, ${item.location.country}` : ''}
                </dd>
              </div>
              <div>
                <dt className="font-medium">Private venue contact</dt>
                <dd>
                  {item.location.contact.managerName} · {item.location.contact.phone}
                  {item.location.contact.email ? ` · ${item.location.contact.email}` : ''}
                </dd>
              </div>
              <div>
                <dt className="font-medium">Host organization</dt>
                <dd>
                  <LabeledId label="Host ID" value={item.organizationId} />
                  <LabeledId label="Event ID" value={item.eventId} />
                </dd>
              </div>
              {item.location.mapUrl ? (
                <div>
                  <dt className="font-medium">Map</dt>
                  <dd>
                    <a
                      className="underline"
                      href={item.location.mapUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open map
                    </a>
                  </dd>
                </div>
              ) : null}
            </dl>
            {item.status === 'pending' ? (
              <>
                <label
                  className="mt-4 block text-sm font-medium"
                  htmlFor={`reason-${item.eventId}`}
                >
                  Rejection reason
                </label>
                <textarea
                  id={`reason-${item.eventId}`}
                  className="mt-1 min-h-20 w-full rounded-md border border-border bg-background p-3"
                  value={reasons[item.eventId] ?? ''}
                  onChange={(event) => {
                    setReasons((current) => ({ ...current, [item.eventId]: event.target.value }));
                  }}
                />
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button
                    type="button"
                    disabled={mutation.isPending}
                    onClick={() => {
                      mutation.mutate({ eventId: item.eventId, decision: 'approve' });
                    }}
                  >
                    Approve venue
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={mutation.isPending || !reasons[item.eventId]?.trim()}
                    onClick={() => {
                      mutation.mutate({ eventId: item.eventId, decision: 'reject' });
                    }}
                  >
                    Reject request
                  </Button>
                </div>
                {mutation.isError ? (
                  <p className="mt-3 text-sm text-destructive" role="alert">
                    {mutation.error instanceof Error
                      ? mutation.error.message
                      : 'The review decision could not be saved.'}
                  </p>
                ) : null}
              </>
            ) : item.rejectionReason === null ? null : (
              <p className="mt-4 text-sm">Rejection reason: {item.rejectionReason}</p>
            )}
          </section>
        ))}
      </div>
      <ListPager
        controls={controls}
        pageInfo={list.data?.pageInfo}
        isUpdating={list.isPlaceholderData}
      />
    </main>
  );
}
