import { Timestamp } from 'firebase-admin/firestore';

import { InvalidOperationError, VersionConflictError } from '../../domain/errors.js';

import { compareAndSet } from './compare-and-set.js';
import { paginateQuery } from './pagination.js';
import { AUTH_ACCOUNTS_TABLE, USER_TABLES } from './panel-user-tables.js';

import type { EntityId } from '../../domain/identity.js';
import type {
  AdminRole,
  PlatformAdmin,
  ProposalStatus,
  ProposedAction,
} from '../../domain/models/admin-authority.js';
import type {
  OnboardingDocument,
  OnboardingDocumentStatus,
  OnboardingPlan,
  OnboardingProfile,
  OnboardingRequest,
  OnboardingStatus,
  PartnerEntityType,
} from '../../domain/models/onboarding.js';
import type { AdminAuditRecord, AdminAuditRepository } from '../../domain/ports/audit.js';
import type {
  OnboardingRepository,
  Page,
  PaginationQuery,
  PlatformAdminRepository,
  ProposedActionRepository,
  TxContext,
  VerificationAttempt,
  VerificationAttemptRepository,
} from '../../domain/ports/repositories.js';
import type { DocumentData, Firestore, Transaction } from 'firebase-admin/firestore';

/**
 * ─── Firestore Phase 2 adapters ──────────────────────────────────────────────
 * Collections per `docs/roadmap/phase-02-kyc-onboarding.md`.
 */

const ONBOARDING_COLLECTION = 'v2_onboarding_requests';
const PROPOSAL_COLLECTION = 'v2_proposed_actions';
const VERIFICATION_COLLECTION = 'v2_verification_attempts';

const OPEN_STATUSES: readonly OnboardingStatus[] = ['draft', 'submitted', 'changes_requested'];

export class FirestoreOnboardingRepository implements OnboardingRepository {
  constructor(private readonly db: Firestore) {}

  private get collection() {
    return this.db.collection(ONBOARDING_COLLECTION);
  }

  async getById(requestId: EntityId): Promise<OnboardingRequest | null> {
    const data = (await this.collection.doc(requestId).get()).data();
    return data ? toRequest(data) : null;
  }

  async findOpenForUser(userId: EntityId): Promise<OnboardingRequest | null> {
    const snap = await this.collection
      .where('userId', '==', userId)
      .where('status', 'in', OPEN_STATUSES)
      .limit(1)
      .get();
    const doc = snap.docs[0];
    return doc ? toRequest(doc.data()) : null;
  }

  async findForUserAndType(
    userId: EntityId,
    requestedType: OnboardingRequest['requestedType'],
  ): Promise<OnboardingRequest | null> {
    const open = await this.collection
      .where('userId', '==', userId)
      .where('requestedType', '==', requestedType)
      .where('status', 'in', OPEN_STATUSES)
      .limit(1)
      .get();
    const openDoc = open.docs[0];
    if (openDoc) return toRequest(openDoc.data());

    const latest = await this.collection
      .where('userId', '==', userId)
      .where('requestedType', '==', requestedType)
      .orderBy('createdAt', 'desc')
      .limit(1)
      .get();
    const latestDoc = latest.docs[0];
    return latestDoc ? toRequest(latestDoc.data()) : null;
  }

  async listForUser(userId: EntityId, query: PaginationQuery): Promise<Page<OnboardingRequest>> {
    const base = this.collection.where('userId', '==', userId).orderBy('createdAt', 'desc');
    return paginateQuery(base, query, toRequest);
  }

  async listByStatus(
    status: OnboardingStatus | null,
    query: PaginationQuery,
  ): Promise<Page<OnboardingRequest>> {
    // Oldest first — the review queue is a queue, not a feed.
    const base = (
      status === null ? this.collection : this.collection.where('status', '==', status)
    ).orderBy('createdAt');
    return paginateQuery(base, query, toRequest);
  }

