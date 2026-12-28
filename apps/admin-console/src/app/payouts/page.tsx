'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';

import { Button, EmptyState, ErrorState, LoadingState, TextField } from '@c1rcle/ui';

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
  completeManualPayout,
  listPayouts,
  raiseProposal,
  runPayoutBatch,
} from '@/lib/admin/admin-api';
import {
  formatDateTime,
  formatPaise,
  payoutStatusTone,
  PAYOUT_STATUS_LABELS,
  StatusBadge,
} from '@/lib/admin/format';

import type { AdminAction, AdminPayoutStatus } from '@/lib/admin/contract-types';

interface Raising {
  readonly payoutId: string;
  readonly mode: 'freeze' | 'release';
}

interface Completing {
  readonly payoutId: string;
  readonly transferReference: string;
  readonly transferredAt: string;
  readonly transferMethod: 'bank_transfer' | 'neft' | 'rtgs' | 'imps' | 'upi';
  readonly proofSha256: string;
  readonly proofContentType: string;
  readonly proofSizeBytes: string;
}

/** Payouts that can still be pushed through the payment provider. */
const RUNNABLE = new Set<AdminPayoutStatus>(['requested', 'processing', 'failed']);

export default function PayoutsDesk() {
  const queryClient = useQueryClient();
  const { confirm, dialog } = useConfirm();
  const [raising, setRaising] = useState<Raising | null>(null);
  const [reason, setReason] = useState('');
  const [raisedFor, setRaisedFor] = useState<string | null>(null);
  const [running, setRunning] = useState<string | null>(null);
  const [completing, setCompleting] = useState<Completing | null>(null);

  const controls = useListControls({ status: '' });
  const { rowProps, detailsDialog } = useRecordDetails();
  const list = useQuery({
    queryKey: ['admin', 'payouts', 'list', controls.params],
    queryFn: () => listPayouts(controls.params),
    // Keep the current rows on screen while the next page or search loads.
    placeholderData: keepPreviousData,
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'payouts'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'proposals'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'overview'] });
  };

  const runMutation = useMutation({
    mutationFn: (payoutId: string) => runPayoutBatch([payoutId]),
    onSuccess: () => {
      setRunning(null);
      invalidate();
    },
  });

  const raiseMutation = useMutation({
    mutationFn: () => {
      if (raising === null) {
        throw new Error('No payout selected');
      }
      const action: AdminAction = raising.mode === 'freeze' ? 'PAYOUT_FREEZE' : 'PAYOUT_RELEASE';
      return raiseProposal({
        action,
        reason: reason.trim(),
        payload: { payoutId: raising.payoutId },
      });
    },
    onSuccess: () => {
      setRaisedFor(raising?.payoutId ?? null);
      setRaising(null);
      setReason('');
      invalidate();
    },
  });

  const completeMutation = useMutation({
    mutationFn: () => {
      if (!completing) throw new Error('No payout selected');
      return completeManualPayout(completing.payoutId, {
        transferReference: completing.transferReference.trim(),
        transferredAt: new Date(completing.transferredAt).toISOString(),
        transferMethod: completing.transferMethod,
        proof: {
          sha256: completing.proofSha256.trim().toLowerCase(),
          contentType: completing.proofContentType.trim(),
          sizeBytes: Number(completing.proofSizeBytes),
        },
      });
    },
    onSuccess: () => {
      setCompleting(null);
      invalidate();
    },
  });

  return (
    <div className="flex flex-col gap-6">
      {dialog}
      <div className="flex items-start justify-between gap-4">
        <PageHeader
          title="Payouts"
          description="Money owed to hosts. Running a payout is a Tier-2 single-admin command; freezing or releasing one is Tier-3 dual control and goes through a proposal."
        />
      </div>

      {detailsDialog}
      <ListToolbar
        controls={controls}
        pageInfo={list.data?.pageInfo}
        filters={[{ key: 'status', label: 'Status', options: labelOptions(PAYOUT_STATUS_LABELS) }]}
        placeholder="Payout or host ID, transfer reference"
      />
      {list.isPending ? (
        <LoadingState label="Loading payouts…" />
      ) : list.isError ? (
        <ErrorState
          description="Payouts could not be loaded. Please retry."
          onRetry={() => void list.refetch()}
        />
      ) : list.data.items.length === 0 && controls.isNarrowed ? (
        <EmptyState title="No matches" description="Try another search or filter." />
      ) : list.data.items.length === 0 ? (
        <EmptyState title="No payouts" description="Nothing matches this filter." />
      ) : (
        <div className="table-sticky-actions overflow-x-auto rounded-lg border border-border">
          <table className="w-full divide-y divide-border text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3">
                  Payout
                </th>
                <th scope="col" className="px-4 py-3">
                  Amount
                </th>
                <th scope="col" className="px-4 py-3">
                  Status
                </th>
                <th scope="col" className="px-4 py-3">
                  Requested
                </th>
                <th scope="col" className="px-4 py-3">
                  Processed
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {list.data.items.map((payout) => {
                const isRaising = raising?.payoutId === payout.id;
                const isRunning = running === payout.id;
                return (
                  <tr key={payout.id} {...rowProps('Payout', payout)}>
                    <td className="px-4 py-3">
                      <LabeledId label="Payout ID" value={payout.id} />
                      <LabeledId label="Host ID" value={payout.organizationId} />
                      {raisedFor === payout.id ? (
                        <p className="mt-1 text-xs text-primary">
                          Proposal raised —{' '}
                          <Link href="/proposals" className="underline">
                            confirm on Proposals
                          </Link>
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 font-medium">{formatPaise(payout.amountPaise)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        label={PAYOUT_STATUS_LABELS[payout.status]}
                        tone={payoutStatusTone(payout.status)}
                      />
                      {payout.status === 'failed' && payout.failureReason !== null ? (
                        <p className="mt-1 text-xs text-destructive">{payout.failureReason}</p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {formatDateTime(payout.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {payout.processedAt === null ? '—' : formatDateTime(payout.processedAt)}
                    </td>
                    <td className="px-4 py-3">
                      {completing?.payoutId === payout.id ? (
                        <div className="flex flex-col items-end gap-2">
                          <TextField
                            label="Transfer reference"
                            value={completing.transferReference}
                            onChange={(event) => {
                              setCompleting({
                                ...completing,
                                transferReference: event.target.value,
                              });
                            }}
                            className="w-72"
                          />
                          <TextField
                            label="Transferred at"
                            type="datetime-local"
                            value={completing.transferredAt}
                            onChange={(event) => {
                              setCompleting({ ...completing, transferredAt: event.target.value });
                            }}
                            className="w-72"
                          />
                          <label className="flex w-72 flex-col gap-1 text-left text-xs">
                            Transfer method
                            <select
                              className="rounded-md border border-border bg-background px-3 py-2 text-sm"
                              value={completing.transferMethod}
                              onChange={(event) => {
                                setCompleting({
                                  ...completing,
                                  transferMethod: event.target
                                    .value as Completing['transferMethod'],
                                });
                              }}
                            >
                              <option value="bank_transfer">Bank transfer</option>
                              <option value="neft">NEFT</option>
                              <option value="rtgs">RTGS</option>
                              <option value="imps">IMPS</option>
                              <option value="upi">UPI</option>
                            </select>
                          </label>
                          <TextField
                            label="Proof SHA-256"
                            value={completing.proofSha256}
                            onChange={(event) => {
                              setCompleting({ ...completing, proofSha256: event.target.value });
                            }}
                            className="w-72"
                          />
                          <div className="flex w-72 gap-2">
                            <TextField
                              label="Proof type"
                              value={completing.proofContentType}
                              onChange={(event) => {
                                setCompleting({
                                  ...completing,
                                  proofContentType: event.target.value,
                                });
                              }}
                            />
                            <TextField
                              label="Bytes"
                              type="number"
                              value={completing.proofSizeBytes}
                              onChange={(event) => {
                                setCompleting({
                                  ...completing,
                                  proofSizeBytes: event.target.value,
                                });
                              }}
                            />
                          </div>
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setCompleting(null);
                              }}
                            >
                              Cancel
                            </Button>
                            <Button
                              size="sm"
                              disabled={
                                completeMutation.isPending ||
                                !completing.transferReference.trim() ||
                                !completing.transferredAt ||
                                !/^[a-f0-9]{64}$/i.test(completing.proofSha256.trim()) ||
                                !completing.proofContentType.trim() ||
                                Number(completing.proofSizeBytes) <= 0
                              }
                              onClick={() => {
                                completeMutation.mutate();
                              }}
                            >
                              Record transfer
                            </Button>
                          </div>
                        </div>
                      ) : isRaising ? (
                        <div className="flex flex-col items-end gap-2">
                          <TextField
                            label="Reason (required)"
                            value={reason}
                            onChange={(event) => {
                              setReason(event.target.value);
                            }}
                            placeholder={`Why is this ${raising.mode}?`}
                            className="w-72"
                          />
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={raiseMutation.isPending}
                              onClick={() => {
                                setRaising(null);
                                setReason('');
                              }}
                            >
                              Cancel
                            </Button>
                            <Button
                              size="sm"
                              variant={raising.mode === 'freeze' ? 'destructive' : 'primary'}
                              disabled={raiseMutation.isPending || reason.trim() === ''}
                              onClick={() => {
                                raiseMutation.mutate();
                              }}
                              aria-busy={raiseMutation.isPending}
                            >
                              {raiseMutation.isPending
                                ? 'Raising…'
                                : raising.mode === 'freeze'
                                  ? 'Raise freeze proposal'
                                  : 'Raise release proposal'}
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex justify-end gap-2">
                          {RUNNABLE.has(payout.status) && !isRunning ? (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={runMutation.isPending}
                              onClick={() => {
                                void confirm({
                                  title: 'Run this payout now?',
                                  consequence:
                                    'The money will be sent to the host straight away. This cannot be undone.',
                                  confirmLabel: `Yes, send ${formatPaise(payout.amountPaise)}`,
                                  tone: 'destructive',
                                  details: (
                                    <>
                                      <p>
                                        <span className="text-muted-foreground">Amount:</span>{' '}
                                        {formatPaise(payout.amountPaise)}
                                      </p>
                                      <p>
                                        <span className="text-muted-foreground">Payout ID:</span>{' '}
                                        <span className="break-all font-mono text-xs">
                                          {payout.id}
                                        </span>
                                      </p>
                                      <p>
                                        <span className="text-muted-foreground">Host ID:</span>{' '}
                                        <span className="break-all font-mono text-xs">
                                          {payout.organizationId}
                                        </span>
                                      </p>
                                    </>
                                  ),
                                }).then((result) => {
                                  if (result !== null) {
                                    setRunning(payout.id);
                                    runMutation.mutate(payout.id);
                                  }
                                });
                              }}
                            >
                              Run
                            </Button>
                          ) : null}
                          {isRunning ? (
                            <Button size="sm" variant="outline" disabled aria-busy>
                              Running…
                            </Button>
                          ) : null}
                          {payout.status === 'processing' ? (
                            <Button
                              size="sm"
                              variant="primary"
                              onClick={() => {
                                setCompleting({
                                  payoutId: payout.id,
                                  transferReference: '',
                                  transferredAt: '',
                                  transferMethod: 'bank_transfer',
                                  proofSha256: '',
                                  proofContentType: 'application/pdf',
                                  proofSizeBytes: '',
                                });
                              }}
                            >
                              Record transfer
                            </Button>
                          ) : null}
                          {payout.status === 'frozen' ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setRaising({ payoutId: payout.id, mode: 'release' });
                                setReason('');
                              }}
                            >
                              Release
                            </Button>
                          ) : RUNNABLE.has(payout.status) ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setRaising({ payoutId: payout.id, mode: 'freeze' });
                                setReason('');
                              }}
                            >
                              Freeze
                            </Button>
                          ) : null}
                        </div>
                      )}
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

      {runMutation.isError || raiseMutation.isError || completeMutation.isError ? (
        <p role="alert" className="text-sm text-destructive">
          The action could not be completed. It is safe to retry — the request is idempotency-keyed.
        </p>
      ) : null}

      <p className="text-xs text-muted-foreground">
        {list.data?.items.length ?? 0} payout(s) shown. Freeze/release proposals need a second admin
        — approve them on the Proposals desk to execute.
      </p>
    </div>
  );
}
