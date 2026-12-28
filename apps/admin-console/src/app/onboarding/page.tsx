'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';

import { Button, EmptyState, ErrorState, LoadingState, TextField } from '@c1rcle/ui';

import { CopyableId } from '@/components/admin/labeled-id';
import {
  ListPager,
  ListToolbar,
  useListControls,
  labelOptions,
} from '@/components/admin/list-controls';
import { OnboardingApplicationDetail } from '@/components/admin/onboarding-application-detail';
import { PageHeader } from '@/components/admin/page-header';
import { clickableRow } from '@/components/admin/record-details';
import {
  approveOnboardingApplication,
  getOnboardingApplication,
  getOnboardingDocumentReadUrl,
  listOnboardingApplications,
  rejectOnboardingApplication,
  requestOnboardingChanges,
} from '@/lib/admin/admin-api';
import { describeAdminError } from '@/lib/admin/describe-error';
import { useDocumentWindow } from '@/lib/admin/document-window';
import {
  formatDateTime,
  onboardingStatusTone,
  ONBOARDING_STATUS_LABELS,
  StatusBadge,
} from '@/lib/admin/format';

import type { OnboardingStatus } from '@/lib/admin/contract-types';
import type { OnboardingRequestDto } from '@c1rcle/contracts';

interface Reviewing {
  readonly applicationId: string;
  readonly mode: 'approve' | 'reject' | 'changes';
}

const IN_REVIEWABLE: readonly OnboardingStatus[] = ['submitted', 'changes_requested'];

const REQUIRED_DOCUMENT_LABELS = ['id_front', 'id_back', 'selfie'];
const REQUIRED_DOCUMENT_LABELS_BUSINESS = [
  'registration_certificate',
  'sig_id_front',
  'sig_id_back',
  'sig_selfie',
];

/** Plain names for the document labels the gateway uses. */
const DOCUMENT_NAMES: Record<string, string> = {
  id_front: 'ID (front)',
  id_back: 'ID (back)',
  selfie: 'Selfie',
  registration_certificate: 'Registration certificate',
  sig_id_front: 'Signatory ID (front)',
  sig_id_back: 'Signatory ID (back)',
  sig_selfie: 'Signatory selfie',
};

interface ApprovalBlocker {
  readonly label: string;
  readonly problem: 'not uploaded' | 'waiting for KYC check' | 'rejected on KYC check';
}

/**
 * Which required documents stop this application from being approved, and
 * why. Mirrors the backend's KYC gate (`allRequiredDocumentsVerified` in
 * `packages/core/src/domain/models/onboarding.ts`): an application is
 * approvable only when this returns an empty list. Used to lock the Approve
 * button AND to tell the admin exactly what is missing.
 */
function approvalBlockers(application: OnboardingRequestDto): ApprovalBlocker[] {
  const required =
    application.profile.entityType === 'business'
      ? REQUIRED_DOCUMENT_LABELS_BUSINESS
      : REQUIRED_DOCUMENT_LABELS;
  return required.flatMap((label): ApprovalBlocker[] => {
    const document = application.documents.find((candidate) => candidate.label === label);
    const name = DOCUMENT_NAMES[label] ?? label;
    if (document === undefined) {
      return [{ label: name, problem: 'not uploaded' }];
    }
    if (document.status === 'pending') {
      return [{ label: name, problem: 'waiting for KYC check' }];
    }
    if (document.status === 'rejected') {
      return [{ label: name, problem: 'rejected on KYC check' }];
    }
    return [];
  });
}

/** The visible explanation under a locked Approve button. */
function ApprovalBlockedReason({
  id,
  blockers,
}: {
  readonly id: string;
  readonly blockers: readonly ApprovalBlocker[];
}) {
  const needsKycDesk = blockers.some((blocker) => blocker.problem === 'waiting for KYC check');
  return (
    <div
      id={id}
      className="w-64 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-left text-xs"
    >
      <p className="font-medium text-foreground">Approve is locked until KYC is complete:</p>
      <ul className="mt-1 list-disc pl-4 text-muted-foreground">
        {blockers.map((blocker) => (
          <li key={blocker.label}>
            {blocker.label} — {blocker.problem}
          </li>
        ))}
      </ul>
      {needsKycDesk ? (
        <Link
          href="/kyc-review"
          className="mt-1 inline-block font-medium text-primary underline-offset-4 hover:underline"
        >
          Verify documents on KYC review →
        </Link>
      ) : (
        <p className="mt-1 text-muted-foreground">
          Use Request changes to ask the applicant for the missing documents.
        </p>
      )}
    </div>
  );
}

