import { STAFF_PANELS } from '../../domain/models/user-panel.js';

import { FirestoreUserAccountRepository } from './firestore-user-account-repository.js';

import type { EntityId } from '../../domain/identity.js';
import type { UserPanel } from '../../domain/models/user-panel.js';
import type { UserDirectoryPort } from '../../domain/ports/user-directory.js';
import type { Firestore } from 'firebase-admin/firestore';

/**
 * ─── Firestore-backed user directory ─────────────────────────────────────────
 * Looks up accounts in Better Auth's own tables (one per panel, see
 * `apps/api-gateway/src/plugins/auth.ts`). There is no separate "user"
 * aggregate in `packages/core`; Better Auth owns this data. Partner accounts
 * come first here: this directory serves organizations and their staff.
 */
export class FirestoreUserDirectory implements UserDirectoryPort {
  readonly name = 'firestore-auth-users';
  private readonly users: FirestoreUserAccountRepository;

  constructor(db: Firestore) {
    this.users = new FirestoreUserAccountRepository(db);
  }

  async getEmailById(userId: EntityId): Promise<string | null> {
    const user = await this.users.getById(userId, ['partner', 'scanner', 'guest', 'admin']);
    // An account without an email reads as an empty string.
    return user === null || user.email === '' ? null : user.email;
  }

  async findUserIdByEmail(
    email: string,
    panels: readonly UserPanel[] = STAFF_PANELS,
  ): Promise<string | null> {
    const exact = email.trim();
    const normalized = exact.toLowerCase();
    const user =
      (await this.users.getByEmail(normalized, panels)) ??
      (exact === normalized ? null : await this.users.getByEmail(exact, panels));
    return user?.id ?? null;
  }
}
