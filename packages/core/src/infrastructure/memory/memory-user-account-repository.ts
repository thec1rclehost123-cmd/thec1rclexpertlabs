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

/** Offset-style slice helper matching the shared memory pagination scheme. */
function serializeSlice<TItem>(all: TItem[], query: PaginationQuery): Page<TItem> {
  const limit = Math.min(Math.max(query.limit, 1), 1000);
  const start = query.offset ?? (query.cursor ? Number.parseInt(query.cursor, 10) || 0 : 0);
  const items = all.slice(start, start + limit);
  const nextCursor = start + limit < all.length ? String(start + limit) : null;
  return { items, total: all.length, nextCursor };
}

/**
 * In-memory adapter for `UserAccountRepository`. READ-ONLY default (empty
 * seed); tests seed accounts via `save(...)` before hitting the admin routes.
 */
export class MemoryUserAccountRepository implements UserAccountRepository {
  users = new Map<EntityId, PlatformUser>();
  partnerTypes = new Map<EntityId, Set<Capability>>();
  partnerPhones = new Map<EntityId, string>();

  save(user: PlatformUser): void {
    this.users.set(user.id, user);
  }

  async listAll(query: PaginationQuery): Promise<Page<PlatformUser>> {
    return serializeSlice([...this.users.values()], query);
  }

  async listLookupCandidates(limit: number): Promise<LookupCandidate[]> {
    return [...this.users.values()].slice(0, limit).map((user) => ({
      id: user.id,
      label: user.email,
      searchText: [user.name, user.email],
    }));
  }

  async getById(userId: EntityId, panels?: readonly UserPanel[]): Promise<PlatformUser | null> {
    const user = this.users.get(userId);
    return user && inPanels(user, panels) ? user : null;
  }

  async getByEmail(email: string, panels?: readonly UserPanel[]): Promise<PlatformUser | null> {
    const matches = [...this.users.values()].filter((user) => user.email === email);
    if (!panels) return matches[0] ?? null;
    for (const panel of panels) {
      const user = matches.find((match) => inPanels(match, [panel]));
      if (user) return user;
    }
    return null;
  }

  async addPartnerTypes(userId: EntityId, types: readonly Capability[]): Promise<void> {
    if (!(await this.getById(userId, ['partner']))) return;
    this.partnerTypes.set(userId, new Set([...(this.partnerTypes.get(userId) ?? []), ...types]));
  }

  async claimPartnerPhone(userId: EntityId, phoneNumber: string): Promise<boolean> {
    if (!(await this.getById(userId, ['partner']))) return true;
    for (const [holder, number] of this.partnerPhones)
      if (number === phoneNumber && holder !== userId) return false;
    this.partnerPhones.set(userId, phoneNumber);
    return true;
  }
}

/** An account seeded without a role belongs to any panel. */
function inPanels(user: PlatformUser, panels?: readonly UserPanel[]): boolean {
  return !panels || user.role === null || (panels as readonly string[]).includes(user.role);
}
