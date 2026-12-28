'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';

import { CheckIcon, CloseIcon, WarningIcon } from '@c1rcle/icons';
import { Button, EmptyState, ErrorState, LoadingState, TextField } from '@c1rcle/ui';

import { CopyableId, LabeledId } from '@/components/admin/labeled-id';
import {
  ListPager,
  ListToolbar,
  useListControls,
  labelOptions,
} from '@/components/admin/list-controls';
import { Modal } from '@/components/admin/modal';
import { PageHeader } from '@/components/admin/page-header';
import { useRecordDetails } from '@/components/admin/record-details';
import { RefundPolicyAction } from '@/components/admin/refund-policy-action';
import { RefundRecovery } from '@/components/admin/refund-recovery';
import { approveRefund, exportRefundsCsv, listRefunds, rejectRefund } from '@/lib/admin/admin-api';
import {
  formatDateTime,
  formatPaise,
  refundStatusTone,
  REFUND_STATUS_LABELS,
  StatusBadge,
} from '@/lib/admin/format';

import type { AdminRefundRequestPage } from '@/lib/admin/admin-api';

type RefundRequest = AdminRefundRequestPage['items'][number];

interface Rejecting {
  readonly refundId: string;
}

interface Notice {
  readonly tone: 'success' | 'warning';
  readonly title: string;
  readonly detail: string;
}

/** How long a success message stays before fading out on its own. */
const SUCCESS_NOTICE_MS = 8000;

/** True when this admin's approval is the last one the refund needs. */
function isFinalApproval(request: RefundRequest): boolean {
  return request.approvals.length + 1 >= request.approversRequired;
}

/** Turns the gateway's post-approval state into a plain-language message. */
function approvalNotice(request: RefundRequest): Notice {
  const amount = formatPaise(request.amountPaise);
  switch (request.status) {
    case 'pending': {
      const remaining = Math.max(request.approversRequired - request.approvals.length, 0);
      return {
        tone: 'success',
        title: 'Your approval was recorded',
        detail: `${amount} refund has ${String(request.approvals.length)} of ${String(request.approversRequired)} approvals. ${remaining === 1 ? '1 more finance admin needs' : `${String(remaining)} more finance admins need`} to approve before the refund can be executed.`,
      };
    }
    case 'settled':
      return {
        tone: 'success',
        title: 'Refund approved',
        detail: `${amount} has been returned to the customer.`,
      };
    case 'failed':
      return {
        tone: 'warning',
        title: 'Approved, but the payment provider could not process the refund',
        detail:
          request.failureReason === null
            ? `${amount} was not returned yet. Check the request and retry, or contact support.`
            : `${amount} was not returned yet: ${request.failureReason}`,
      };
    case 'executing':
      return {
        tone: 'success',
        title: 'Refund approved',
        detail: `${amount} is being processed. It settles once the payment provider confirms it.`,
      };
    case 'approved':
    case 'rejected':
    default:
      return {
        tone: 'success',
        title: 'Refund approved',
        detail: `${amount} has not been sent yet. Show approved requests and choose Execute refund to send it.`,
      };
  }
}

