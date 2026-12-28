'use client';

import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';

import { Button, EmptyState, TextField } from '@c1rcle/ui';

import { LabeledId } from '@/components/admin/labeled-id';
import { PageHeader } from '@/components/admin/page-header';
import { globalLookup } from '@/lib/admin/admin-api';
import { StatusBadge } from '@/lib/admin/format';
import { fieldLabel } from '@/lib/admin/record-fields';

/** Every record type Lookup can return, and the page that shows it. */
const RECORD_TYPES = new Map<string, { readonly label: string; readonly path: string }>([
  ['venue', { label: 'Venue', path: '/venues?q=' }],
  ['event', { label: 'Event', path: '/events?q=' }],
  ['organization', { label: 'Host', path: '/hosts?q=' }],
  ['user', { label: 'User', path: '/users?q=' }],
  ['order', { label: 'Order', path: '/orders?q=' }],
  ['ticket', { label: 'Ticket', path: '/tickets?q=' }],
  ['refund', { label: 'Refund', path: '/refunds?q=' }],
  ['payout', { label: 'Payout', path: '/payouts?q=' }],
  ['proposal', { label: 'Proposal', path: '/proposals?q=' }],
  ['onboarding_application', { label: 'Onboarding application', path: '/onboarding?q=' }],
  ['support_ticket', { label: 'Support ticket', path: '/support?ticket=' }],
  ['dispute', { label: 'Dispute', path: '/disputes?q=' }],
  ['promotion', { label: 'Promotion', path: '/promotions?q=' }],
  ['discrepancy', { label: 'Discrepancy', path: '/reconciliation?q=' }],
]);

export default function LookupDesk() {
  const [query, setQuery] = useState('');

  const search = useMutation({
    mutationFn: (q: string) => globalLookup(q),
  });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Lookup"
        description="Find any record by its exact ID. Venues, events, hosts and users can also be found by part of the name, users by email, and orders by full booking reference or payment ID."
      />

      <form
        className="flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          const trimmed = query.trim();
          if (trimmed !== '') {
            search.mutate(trimmed);
          }
        }}
      >
        <TextField
          label="Name, email, booking reference or ID"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
          }}
          placeholder="For example: sky bar"
          maxLength={200}
          autoComplete="off"
          className="w-96"
        />
        <Button type="submit" disabled={search.isPending || query.trim().length === 0}>
          {search.isPending ? 'Searching…' : 'Search'}
        </Button>
      </form>

      {search.isError ? (
        <p role="alert" className="text-sm text-destructive">
          The lookup failed. Please retry.
        </p>
      ) : null}

      {search.isSuccess ? (
        <>
          {search.data.hint === undefined || search.data.items.length === 0 ? null : (
            <p role="status" className="text-sm text-muted-foreground">
              {search.data.hint}
            </p>
          )}
          {search.data.items.length === 0 ? (
            <EmptyState
              title="No matches"
              description={search.data.hint ?? 'Check the spelling, or paste the full ID.'}
            />
          ) : (
            <div className="table-sticky-actions overflow-x-auto rounded-lg border border-border">
              <table className="w-full divide-y divide-border text-sm">
                <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-3">
                      Type
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Record
                    </th>
                    <th scope="col" className="px-4 py-3 text-right">
                      Page
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {search.data.items.map((item) => {
                    const type = RECORD_TYPES.get(item.type);
                    const label = type?.label ?? fieldLabel(item.type);
                    return (
                      <tr key={`${item.type}-${item.id}`}>
                        <td className="px-4 py-3">
                          <StatusBadge label={label} />
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium">{item.label}</p>
                          <LabeledId label={`${label} ID`} value={item.id} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          {type === undefined ? (
                            '—'
                          ) : (
                            <Link
                              className="underline"
                              href={`${type.path}${encodeURIComponent(item.id)}`}
                              aria-label={`Open ${label} ${item.label}`}
                            >
                              Open
                            </Link>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}