export default function OnboardingDesk() {
  const queryClient = useQueryClient();
  const [reviewing, setReviewing] = useState<Reviewing | null>(null);
  const [note, setNote] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const controls = useListControls({ status: 'submitted' });
  const list = useQuery({
    queryKey: ['admin', 'onboarding', 'list', controls.params],
    queryFn: () => listOnboardingApplications(controls.params),
    // Keep the current rows on screen while the next page or search loads.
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

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'onboarding'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'overview'] });
  };

  const reviewNote = () => (note.trim() === '' ? undefined : note.trim());

  const approveMutation = useMutation({
    mutationFn: (applicationId: string) =>
      approveOnboardingApplication(applicationId, reviewNote()),
    onSuccess: () => {
      setReviewing(null);
      setNote('');
      invalidate();
    },
  });

  const rejectMutation = useMutation({
    mutationFn: (applicationId: string) => rejectOnboardingApplication(applicationId, reviewNote()),
    onSuccess: () => {
      setReviewing(null);
      setNote('');
      invalidate();
    },
  });

  const changesMutation = useMutation({
    mutationFn: (applicationId: string) => requestOnboardingChanges(applicationId, reviewNote()),
    onSuccess: () => {
      setReviewing(null);
      setNote('');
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

  const anyPending =
    approveMutation.isPending || rejectMutation.isPending || changesMutation.isPending;

  const confirmReview = () => {
    if (reviewing === null || anyPending) {
      return;
    }
    switch (reviewing.mode) {
      case 'approve':
        approveMutation.mutate(reviewing.applicationId);
        break;
      case 'reject':
        rejectMutation.mutate(reviewing.applicationId);
        break;
      case 'changes':
        changesMutation.mutate(reviewing.applicationId);
        break;
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between gap-4">
        <PageHeader
          title="Onboarding"
          description="The application decision — approve, reject, or request changes. Approving provisions the organization; it's blocked until every required document is verified on the KYC desk."
        />
      </div>

      <ListToolbar
        controls={controls}
        pageInfo={list.data?.pageInfo}
        filters={[
          { key: 'status', label: 'Status', options: labelOptions(ONBOARDING_STATUS_LABELS) },
        ]}
        placeholder="Name, phone, city or ID"
      />
      {list.isPending ? (
        <LoadingState label="Loading applications…" />
      ) : list.isError ? (
        <ErrorState
          description="Applications could not be loaded. Please retry."
          onRetry={() => void list.refetch()}
        />
      ) : list.data.items.length === 0 && controls.isNarrowed ? (
        <EmptyState title="No matches" description="Try another search or filter." />
      ) : list.data.items.length === 0 ? (
        <EmptyState
          title="Nothing in this queue"
          description="No applications match this status."
        />
      ) : (
        <div className="table-sticky-actions overflow-x-auto rounded-lg border border-border">
          <table className="w-full divide-y divide-border text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3">
                  Applicant
                </th>
                <th scope="col" className="px-4 py-3">
                  Type / plan
                </th>
                <th scope="col" className="px-4 py-3">
                  Status
                </th>
                <th scope="col" className="px-4 py-3">
                  Submitted
                </th>
                <th scope="col" className="px-4 py-3">
                  Documents
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {list.data.items.map((application) => {
                const isReviewing = reviewing?.applicationId === application.id;
                const reviewable = IN_REVIEWABLE.includes(application.status);
                const blockers = approvalBlockers(application);
                const docsVerified = blockers.length === 0;
                const blockedReasonId = `approve-blocked-${application.id}`;
                return (
                  <tr
                    key={application.id}
                    {...clickableRow(() => {
                      setSelectedId(application.id);
                    })}
                    aria-current={selectedId === application.id ? 'true' : undefined}
                  >
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        className="text-left font-medium underline-offset-4 hover:underline"
                        onClick={() => {
                          setSelectedId(application.id);
                        }}
                      >
                        {application.profile.legalName}
                      </button>
                      <p className="font-mono text-xs text-muted-foreground">
                        <CopyableId value={application.userId} /> · {application.profile.city}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      {application.requestedType} · {application.plan}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        label={application.status}
                        tone={onboardingStatusTone(application.status)}
                      />
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {application.submittedAt === null
                        ? '—'
                        : formatDateTime(application.submittedAt)}
                    </td>
                    <td className="px-4 py-3">
                      {application.documents.length === 0 ? (
                        <p className="text-xs text-muted-foreground">None uploaded</p>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {application.documents.map((document) => (
                            <Button
                              key={document.label}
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
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {isReviewing ? (
                        <div className="flex flex-col items-end gap-2">
                          <TextField
                            label="Note"
                            value={note}
                            onChange={(event) => {
                              setNote(event.target.value);
                            }}
                            placeholder={
                              reviewing.mode === 'changes'
                                ? 'What should the applicant fix?'
                                : 'Optional note'
                            }
                            className="w-72"
                          />
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setReviewing(null);
                                setNote('');
                              }}
                            >
                              Cancel
                            </Button>
                            <Button
                              size="sm"
                              variant="primary"
                              disabled={anyPending}
                              onClick={confirmReview}
                            >
                              Confirm
                            </Button>
                          </div>
                        </div>
                      ) : reviewable ? (
                        <div className="flex flex-col items-end gap-1">
                          <div className="flex justify-end gap-2">
                            <Button
                              size="sm"
                              variant="primary"
                              disabled={!docsVerified}
                              aria-describedby={docsVerified ? undefined : blockedReasonId}
                              onClick={() => {
                                setReviewing({ applicationId: application.id, mode: 'approve' });
                                setNote('');
                              }}
                            >
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setReviewing({ applicationId: application.id, mode: 'changes' });
                                setNote('');
                              }}
                            >
                              Request changes
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => {
                                setReviewing({ applicationId: application.id, mode: 'reject' });
                                setNote('');
                              }}
                            >
                              Reject
                            </Button>
                          </div>
                          {docsVerified ? null : (
                            <ApprovalBlockedReason id={blockedReasonId} blockers={blockers} />
                          )}
                        </div>
                      ) : (
                        <p className="text-right text-xs text-muted-foreground">
                          {application.provisionedOrganizationId === null ? (
                            '—'
                          ) : (
                            <>
                              Host <CopyableId value={application.provisionedOrganizationId} />
                            </>
                          )}
                        </p>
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

      {approveMutation.isError || rejectMutation.isError || changesMutation.isError ? (
        <p role="alert" className="text-sm text-destructive">
          {describeAdminError(
            approveMutation.error ?? rejectMutation.error ?? changesMutation.error,
            'The review could not be saved. It is safe to retry.',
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
