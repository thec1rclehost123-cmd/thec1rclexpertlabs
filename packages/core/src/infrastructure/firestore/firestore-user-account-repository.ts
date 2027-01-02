import { FieldValue } from 'firebase-admin/firestore';

import { USER_PANELS } from '../../domain/models/user-panel.js';

import { MAX_PAGE_SIZE, pageStart } from './pagination.js';
import { USER_TABLES } from './panel-user-tables.js';

import type { EntityId } from '../../domain/identity.js';
import type { Capability } from '../../domain/models/organization.js';
import type { PlatformUser } from '../../domain/models/platform-user.js';
import type { UserPanel } from '../../domain/models/user-panel.js';
import type {
  LookupCandidate,
  Page,
  PaginationQuery,
  UserAccountRepository,
} from '../../domain/ports/repositories.js';
import type { DocumentData, Firestore } from 'firebase-admin/firestore';

/**
 * Firestore adapter for `UserAccountRepository`, over one accounts table per
 * panel. Better Auth owns the accounts (configured in
 * `apps/api-gateway/src/plugins/auth.ts`); this maps their timestamp fields
 * (Firestore Timestamps) to epoch ms for the wire. The only fields written here
 * are a partner's `types`, which Better Auth doesn't know about, and their
 * phone number, which it never sets for partners.
 *
 * Does NOT use the shared `paginateQuery` helper: that helper maps from
 * `doc.data()` alone, but Better Auth's own Firestore adapter never writes
 * an `id` field into the document body — only the collection structure's
 * own doc id carries it. Every other repository in this codebase stores its
 * own `id` field at write time (`toDoc()` always includes it), so that gap
 * never showed up until this, the first read-only adapter over data this
 * codebase doesn't write itself.
 */
export class FirestoreUserAccountRepository implements UserAccountRepository {
  constructor(private readonly db: Firestore) {}

  private table(panel: UserPanel) {
    return this.db.collection(USER_TABLES[panel]);
  }

  /** Pages through the panels' tables one after the other, as if they were one list. */
  async listAll(query: PaginationQuery): Promise<Page<PlatformUser>> {
    const limit = Math.min(Math.max(query.limit, 1), MAX_PAGE_SIZE);
    const start = pageStart(query);
    const counts = await Promise.all(
      USER_PANELS.map(async (panel) => (await this.table(panel).count().get()).data().count),
    );
    const total = counts.reduce((sum, count) => sum + count, 0);
    const items: PlatformUser[] = [];
    let skip = start;
    for (const [index, panel] of USER_PANELS.entries()) {
      const count = counts[index] ?? 0;
      if (skip < count && items.length < limit) {
        const snap = await this.table(panel)
          .offset(skip)
          .limit(limit - items.length)
          .get();
        items.push(...snap.docs.map((doc) => toPlatformUser(doc.id, doc.data(), panel)));
      }
      skip = Math.max(0, skip - count);
    }
    const nextCursor = start + items.length < total ? String(start + items.length) : null;
    return { items, total, nextCursor };
  }

  async listLookupCandidates(limit: number): Promise<LookupCandidate[]> {
    const snaps = await Promise.all(
      USER_PANELS.map((panel) => this.table(panel).select('name', 'email').limit(limit).get()),
    );
    // Someone moved from the old single table keeps one id in every panel they use.
    const byId = new Map<string, LookupCandidate>();
    for (const doc of snaps.flatMap((snap) => snap.docs)) {
      const data = doc.data() as Partial<Pick<PlatformUser, 'name' | 'email'>>;
      const email = data.email ?? '';
      byId.set(doc.id, { id: doc.id, label: email, searchText: [data.name ?? '', email] });
    }
    return [...byId.values()].slice(0, limit);
  }

  async getById(
    userId: EntityId,
    panels: readonly UserPanel[] = USER_PANELS,
  ): Promise<PlatformUser | null> {
    for (const panel of panels) {
      const data = (await this.table(panel).doc(userId).get()).data();
      if (data) return toPlatformUser(userId, data, panel);
    }
    return null;
  }

  async getByEmail(
    email: string,
    panels: readonly UserPanel[] = USER_PANELS,
  ): Promise<PlatformUser | null> {
    for (const panel of panels) {
      const doc = (await this.table(panel).where('email', '==', email).limit(1).get()).docs[0];
      if (doc) return toPlatformUser(doc.id, doc.data(), panel);
    }
    return null;
  }

  async addPartnerTypes(userId: EntityId, types: readonly Capability[]): Promise<void> {
    const ref = this.table('partner').doc(userId);
    if (types.length === 0 || !(await ref.get()).exists) return;
    await ref.update({ types: FieldValue.arrayUnion(...types) });
  }

  /** Checked and written in one transaction, so two people can't take one number at once. */
  async claimPartnerPhone(userId: EntityId, phoneNumber: string): Promise<boolean> {
    const partners = this.table('partner');
    return this.db.runTransaction(async (tx) => {
      const account = await tx.get(partners.doc(userId));
      if (!account.exists) return true;
      const holders = await tx.get(partners.where('phoneNumber', '==', phoneNumber).limit(2));
      if (holders.docs.some((doc) => doc.id !== userId)) return false;
      if (holders.empty) tx.update(account.ref, { phoneNumber, phoneNumberVerified: true });
      return true;
    });
  }
}

function toPlatformUser(id: EntityId, data: DocumentData, panel: UserPanel): PlatformUser {
  return {
    id,
    email: data.email as string,
    name: (data.name as string | null) ?? '',
    image: (data.image as string | null) ?? null,
    emailVerified: (data.emailVerified as boolean | null) ?? false,
    role: panel,
    createdAt: toEpochMs(data.createdAt),
    updatedAt: toEpochMs(data.updatedAt),
  };
}

/** Better Auth stores Date objects → Firestore Timestamps on read. Normalizes. */
function toEpochMs(value: unknown): number {
  if (value == null) return 0;
  if (typeof value === 'number') return value;
  if (typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().getTime();
  }
  const parsed = new Date(value as string).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
}