  async findByProvisionedOrganizationId(
    organizationId: EntityId,
  ): Promise<OnboardingRequest | null> {
    const snap = await this.collection
      .where('provisionedOrganizationId', '==', organizationId)
      .limit(1)
      .get();
    const doc = snap.docs[0];
    return doc ? toRequest(doc.data()) : null;
  }

  async save(request: OnboardingRequest, _tx?: TxContext | null): Promise<void> {
    await compareAndSet(this.db, this.collection, request, (entity) => ({ ...entity }));
  }
}

/** What `admin_users` stores for a super admin's `role`; `is_owner` is what makes them super. */
const OWNER_STORED_ROLE: AdminRole = 'admin';

/**
 * An `admin_users` row is both the admin's login (written by Better Auth) and
 * their authority (`is_owner`, `role`, `isActive`, `version`, written here), so
 * this only ever updates its own fields.
 */
export class FirestorePlatformAdminRepository implements PlatformAdminRepository {
  constructor(private readonly db: Firestore) {}

  private get collection() {
    return this.db.collection(USER_TABLES.admin);
  }

  async getById(userId: EntityId): Promise<PlatformAdmin | null> {
    const data = (await this.collection.doc(userId).get()).data();
    return data ? toAdmin(data) : null;
  }

  async list(query: PaginationQuery): Promise<Page<PlatformAdmin>> {
    return paginateQuery(this.collection.orderBy('email'), query, toAdmin);
  }

  /**
   * Same rule as `compareAndSet`: version N may only replace version N-1. A new
   * admin has no login in this table yet, so theirs is copied from the account
   * they were chosen by. They keep that id and password.
   */
  async save(admin: PlatformAdmin, _tx?: TxContext | null): Promise<void> {
    const ref = this.collection.doc(admin.id);
    const authority = {
      id: admin.id,
      is_owner: admin.role === 'super',
      role: admin.role === 'super' ? OWNER_STORED_ROLE : admin.role,
      isActive: admin.isActive,
      version: admin.version,
      updatedAt: new Date(admin.updatedAt),
    };
    await this.db.runTransaction(async (tx) => {
      const stored = (await tx.get(ref)).data();
      if (stored) {
        const storedVersion = Number(stored.version ?? 0);
        if (admin.version > 1 && storedVersion !== admin.version - 1)
          throw new VersionConflictError(admin.version - 1, storedVersion);
        tx.update(ref, authority);
        return;
      }
      if (admin.version > 1) throw new VersionConflictError(admin.version - 1, 0);

      const sameEmail = await tx.get(this.collection.where('email', '==', admin.email).limit(1));
      if (!sameEmail.empty)
        throw new InvalidOperationError('This email already belongs to another admin.');
      const source = await this.findLogin(tx, admin);
      tx.set(ref, {
        name: (source?.data.name as string | undefined) ?? '',
        email: admin.email,
        emailVerified: source?.data.emailVerified === true,
        image: (source?.data.image as string | null | undefined) ?? null,
        createdAt: new Date(admin.createdAt),
        ...authority,
      });
      if (source?.credential) {
        tx.set(this.db.collection(AUTH_ACCOUNTS_TABLE).doc(), {
          ...source.credential,
          panel: 'admin',
        });
      }
    });
  }

  /** The account a new admin was chosen by, with its password login if it has one. */
  private async findLogin(tx: Transaction, admin: PlatformAdmin) {
    for (const panel of ['partner', 'guest', 'scanner'] as const) {
      const data = (await tx.get(this.db.collection(USER_TABLES[panel]).doc(admin.id))).data();
      if (!data) continue;
      if (String(data.email).toLowerCase() !== admin.email)
        throw new InvalidOperationError("This email doesn't match the selected account.");
      const credentials = await tx.get(
        this.db
          .collection(AUTH_ACCOUNTS_TABLE)
          .where('userId', '==', admin.id)
          .where('panel', '==', panel)
          .where('providerId', '==', 'credential')
          .limit(1),
      );
      return { data, credential: credentials.docs[0]?.data() ?? null };
    }
    return null;
  }
}

