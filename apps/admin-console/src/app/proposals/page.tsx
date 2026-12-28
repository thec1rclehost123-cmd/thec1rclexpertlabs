'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';

import { Button, EmptyState, ErrorState, LoadingState } from '@c1rcle/ui';

import { useConfirm } from '@/components/admin/confirm-dialog';
import {
  ListPager,
  ListToolbar,
  useListControls,
  labelOptions,
} from '@/components/admin/list-controls';
import { PageHeader } from '@/components/admin/page-header';
import { useRecordDetails } from '@/components/admin/record-details';
import {
  adjustCommissionFromProposal,
  approveProposal,
  cancelProposal,
  executePayoutProposal,
  isCommissionAction,
  isPayoutProposalAction,
  isProvisionAction,
  isRoleUpdateAction,
  listProposals,
  PROPOSAL_STATUSES,
  provisionAdminFromProposal,
  rejectProposal,
  updateAdminRoleFromProposal,
} from '@/lib/admin/admin-api';
import {
  StatusBadge,
  ADMIN_ACTION_LABELS,
  formatDateTime,
  proposalStatusTone,
  PROPOSAL_STATUS_LABELS,
} from '@/lib/admin/format';

import type { AdminProposalPage } from '@/lib/admin/admin-api';
import type { ProposalStatus } from '@/lib/admin/contract-types';
import type { ReactNode } from 'react';

type Proposal = AdminProposalPage['items'][number];
type ResolveMode = 'approve' | 'reject' | 'cancel';

interface ResolveInput {
  readonly proposalId: string;
  readonly mode: ResolveMode;
  readonly reason: string;
}

/** What the admin is about to change, shown inside every confirmation. */
function ProposalDetails({ proposal }: { readonly proposal: Proposal }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
      <dt className="text-muted-foreground">Action</dt>
      <dd className="font-medium">{ADMIN_ACTION_LABELS[proposal.action]}</dd>
      <dt className="text-muted-foreground">Reason given</dt>
      <dd>{proposal.reason === '' ? '—' : proposal.reason}</dd>
      <dt className="text-muted-foreground">Details</dt>
      <dd className="break-all font-mono text-xs">{payloadSummary(proposal.payload)}</dd>
    </dl>
  );
}

const RESOLVE_PROMPTS = {
  approve: {
    title: 'Approve this proposal?',
    consequence:
      'You are the second admin confirming this action. Once approved it can be carried out, and your decision is saved to the audit trail.',
    confirmLabel: 'Yes, approve',
    reason: { required: false, label: 'Note', placeholder: 'Why are you approving this?' },
  },
  reject: {
    title: 'Reject this proposal?',
    consequence:
      'The proposal will be closed and can never be carried out. Your reason is saved to the audit trail.',
    confirmLabel: 'Yes, reject',
    tone: 'destructive',
    reason: { required: true, label: 'Reason for rejecting', placeholder: 'Why is this rejected?' },
  },
  cancel: {
    title: 'Cancel this proposal?',
    consequence:
      'The proposal will be withdrawn. Nobody will be able to approve or carry it out after this.',
    confirmLabel: 'Yes, cancel proposal',
    cancelLabel: 'Keep proposal',
    tone: 'destructive',
  },
} as const;

function payloadSummary(payload: Record<string, unknown>): string {
  const entries = Object.entries(payload);
  if (entries.length === 0) {
    return '—';
  }
  return entries.map(([key, value]) => `${key}: ${JSON.stringify(value)}`).join(', ');
}

/**
 * Reads the optional `?status=` filter (the Overview "Proposals" card links
 * here with `?status=pending`). Unknown values fall back to showing all.
 */
function initialStatus(status: string | null): string {
  return PROPOSAL_STATUSES.find((candidate) => candidate === status) ?? '';
}

// `useSearchParams` must sit under a Suspense boundary or the production
// build fails for this prerendered route (Next 16 — see
// node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-search-params.md).
export default function ProposalsPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading proposals…" />}>
      <ProposalsDesk />
    </Suspense>
  );
}

