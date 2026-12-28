'use client';

import { Button } from '@c1rcle/ui';

import { CopyableId } from '@/components/admin/labeled-id';
import {
  formatDateTime,
  onboardingStatusTone,
  ONBOARDING_STATUS_LABELS,
  StatusBadge,
} from '@/lib/admin/format';

import type { OnboardingDocumentStatus } from '@/lib/admin/contract-types';
import type { OnboardingRequestDto } from '@c1rcle/contracts';
import type { ReactNode } from 'react';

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

function Field({ label, value }: { readonly label: string; readonly value: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="text-sm">{value}</dd>
    </div>
  );
}

export function OnboardingApplicationDetail({
  application,
  onOpenDocument,
  onClose,
}: {
  readonly application: OnboardingRequestDto;
  readonly onOpenDocument: (applicationId: string, label: string) => void;
  readonly onClose: () => void;
}) {
  const profile = application.profile;

  return (
    <div className="rounded-lg border border-border">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div>
          <h2 className="text-base font-semibold">{profile.legalName}</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            <CopyableId value={application.id} /> · <CopyableId value={application.userId} /> ·{' '}
            {application.requestedType} · {application.plan}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge
            label={ONBOARDING_STATUS_LABELS[application.status]}
            tone={onboardingStatusTone(application.status)}
          />
          <Button size="sm" variant="ghost" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>

      <div className="space-y-6 px-4 py-4">
        {application.requestedType === 'promoter' ? (
          <section aria-labelledby="promoter-agreement-evidence">
            <h3
              id="promoter-agreement-evidence"
              className="text-xs font-medium uppercase tracking-wide text-muted-foreground"
            >
              Promoter agreement evidence
            </h3>
            {application.promoterAgreementAcceptances.length === 0 ? (
              <p className="mt-2 text-sm">No agreement acceptance is recorded.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {application.promoterAgreementAcceptances.map((acceptance) => (
                  <li
                    key={`${acceptance.version}:${acceptance.acceptedAt}`}
                    className="rounded-md border border-border p-3 text-sm"
                  >
                    <p>
                      {acceptance.version} · {acceptance.artifactStatus}
                    </p>
                    {acceptance.artifactStatus === 'test_fixture' ? (
                      <p className="mt-1 text-amber-700">
                        Test fixture only. This is not approved legal wording and cannot authorize
                        real campaign activation.
                      </p>
                    ) : null}
                    <p className="mt-1 text-muted-foreground">
                      Accepted by <CopyableId value={acceptance.acceptedBy} /> on{' '}
                      {formatDateTime(acceptance.acceptedAt)} · SHA-256 {acceptance.textSha256}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ) : null}

        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Status" value={ONBOARDING_STATUS_LABELS[application.status]} />
          <Field label="Requested type" value={application.requestedType} />
          <Field label="Plan" value={application.plan} />
          <Field
            label="Submitted"
            value={application.submittedAt === null ? '—' : formatDateTime(application.submittedAt)}
          />
          <Field
            label="Reviewed by"
            value={
              application.reviewedBy === null ? '—' : <CopyableId value={application.reviewedBy} />
            }
          />
          <Field
            label="Reviewed at"
            value={application.reviewedAt === null ? '—' : formatDateTime(application.reviewedAt)}
          />
          <Field label="Review note" value={application.reviewNote ?? '—'} />
          <Field
            label="Provisioned org"
            value={
              application.provisionedOrganizationId === null ? (
                '—'
              ) : (
                <CopyableId value={application.provisionedOrganizationId} />
              )
            }
          />
          <Field
            label="Missing documents"
            value={
              application.missingDocuments.length === 0
                ? 'None'
                : application.missingDocuments.join(', ')
            }
          />
          <Field label="Version" value={String(application.version)} />
          <Field label="Created" value={formatDateTime(application.createdAt)} />
          <Field label="Updated" value={formatDateTime(application.updatedAt)} />
        </dl>

        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Applicant profile
          </p>
          <dl className="mt-2 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Legal name" value={profile.legalName} />
            <Field label="Contact person" value={profile.contactPerson} />
            <Field label="Phone" value={profile.phone} />
            <Field label="City" value={profile.city} />
            {profile.area === undefined || profile.area === '' ? null : (
              <Field label="Area" value={profile.area} />
            )}
            {profile.website === undefined || profile.website === '' ? null : (
              <Field label="Website" value={profile.website} />
            )}
            {profile.capacity === undefined || profile.capacity === null ? null : (
              <Field label="Capacity" value={String(profile.capacity)} />
            )}
            {profile.instagram === undefined || profile.instagram === '' ? null : (
              <Field label="Instagram" value={profile.instagram} />
            )}
            {profile.bio === undefined || profile.bio === '' ? null : (
              <Field label="Bio" value={profile.bio} />
            )}
            {profile.businessType === undefined || profile.businessType === '' ? null : (
              <Field label="Business type" value={profile.businessType} />
            )}
            {profile.registrationNumber === undefined ||
            profile.registrationNumber === '' ? null : (
              <Field label="Registration number" value={profile.registrationNumber} />
            )}
            {profile.entityType === undefined || profile.entityType === '' ? null : (
              <Field label="Entity type" value={profile.entityType} />
            )}
          </dl>
        </div>

        {profile.kyc ? (
          <section aria-labelledby="private-kyc-details">
            <h3
              id="private-kyc-details"
              className="text-xs font-medium uppercase tracking-wide text-muted-foreground"
            >
              Private KYC details
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Applicant declarations for manual review. Format checks do not confirm identity.
            </p>
            <dl className="mt-2 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {profile.kyc.identity ? (
                <>
                  <Field label="Identity document type" value={profile.kyc.identity.idType} />
                  <Field label="Identity document number" value={profile.kyc.identity.idNumber} />
                </>
              ) : null}
              {profile.kyc.business ? (
                <>
                  <Field label="Business PAN" value={profile.kyc.business.pan} />
                  <Field label="Registered address" value={profile.kyc.business.address} />
                  {profile.kyc.business.gst ? (
                    <Field label="GST number" value={profile.kyc.business.gst} />
                  ) : null}
                </>
              ) : null}
              {profile.kyc.signatory ? (
                <>
                  <Field label="Signatory name" value={profile.kyc.signatory.fullName} />
                  <Field label="Designation" value={profile.kyc.signatory.designation} />
                  <Field label="Signatory email" value={profile.kyc.signatory.email} />
                  {profile.kyc.signatory.phone ? (
                    <Field label="Signatory phone" value={profile.kyc.signatory.phone} />
                  ) : null}
                  <Field label="Signatory ID type" value={profile.kyc.signatory.idType} />
                  <Field label="Signatory ID number" value={profile.kyc.signatory.idNumber} />
                  <Field label="Authorization declaration" value={'Confirmed by applicant'} />
                </>
              ) : null}
            </dl>
          </section>
        ) : null}

        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Documents
          </p>
          {application.documents.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">None uploaded</p>
          ) : (
            <ul className="mt-2 flex flex-col gap-2">
              {application.documents.map((document) => (
                <li key={document.label} className="rounded-md border border-border p-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium">{document.label}</p>
                      <p className="text-xs text-muted-foreground">
                        uploaded {formatDateTime(document.uploadedAt)}
                        {document.reviewedAt === null
                          ? ''
                          : ` · reviewed ${formatDateTime(document.reviewedAt)}`}
                        {document.reviewedBy === null ? (
                          ''
                        ) : (
                          <>
                            {' '}
                            by <CopyableId value={document.reviewedBy} />
                          </>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge
                        label={DOCUMENT_STATUS_LABEL[document.status]}
                        tone={DOCUMENT_STATUS_TONE[document.status]}
                      />
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          onOpenDocument(application.id, document.label);
                        }}
                      >
                        Open
                      </Button>
                    </div>
                  </div>
                  {document.status === 'rejected' && document.rejectionReason !== null ? (
                    <p className="mt-1 text-xs text-destructive">{document.rejectionReason}</p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