export class FirestoreProposedActionRepository implements ProposedActionRepository {
  constructor(private readonly db: Firestore) {}

  private get collection() {
    return this.db.collection(PROPOSAL_COLLECTION);
  }

  async getById(proposalId: EntityId): Promise<ProposedAction | null> {
    const data = (await this.collection.doc(proposalId).get()).data();
    return data ? toProposal(data) : null;
  }

  async listByStatus(
    status: ProposalStatus | null,
    query: PaginationQuery,
  ): Promise<Page<ProposedAction>> {
    const base = (
      status === null ? this.collection : this.collection.where('status', '==', status)
    ).orderBy('createdAt');
    return paginateQuery(base, query, toProposal);
  }

  async save(proposal: ProposedAction, _tx?: TxContext | null): Promise<void> {
    await compareAndSet(this.db, this.collection, proposal, (entity) => ({ ...entity }));
  }
}

/**
 * Attempts are append-only and unversioned — they are a log, not an aggregate,
 * so `compareAndSet` does not apply.
 */
export class FirestoreVerificationAttemptRepository implements VerificationAttemptRepository {
  constructor(private readonly db: Firestore) {}

  private get collection() {
    return this.db.collection(VERIFICATION_COLLECTION);
  }

  async append(attempt: VerificationAttempt): Promise<void> {
    await this.collection.doc(attempt.id).set({ ...attempt });
  }

  async countSince(userId: EntityId, sinceEpochMs: number): Promise<number> {
    const snap = await this.collection
      .where('userId', '==', userId)
      .where('attemptedAt', '>=', sinceEpochMs)
      .count()
      .get();
    return snap.data().count;
  }

  async listForUser(userId: EntityId, limit: number): Promise<VerificationAttempt[]> {
    const snap = await this.collection
      .where('userId', '==', userId)
      .orderBy('attemptedAt', 'desc')
      .limit(limit)
      .get();
    return snap.docs.map((doc) => toAttempt(doc.data()));
  }
}

/**
 * Documents are written at upload time with only `label`/`storagePath`/
 * `uploadedAt` — `status`/`reviewedBy`/`reviewedAt`/`rejectionReason` are
 * added later, by a KYC reviewer's verify/reject call. A never-reviewed
 * document has no such fields in Firestore at all (not `null` — absent),
 * so the raw read must default them here or the response schema (which
 * requires a real `OnboardingDocumentStatus`, not `undefined`) rejects the
 * whole request with an "Internal response validation failure".
 */
function toDocuments(raw: unknown): OnboardingDocument[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.map((doc: DocumentData) => ({
    label: doc.label as string,
    storagePath: doc.storagePath as string,
    uploadedAt: doc.uploadedAt as string,
    status: (doc.status ?? 'pending') as OnboardingDocumentStatus,
    reviewedBy: (doc.reviewedBy ?? null) as string | null,
    reviewedAt: (doc.reviewedAt ?? null) as string | null,
    rejectionReason: (doc.rejectionReason ?? null) as string | null,
  }));
}

function toRequest(data: DocumentData): OnboardingRequest {
  return {
    id: data.id as string,
    userId: data.userId as string,
    status: data.status as OnboardingStatus,
    requestedType: data.requestedType as PartnerEntityType,
    plan: data.plan as OnboardingPlan,
    profile: (data.profile ?? {}) as OnboardingProfile,
    documents: toDocuments(data.documents),
    submittedAt: (data.submittedAt ?? null) as string | null,
    reviewedBy: (data.reviewedBy ?? null) as string | null,
    reviewedAt: (data.reviewedAt ?? null) as string | null,
    reviewNote: (data.reviewNote ?? null) as string | null,
    provisionedOrganizationId: (data.provisionedOrganizationId ?? null) as string | null,
    promoterAgreementAcceptances: Array.isArray(data.promoterAgreementAcceptances)
      ? data.promoterAgreementAcceptances
      : [],
    version: data.version as number,
    createdAt: data.createdAt as string,
    updatedAt: data.updatedAt as string,
  };
}

