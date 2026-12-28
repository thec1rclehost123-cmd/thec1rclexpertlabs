'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { Button, EmptyState, ErrorState, LoadingState, TextField } from '@c1rcle/ui';

import { useConfirm } from '@/components/admin/confirm-dialog';
import { CopyableId } from '@/components/admin/labeled-id';
import { ListPager, ListToolbar, useListControls } from '@/components/admin/list-controls';
import { OnboardingApplicationDetail } from '@/components/admin/onboarding-application-detail';
import { PageHeader } from '@/components/admin/page-header';
import {
  getOnboardingApplication,
  getOnboardingDocumentReadUrl,
  listOnboardingApplications,
  rejectOnboardingDocument,
  verifyOnboardingDocument,
} from '@/lib/admin/admin-api';
import { describeAdminError } from '@/lib/admin/describe-error';
import { useDocumentWindow } from '@/lib/admin/document-window';
import {
  formatDateTime,
  onboardingStatusTone,
  ONBOARDING_STATUS_LABELS,
  StatusBadge,
} from '@/lib/admin/format';

import type { OnboardingDocumentStatus } from '@/lib/admin/contract-types';
import type { PageInfo } from '@c1rcle/contracts';

/**
 * KYC is document verification — "is this ID legitimate" — not the
 * application decision. This desk only verifies/rejects individual
 * uploaded documents; it has no approve/reject/request-changes actions of
 * its own. Approving or rejecting the *application* happens on the
 * Onboarding desk, which is blocked from approving until every required
 * document here is verified (the KYC gate).
 */

interface Rejecting {
  readonly applicationId: string;
  readonly label: string;
}

const DOCUMENT_STATUS_TONE: Record<
  OnboardingDocumentStatus,
  'warning' | 'success' | 'destructive'
> = {
  pending: 'warning',
  verified: 'success',
  rejected: 'destructive',
};

const DOCUMENT_STATUS_LABEL: Record<OnboardingDocumentStatus, string> = {
  pending: 'Needs review',
  verified: 'Verified',
  rejected: 'Rejected',
};

function combinePageInfo(first: PageInfo, second: PageInfo): PageInfo {
  const searchLimit = first.searchLimit ?? second.searchLimit;
  // Pages needed is set by the longer list, not by the sum of both.
  const longest = Math.max(first.total, second.total);
  const total = first.total + second.total;
  return {
    page: first.page,
    pageSize:
      longest === 0 ? first.pageSize : Math.ceil(total / Math.ceil(longest / first.pageSize)),
    total,
    hasNextPage: first.hasNextPage || second.hasNextPage,
    ...(searchLimit === undefined ? {} : { searchLimit }),
  };
}