function ProposalsDesk() {
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const { confirm, dialog } = useConfirm();
  const [provisioningId, setProvisioningId] = useState<string | null>(null);

  const controls = useListControls({ status: initialStatus(searchParams.get('status')) });
  const { rowProps, detailsDialog } = useRecordDetails();
  const list = useQuery({
    queryKey: ['admin', 'proposals', 'list', controls.params],
    queryFn: () => listProposals(controls.params),
    // Keep the current rows on screen while the next page or search loads.
    placeholderData: keepPreviousData,
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'proposals'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'overview'] });
  };

  const resolveMutation = useMutation({
    mutationFn: ({ proposalId, mode, reason }: ResolveInput) => {
      switch (mode) {
        case 'approve':
          return approveProposal(proposalId, reason);
        case 'reject':
          return rejectProposal(proposalId, reason);
        case 'cancel':
          return cancelProposal(proposalId);
      }
    },
    onSuccess: () => {
      invalidate();
    },
  });

  const provisionMutation = useMutation({
    mutationFn: (proposalId: string) => provisionAdminFromProposal(proposalId),
    onSuccess: () => {
      invalidate();
    },
  });

  const [roleUpdatingId, setRoleUpdatingId] = useState<string | null>(null);
  const roleUpdateMutation = useMutation({
    mutationFn: (proposalId: string) => updateAdminRoleFromProposal(proposalId),
    onSuccess: () => {
      invalidate();
    },
  });

  const [commissionExecutingId, setCommissionExecutingId] = useState<string | null>(null);
  const commissionMutation = useMutation({
    mutationFn: (proposalId: string) => adjustCommissionFromProposal(proposalId),
    onSuccess: () => {
      invalidate();
      // The commissions desk caches the org table under this key — refresh it so
      // the live platformFeePercent column updates without a manual reload.
      void queryClient.invalidateQueries({ queryKey: ['admin', 'hosts', 'commissions'] });
    },
  });

  const payoutExecutionMutation = useMutation({
    mutationFn: (proposalId: string) => {
      const proposal = list.data?.items.find((item) => item.id === proposalId);
      if (proposal === undefined) {
        throw new Error('Proposal not found');
      }
      return executePayoutProposal(proposal);
    },
    onSuccess: () => {
      invalidate();
    },
  });

  /** Approve / Reject / Cancel: always confirmed first, with a reason where one is recorded. */
  const askResolve = (proposal: Proposal, mode: ResolveMode) => {
    void confirm({
      ...RESOLVE_PROMPTS[mode],
      details: <ProposalDetails proposal={proposal} />,
    }).then((result) => {
      if (result !== null) {
        resolveMutation.mutate({ proposalId: proposal.id, mode, reason: result.reason });
      }
    });
  };

  /** Carrying out an approved proposal changes live data — confirm it first. */
  const askExecute = (
    proposal: Proposal,
    prompt: { readonly title: string; readonly consequence: string; readonly confirmLabel: string },
    run: () => void,
  ) => {
    void confirm({ ...prompt, details: <ProposalDetails proposal={proposal} /> }).then((result) => {
      if (result !== null) {
        run();
      }
    });
  };

  return (
    <div className="flex flex-col gap-6">
      {dialog}
      <div className="flex items-start justify-between gap-4">
        <PageHeader
          title="Proposals"
          description="Tier 3 actions need a second admin’s confirmation before execution. Resolve with a reason — it is locked into the audit trail."
        />
      </div>

      {detailsDialog}
      <ListToolbar
        controls={controls}
        pageInfo={list.data?.pageInfo}
        filters={[
          { key: 'status', label: 'Status', options: labelOptions(PROPOSAL_STATUS_LABELS) },
        ]}
        placeholder="Action, reason, details or ID"
      />
      {list.isPending ? (
        <LoadingState label="Loading proposals…" />
      ) : list.isError ? (
        <ErrorState
          description="Proposals could not be loaded. Please retry."
          onRetry={() => void list.refetch()}
        />
      ) : list.data.items.length === 0 && controls.isNarrowed ? (
        <EmptyState title="No matches" description="Try another search or filter." />
      ) : list.data.items.length === 0 ? (
        <EmptyState title="No proposals" description="There is nothing waiting in this filter." />
      ) : (
        <div className="table-sticky-actions overflow-x-auto rounded-lg border border-border">
          <table className="w-full divide-y divide-border text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3">
                  Action
                </th>
                <th scope="col" className="px-4 py-3">
                  Reason / payload
                </th>
                <th scope="col" className="px-4 py-3">
                  Status
                </th>
                <th scope="col" className="px-4 py-3">
                  Raised
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {list.data.items.map((proposal) => {
                return (
                  <tr
                    key={proposal.id}
                    {...rowProps(ADMIN_ACTION_LABELS[proposal.action], proposal)}
                  >
                    <td className="px-4 py-3 font-medium">
                      {ADMIN_ACTION_LABELS[proposal.action]}
                    </td>
                    <td className="max-w-md px-4 py-3">
                      <p className="text-muted-foreground">{proposal.reason}</p>
                      <p className="font-mono text-xs text-muted-foreground/70">
                        {payloadSummary(proposal.payload)}
                      </p>
                      {descriptionOfResolution(proposal.status, proposal.resolutionReason)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        label={proposal.status}
                        tone={proposalStatusTone(proposal.status)}
                      />
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {formatDateTime(proposal.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        {proposal.status === 'pending' ? (
                          <>
                            <Button
                              size="sm"
                              variant="primary"
                              disabled={resolveMutation.isPending}
                              onClick={() => {
                                askResolve(proposal, 'approve');
                              }}
                            >
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={resolveMutation.isPending}
                              onClick={() => {
                                askResolve(proposal, 'reject');
                              }}
                            >
                              Reject
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={resolveMutation.isPending}
                              onClick={() => {
                                askResolve(proposal, 'cancel');
                              }}
                            >
                              Cancel
                            </Button>
                          </>
                        ) : proposal.status === 'approved' && isProvisionAction(proposal.action) ? (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={provisionMutation.isPending}
                            onClick={() => {
                              askExecute(
                                proposal,
                                {
                                  title: 'Provision this admin?',
                                  consequence:
                                    'This gives the admin access described in this proposal. It takes effect immediately.',
                                  confirmLabel: 'Yes, provision admin',
                                },
                                () => {
                                  setProvisioningId(proposal.id);
                                  provisionMutation.mutate(proposal.id);
                                },
                              );
                            }}
                            aria-busy={
                              provisionMutation.isPending && provisioningId === proposal.id
                            }
                          >
                            {provisionMutation.isPending && provisioningId === proposal.id
                              ? 'Provisioning…'
                              : 'Provision admin'}
                          </Button>
                        ) : proposal.status === 'approved' &&
                          isRoleUpdateAction(proposal.action) ? (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={roleUpdateMutation.isPending}
                            onClick={() => {
                              askExecute(
                                proposal,
                                {
                                  title: 'Apply this role change?',
                                  consequence:
                                    "The admin's role changes as described in this proposal. It takes effect immediately.",
                                  confirmLabel: 'Yes, apply role change',
                                },
                                () => {
                                  setRoleUpdatingId(proposal.id);
                                  roleUpdateMutation.mutate(proposal.id);
                                },
                              );
                            }}
                            aria-busy={
                              roleUpdateMutation.isPending && roleUpdatingId === proposal.id
                            }
                          >
                            {roleUpdateMutation.isPending && roleUpdatingId === proposal.id
                              ? 'Updating…'
                              : 'Apply role update'}
                          </Button>
                        ) : proposal.status === 'approved' &&
                          isCommissionAction(proposal.action) ? (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={commissionMutation.isPending}
                            onClick={() => {
                              askExecute(
                                proposal,
                                {
                                  title: "Change this host's commission?",
                                  consequence:
                                    "The host's platform fee changes to the rate in this proposal. It takes effect immediately.",
                                  confirmLabel: 'Yes, change commission',
                                },
                                () => {
                                  setCommissionExecutingId(proposal.id);
                                  commissionMutation.mutate(proposal.id);
                                },
                              );
                            }}
                            aria-busy={
                              commissionMutation.isPending && commissionExecutingId === proposal.id
                            }
                          >
                            {commissionMutation.isPending && commissionExecutingId === proposal.id
                              ? 'Adjusting…'
                              : 'Adjust commission'}
                          </Button>
                        ) : proposal.status === 'approved' &&
                          isPayoutProposalAction(proposal.action) ? (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={payoutExecutionMutation.isPending}
                            onClick={() => {
                              const freeze = proposal.action === 'PAYOUT_FREEZE';
                              askExecute(
                                proposal,
                                freeze
                                  ? {
                                      title: 'Freeze this payout?',
                                      consequence:
                                        'No money will be sent to the host until the payout is released again.',
                                      confirmLabel: 'Yes, freeze payout',
                                    }
                                  : {
                                      title: 'Release this payout?',
                                      consequence:
                                        'The payout is unblocked and the money can be sent to the host.',
                                      confirmLabel: 'Yes, release payout',
                                    },
                                () => {
                                  payoutExecutionMutation.mutate(proposal.id);
                                },
                              );
                            }}
                            aria-busy={payoutExecutionMutation.isPending}
                          >
                            {payoutExecutionMutation.isPending
                              ? 'Executing…'
                              : proposal.action === 'PAYOUT_FREEZE'
                                ? 'Freeze payout'
                                : 'Release payout'}
                          </Button>
                        ) : null}
                      </div>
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

      {resolveMutation.isError ||
      payoutExecutionMutation.isError ||
      roleUpdateMutation.isError ||
      commissionMutation.isError ? (
        <p role="alert" className="text-sm text-destructive">
          The action could not be completed. It is safe to retry — the request is idempotency-keyed.
        </p>
      ) : null}

      <p className="text-xs text-muted-foreground">
        {list.data?.items.length ?? 0} proposal(s) shown. Raising a proposal requires the correct
        admin role (gateway-enforced); every confirmation is written to the audit trail.
      </p>
    </div>
  );
}

function descriptionOfResolution(
  status: ProposalStatus,
  resolutionReason: string | null,
): ReactNode {
  if (status === 'pending') {
    return null;
  }
  return (
    <p className="mt-1 text-xs text-muted-foreground/70">
      {status === 'approved' ? 'Confirmed' : status} — {resolutionReason ?? 'no reason recorded'}
    </p>
  );
}