/** Better Auth stores dates in this table as Firestore Timestamps. */
function toIso(value: unknown): string {
  return value instanceof Timestamp ? value.toDate().toISOString() : String(value);
}

function toAdmin(data: DocumentData): PlatformAdmin {
  return {
    id: data.id as string,
    email: data.email as string,
    role: data.is_owner === true ? 'super' : (data.role as AdminRole),
    isActive: data.isActive === true,
    version: data.version as number,
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

function toProposal(data: DocumentData): ProposedAction {
  return {
    id: data.id as string,
    action: data.action as ProposedAction['action'],
    proposedBy: data.proposedBy as string,
    reason: data.reason as string,
    payload: (data.payload ?? {}) as Record<string, unknown>,
    status: data.status as ProposalStatus,
    resolvedBy: (data.resolvedBy ?? null) as string | null,
    resolvedAt: (data.resolvedAt ?? null) as string | null,
    resolutionReason: (data.resolutionReason ?? null) as string | null,
    version: data.version as number,
    createdAt: data.createdAt as string,
    updatedAt: data.updatedAt as string,
  };
}

function toAttempt(data: DocumentData): VerificationAttempt {
  return {
    id: data.id as string,
    userId: data.userId as string,
    documentType: data.documentType as string,
    outcome: data.outcome as VerificationAttempt['outcome'],
    provider: data.provider as string,
    attemptedAt: data.attemptedAt as number,
  };
}

const ADMIN_AUDIT_COLLECTION = 'v2_admin_audit_logs';

/** Durable admin audit trail. Append-only: an editable audit is not one. */
export class FirestoreAdminAuditRepository implements AdminAuditRepository {
  constructor(private readonly db: Firestore) {}

  private get collection() {
    return this.db.collection(ADMIN_AUDIT_COLLECTION);
  }

  async append(record: AdminAuditRecord): Promise<void> {
    // `create` rather than `set`: a repeated id must fail loudly rather than
    // overwrite the original record of what an operator did.
    await this.collection
      .doc(record.id)
      .create(Object.fromEntries(Object.entries(record).filter(([, value]) => value !== undefined)))
      .catch((error: unknown) => {
        if (isAlreadyExists(error)) return;
        throw error;
      });
  }

  /** Alias for append — used by application services. */
  async write(record: AdminAuditRecord): Promise<void> {
    return this.append(record);
  }

  async listRecent(limit: number): Promise<AdminAuditRecord[]> {
    const snap = await this.collection.orderBy('occurredAt', 'desc').limit(limit).get();
    return snap.docs.map((doc) => toAdminAudit(doc.data()));
  }

  async listForTarget(targetId: EntityId, limit: number): Promise<AdminAuditRecord[]> {
    const snap = await this.collection
      .where('targetId', '==', targetId)
      .orderBy('occurredAt', 'desc')
      .limit(limit)
      .get();
    return snap.docs.map((doc) => toAdminAudit(doc.data()));
  }

  async listPage(
    targetId: EntityId | null,
    query: PaginationQuery,
  ): Promise<Page<AdminAuditRecord>> {
    const base =
      targetId === null ? this.collection : this.collection.where('targetId', '==', targetId);
    return paginateQuery(base.orderBy('occurredAt', 'desc'), query, toAdminAudit);
  }
}

/** Firestore signals a duplicate `create` with gRPC status 6. */
function isAlreadyExists(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: number }).code === 6;
}

function toAdminAudit(data: DocumentData): AdminAuditRecord {
  return {
    id: data.id as string,
    adminId: data.adminId as string,
    adminRole: (data.adminRole ?? null) as string | null,
    action: data.action as string,
    targetType: data.targetType as string,
    targetId: data.targetId as string,
    before: (data.before ?? null) as Record<string, unknown> | null,
    after: (data.after ?? null) as Record<string, unknown> | null,
    reason: (data.reason ?? null) as string | null,
    occurredAt: data.occurredAt as number,
  };
}