function NoticeBanner({
  notice,
  onDismiss,
}: {
  readonly notice: Notice;
  readonly onDismiss: () => void;
}) {
  const isSuccess = notice.tone === 'success';
  const Icon = isSuccess ? CheckIcon : WarningIcon;
  return (
    <div
      role={isSuccess ? 'status' : 'alert'}
      className={
        isSuccess
          ? 'flex items-start gap-3 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm'
          : 'flex items-start gap-3 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm'
      }
    >
      <Icon
        className={
          isSuccess
            ? 'mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400'
            : 'mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400'
        }
        aria-hidden="true"
      />
      <div className="flex flex-1 flex-col gap-0.5">
        <p className="font-medium text-foreground">{notice.title}</p>
        <p className="text-muted-foreground">{notice.detail}</p>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss message"
        className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <CloseIcon className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}

export default function RefundsDesk() {
  const queryClient = useQueryClient();
  const [rejecting, setRejecting] = useState<Rejecting | null>(null);
  const [reason, setReason] = useState('');
  const [confirming, setConfirming] = useState<RefundRequest | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const cancelApproveRef = useRef<HTMLButtonElement>(null);

  // Safe default: focus Cancel when the box opens, so an accidental Enter
  // closes it instead of approving the refund.
  useEffect(() => {
    if (confirming !== null) {
      cancelApproveRef.current?.focus();
    }
  }, [confirming]);

  // Success messages fade on their own; warnings stay until dismissed so a
  // failed money movement is never missed.
  useEffect(() => {
    if (notice?.tone !== 'success') {
      return;
    }
    const timer = setTimeout(() => {
      setNotice(null);
    }, SUCCESS_NOTICE_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [notice]);

  const controls = useListControls({ status: 'pending' });
  const { rowProps, detailsDialog } = useRecordDetails();
  const list = useQuery({
    queryKey: ['admin', 'refunds', 'list', controls.params],
    queryFn: () => listRefunds(controls.params),
    // Keep the current rows on screen while the next page or search loads.
    placeholderData: keepPreviousData,
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'refunds'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'overview'] });
  };

  const approveMutation = useMutation({
    mutationFn: (refundId: string) => approveRefund(refundId),
    onSuccess: (outcome) => {
      setConfirming(null);
      setNotice(approvalNotice(outcome.request));
      invalidate();
    },
  });

  const rejectMutation = useMutation({
    mutationFn: () => {
      if (rejecting === null) {
        throw new Error('No refund selected');
      }
      return rejectRefund(rejecting.refundId, reason.trim());
    },
    onSuccess: (outcome) => {
      setRejecting(null);
      setReason('');
      setNotice({
        tone: 'success',
        title: 'Refund rejected',
        detail: `${formatPaise(outcome.request.amountPaise)} will not be returned. The reason was saved to the audit trail.`,
      });
      invalidate();
    },
  });

  const openApproveConfirm = (request: RefundRequest) => {
    approveMutation.reset();
    setRejecting(null);
    setReason('');
    setConfirming(request);
  };

  const closeApproveConfirm = () => {
    // Don't let a stray Escape / backdrop click hide an in-flight approval.
    if (approveMutation.isPending) {
      return;
    }
    setConfirming(null);
    approveMutation.reset();
  };

  const stagedAmount = (total: number) => formatPaise(total);

  const exportMutation = useMutation({
    mutationFn: () => exportRefundsCsv(),
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between gap-4">
        <PageHeader
          title="Refunds"
          description="Approve the request first, then execute the provider refund. Settlement requires authoritative provider confirmation. Uncertain executions require provider reconciliation before processing can resume."
        />
        <div className="flex items-center gap-2">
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

      {notice === null ? null : (
        <NoticeBanner
          notice={notice}
          onDismiss={() => {
            setNotice(null);
          }}
        />
      )}

      {detailsDialog}
      <ListToolbar
        controls={controls}
        pageInfo={list.data?.pageInfo}
        filters={[{ key: 'status', label: 'Status', options: labelOptions(REFUND_STATUS_LABELS) }]}
        placeholder="Reason or refund, order or host ID"
      />
      {list.isPending ? (
        <LoadingState label="Loading refund requests…" />
      ) : list.isError ? (
        <ErrorState
          description="Refund requests could not be loaded. Please retry."
          onRetry={() => void list.refetch()}
        />
      ) : list.data.items.length === 0 && controls.isNarrowed ? (
        <EmptyState title="No matches" description="Try another search or filter." />
      ) : list.data.items.length === 0 ? (
        <EmptyState title="No refund requests" description="Nothing matches this filter." />
      ) : (
        <div className="table-sticky-actions overflow-x-auto rounded-lg border border-border">
          <table className="w-full divide-y divide-border text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3">
                  Order
                </th>
                <th scope="col" className="px-4 py-3">
                  Amount
                </th>
                <th scope="col" className="px-4 py-3">
                  Reason
                </th>
                <th scope="col" className="px-4 py-3">
                  Approvals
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
              {list.data.items.map((request) => (
                <tr key={request.id} {...rowProps('Refund request', request)}>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                    <LabeledId label="Refund ID" value={request.id} />
                    <LabeledId label="Order ID" value={request.orderId} />
                    <LabeledId label="Host ID" value={request.organizationId} />
                  </td>
                  <td className="px-4 py-3 font-medium">{stagedAmount(request.amountPaise)}</td>
                  <td className="max-w-md px-4 py-3 text-muted-foreground">
                    {request.reason}
                    {request.remedyForRefundRequestId ? (
                      <p className="mt-1 text-xs">
                        Original-fee supplement for refund{' '}
                        <CopyableId value={request.remedyForRefundRequestId} />; approval is
                        required.
                      </p>
                    ) : null}
                    <p className="mt-1 text-xs text-muted-foreground/70">
                      {request.status === 'rejected' && request.rejectionReason !== null
                        ? `Rejected: ${request.rejectionReason}`
                        : request.status === 'failed' && request.failureReason !== null
                          ? `Failed: ${request.failureReason}`
                          : ''}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    {request.approvals.length}/{request.approversRequired}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge label={request.status} tone={refundStatusTone(request.status)} />
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {formatDateTime(request.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    {request.status === 'pending' ? (
                      <div className="flex justify-end gap-2">
                        <Button
                          size="sm"
                          variant="primary"
                          disabled={approveMutation.isPending}
                          aria-haspopup="dialog"
                          onClick={() => {
                            openApproveConfirm(request);
                          }}
                        >
                          Approve
                        </Button>
                        {rejecting?.refundId === request.id ? (
                          <div className="flex flex-col items-end gap-2">
                            <TextField
                              label="Reason (required)"
                              value={reason}
                              onChange={(event) => {
                                setReason(event.target.value);
                              }}
                              placeholder="Why is this rejected?"
                              className="w-64"
                            />
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setRejecting(null);
                                  setReason('');
                                }}
                              >
                                Cancel
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                disabled={rejectMutation.isPending || reason.trim() === ''}
                                onClick={() => {
                                  rejectMutation.mutate();
                                }}
                              >
                                Confirm rejection
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setRejecting({ refundId: request.id });
                              setReason('');
                            }}
                          >
                            Reject
                          </Button>
                        )}
                      </div>
                    ) : request.status === 'approved' ||
                      request.status === 'failed' ||
                      (request.status === 'settled' &&
                        request.refundCause === 'guest_request' &&
                        !request.remedyForRefundRequestId) ? (
                      <RefundPolicyAction
                        key={request.id}
                        request={request}
                        onUpdated={invalidate}
                      />
                    ) : request.status === 'executing' ? (
                      <RefundRecovery request={request} onUpdated={invalidate} />
                    ) : (
                      <p className="text-right text-xs text-muted-foreground">
                        {request.providerRefundId === null ? (
                          '—'
                        ) : (
                          <>
                            Provider <CopyableId value={request.providerRefundId} />
                          </>
                        )}
                      </p>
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

      {rejectMutation.isError ? (
        <p role="alert" className="text-sm text-destructive">
          The rejection could not be confirmed. Check the refund&apos;s status in the list before
          trying again.
        </p>
      ) : null}

      <Modal
        open={confirming !== null}
        onClose={closeApproveConfirm}
        title="Approve this refund?"
        description="Please check the details before you confirm."
        className="max-w-md"
      >
        {confirming === null ? null : (
          <div className="flex flex-col gap-4">
            <div className="rounded-lg border border-border bg-muted/30 px-4 py-3">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Refund amount</p>
              <p className="text-2xl font-semibold text-foreground">
                {formatPaise(confirming.amountPaise)}
              </p>
            </div>

            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              <dt className="text-muted-foreground">Order</dt>
              <dd className="font-mono text-xs leading-5">
                <CopyableId value={confirming.orderId} />
              </dd>
              <dt className="text-muted-foreground">Reason</dt>
              <dd>{confirming.reason === '' ? '—' : confirming.reason}</dd>
              <dt className="text-muted-foreground">Approvals</dt>
              <dd>
                {confirming.approvals.length} of {confirming.approversRequired} so far
              </dd>
              <dt className="text-muted-foreground">Requested</dt>
              <dd>{formatDateTime(confirming.createdAt)}</dd>
            </dl>

            <p className="flex items-start gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-foreground">
              <WarningIcon
                className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400"
                aria-hidden="true"
              />
              {isFinalApproval(confirming)
                ? 'Yours is the final approval. The money is not sent yet: after this, choose Execute refund on the approved request to send it.'
                : `This adds your approval (${String(confirming.approvals.length + 1)} of ${String(confirming.approversRequired)}). The refund can be executed only after all required approvals.`}
            </p>

            {approveMutation.isError ? (
              <p role="alert" className="text-sm text-destructive">
                The approval could not be confirmed. Close this box and check the refund&apos;s
                status in the list before trying again.
              </p>
            ) : null}

            <div className="flex justify-end gap-2 border-t border-border pt-4">
              <Button
                type="button"
                variant="outline"
                ref={cancelApproveRef}
                disabled={approveMutation.isPending}
                onClick={closeApproveConfirm}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                disabled={approveMutation.isPending}
                aria-busy={approveMutation.isPending}
                onClick={() => {
                  approveMutation.mutate(confirming.id);
                }}
              >
                {approveMutation.isPending
                  ? 'Approving…'
                  : `Yes, approve ${formatPaise(confirming.amountPaise)}`}
              </Button>
            </div>
          </div>
        )}
      </Modal>
      {exportMutation.isError ? (
        <p role="alert" className="text-sm text-destructive">
          The CSV could not be generated. Please retry.
        </p>
      ) : null}
    </div>
  );
}