export default function KycReviewDesk() {
  const queryClient = useQueryClient();
  const { confirm, dialog } = useConfirm();
  const [rejecting, setRejecting] = useState<Rejecting | null>(null);
  const [reason, setReason] = useState('');
  const controls = useListControls({});
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const submitted = useQuery({
    queryKey: ['admin', 'onboarding', 'kyc', 'submitted', controls.params],
    queryFn: () => listOnboardingApplications({ ...controls.params, status: 'submitted' }),
    placeholderData: keepPreviousData,
  });
  const changesRequested = useQuery({
    queryKey: ['admin', 'onboarding', 'kyc', 'changes_requested', controls.params],
    queryFn: () => listOnboardingApplications({ ...controls.params, status: 'changes_requested' }),
    placeholderData: keepPreviousData,
  });

  const detail = useQuery({
    queryKey: ['admin', 'onboarding', 'application', selectedId],
    queryFn: () => {
      if (selectedId === null) {
        throw new Error('No application selected');
      }
      return getOnboardingApplication(selectedId);
    },
    enabled: selectedId !== null,
  });

  const applications = [...(submitted.data?.items ?? []), ...(changesRequested.data?.items ?? [])];
  // The queue is two statuses, which the API lists separately, so each page
  // shows the same page number of both.
  const pageInfo =
    submitted.data === undefined || changesRequested.data === undefined
      ? undefined
      : combinePageInfo(submitted.data.pageInfo, changesRequested.data.pageInfo);
  const isPending = submitted.isPending || changesRequested.isPending;
  const isError = submitted.isError || changesRequested.isError;

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'onboarding'] });
  };

  const verifyMutation = useMutation({
    mutationFn: ({ applicationId, label }: { applicationId: string; label: string }) =>
      verifyOnboardingDocument(applicationId, label),
    onSuccess: invalidate,
  });

  const rejectMutation = useMutation({
    mutationFn: () => {
      if (rejecting === null) {
        throw new Error('No document selected');
      }
      return rejectOnboardingDocument(rejecting.applicationId, rejecting.label, reason.trim());
    },
    onSuccess: () => {
      setRejecting(null);
      setReason('');
      invalidate();
    },
  });

  const docWindow = useDocumentWindow();
  const viewDocumentMutation = useMutation({
    mutationFn: ({ applicationId, label }: { applicationId: string; label: string }) =>
      getOnboardingDocumentReadUrl(applicationId, label),
    onSuccess: (grant) => {
      docWindow.show(grant.readUrl);
    },
    onError: () => {
      docWindow.abort();
    },
  });

  return (
    <div className="flex flex-col gap-6">
      {dialog}
      <PageHeader
        title="KYC review"
        description="Verify or reject each uploaded document — not the application itself. An applicant is approved or rejected on the Onboarding desk, which requires every required document verified here first."
      />

      <ListToolbar controls={controls} pageInfo={pageInfo} placeholder="Name, phone, city or ID" />
      {isPending ? (
        <LoadingState label="Loading applications…" />
      ) : isError ? (
        <ErrorState
          description="The queue could not be loaded. Please retry."
          onRetry={() => {
            void submitted.refetch();
            void changesRequested.refetch();
          }}
        />
      ) : applications.length === 0 && controls.isNarrowed ? (
        <EmptyState title="No matches" description="Try another search." />
      ) : applications.length === 0 ? (
        <EmptyState
          title="Nothing to review"
          description="No applications are waiting on a decision."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {applications.map((application) => (
            <div
              key={application.id}
              className="flex flex-col gap-3 rounded-lg border border-border p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-medium">{application.profile.legalName}</p>
                  <p className="font-mono text-xs text-muted-foreground">
                    <CopyableId value={application.userId} /> · {application.profile.city}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <StatusBadge
                    label={ONBOARDING_STATUS_LABELS[application.status]}
                    tone={onboardingStatusTone(application.status)}
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSelectedId(application.id);
                    }}
                  >
                    View all details
                  </Button>
                </div>
              </div>

              <p className="text-xs text-muted-foreground">
                {application.requestedType} · {application.plan} · submitted{' '}
                {application.submittedAt === null ? '—' : formatDateTime(application.submittedAt)}
              </p>

              <div className="flex flex-col gap-2">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Documents
                </p>
                {application.documents.length === 0 ? (
                  <p className="text-xs text-muted-foreground">None uploaded</p>
                ) : (
                  application.documents.map((document) => {
                    const isRejecting =
                      rejecting?.applicationId === application.id &&
                      rejecting.label === document.label;
                    return (
                      <div
                        key={document.label}
                        className="flex flex-col gap-2 rounded-md border border-border p-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={viewDocumentMutation.isPending}
                            onClick={() => {
                              docWindow.preOpen();
                              viewDocumentMutation.mutate({
                                applicationId: application.id,
                                label: document.label,
                              });
                            }}
                          >
                            {document.label}
                          </Button>
                          <StatusBadge
                            label={DOCUMENT_STATUS_LABEL[document.status]}
                            tone={DOCUMENT_STATUS_TONE[document.status]}
                          />
                        </div>
                        {document.status === 'rejected' && document.rejectionReason !== null ? (
                          <p className="text-xs text-muted-foreground">
                            {document.rejectionReason}
                          </p>
                        ) : null}
                        {isRejecting ? (
                          <div className="flex flex-col gap-2">
                            <TextField
                              label="Rejection reason"
                              value={reason}
                              onChange={(event) => {
                                setReason(event.target.value);
                              }}
                              placeholder="Why is this document rejected?"
                            />
                            <div className="flex justify-end gap-2">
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
                          <div className="flex justify-end gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setRejecting({
                                  applicationId: application.id,
                                  label: document.label,
                                });
                                setReason('');
                              }}
                            >
                              Reject
                            </Button>
                            <Button
                              size="sm"
                              variant="primary"
                              disabled={document.status === 'verified' || verifyMutation.isPending}
                              onClick={() => {
                                void confirm({
                                  title: 'Mark this document as verified?',
                                  consequence:
                                    'Only verify a real, readable ID document that matches the applicant. Verified documents count towards approving the application.',
                                  confirmLabel: 'Yes, verify document',
                                  details: (
                                    <>
                                      <p>
                                        <span className="text-muted-foreground">Applicant:</span>{' '}
                                        {application.profile.legalName}
                                      </p>
                                      <p>
                                        <span className="text-muted-foreground">Document:</span>{' '}
                                        {document.label}
                                      </p>
                                    </>
                                  ),
                                }).then((result) => {
                                  if (result !== null) {
                                    verifyMutation.mutate({
                                      applicationId: application.id,
                                      label: document.label,
                                    });
                                  }
                                });
                              }}
                            >
                              Verify
                            </Button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      <ListPager
        controls={controls}
        pageInfo={pageInfo}
        isUpdating={submitted.isPlaceholderData || changesRequested.isPlaceholderData}
      />

      {verifyMutation.isError || rejectMutation.isError ? (
        <p role="alert" className="text-sm text-destructive">
          {describeAdminError(
            verifyMutation.error ?? rejectMutation.error,
            'The document could not be updated. It is safe to retry.',
          )}
        </p>
      ) : null}
      {viewDocumentMutation.isError ? (
        <p role="alert" className="text-sm text-destructive">
          The document could not be opened. It is safe to retry.
        </p>
      ) : null}

      {selectedId !== null && detail.isPending ? (
        <LoadingState label="Loading application details…" />
      ) : detail.isError ? (
        <ErrorState
          description="Application details could not be loaded. Please retry."
          onRetry={() => void detail.refetch()}
        />
      ) : detail.data !== undefined ? (
        <OnboardingApplicationDetail
          application={detail.data}
          onOpenDocument={(applicationId, label) => {
            docWindow.preOpen();
            viewDocumentMutation.mutate({ applicationId, label });
          }}
          onClose={() => {
            setSelectedId(null);
          }}
        />
      ) : null}
    </div>
  );
}
