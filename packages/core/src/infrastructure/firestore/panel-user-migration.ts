import { organizationTypes } from '../../domain/models/organization.js';
import { USER_PANELS } from '../../domain/models/user-panel.js';

import { AUTH_ACCOUNTS_TABLE, AUTH_SESSIONS_TABLE, USER_TABLES } from './panel-user-tables.js';

import type { OrganizationMember, OrganizationRole } from '../../domain/models/organization.js';
import type { UserPanel } from '../../domain/models/user-panel.js';
import type { DocumentData, DocumentReference, Firestore } from 'firebase-admin/firestore';

/**
 * ─── Moving accounts to one table per panel ──────────────────────────────────
 * Copies the old single table (`v2_auth_users`) and the old admin records
 * (`v2_admins`) into `guest_users`, `partner_users`, `scanner_users` and
 * `admin_users`. Neither old table is changed or deleted.
 *
 * People keep their id, so orders, tickets and workspaces still point at them.
 * Someone who used several panels with one account gets a row, and a copy of
 * their password login, in each.
 *
 * A partner's verified phone number comes from their profile. One number can be
 * on one partner account, so whoever verified it first keeps it.
 *
 * Safe to run again: rows that already exist are left alone.
 */
const OLD_USERS_TABLE = 'v2_auth_users';
const OLD_ADMINS_TABLE = 'v2_admins';
const WRITES_PER_BATCH = 400;

type PanelCounts = Record<UserPanel, number>;

export interface PanelUserMigrationReport {
  /** Accounts in the old table. */
  users: number;
  /** Rows to create (or created) in each new table. */
  toCopy: PanelCounts;
  /** Rows that were already there. */
  alreadyCopied: PanelCounts;
  /** People who get a row in more than one panel. */
  inSeveralPanels: number;
  /** How many of them use each combination, e.g. `guest + admin`. */
  panelCombinations: Record<string, number>;
  /** Partner accounts that get their verified phone number. */
  partnerPhones: number;
  /** Password, Google and Apple logins that are given a panel, and extra copies made. */
  loginsTagged: number;
  loginsCopied: number;
  /** Sessions that stay signed in, and those that must sign in again. */
  sessionsKept: number;
  sessionsEnded: number;
  /** Accounts that were skipped, and why. Ids only, never emails. */
  problems: string[];
}

export interface PanelFacts {
  role: unknown;
  isAdmin: boolean;
  /** Roles in every workspace they belong to or have been invited to. */
  staffRoles: readonly OrganizationRole[];
  hasPartnerApplication: boolean;
  /** Has orders or tickets, or signs in with Google or Apple (a guest-only method). */
  usesGuestPanel: boolean;
}

const isDoorRole = (role: OrganizationRole) => role === 'door_supervisor' || role === 'gate_staff';

/** Which panels an old account was used for. Always at least one. */
export function panelsForOldAccount(facts: PanelFacts): UserPanel[] {
  const panels: UserPanel[] = [];
  if (facts.role === 'guest' || facts.usesGuestPanel) panels.push('guest');
  const isStaff = facts.staffRoles.length > 0;
  if (isStaff && facts.staffRoles.every(isDoorRole) && !facts.hasPartnerApplication) {
    panels.push('scanner');
  } else if (
    isStaff ||
    facts.hasPartnerApplication ||
    (facts.role === 'partner' && !facts.isAdmin)
  ) {
    // An admin who only signed up as a partner to get an account isn't one.
    panels.push('partner');
  }
  if (facts.isAdmin) panels.push('admin');
  return panels.length > 0 ? panels : ['guest'];
}

const noCounts = (): PanelCounts => ({ guest: 0, partner: 0, scanner: 0, admin: 0 });
const lowerEmail = (data: DocumentData | undefined) => String(data?.email ?? '').toLowerCase();

export async function migratePanelUsers(
  db: Firestore,
  options: { apply: boolean },
): Promise<PanelUserMigrationReport> {
  const [oldUsers, oldAdmins, organizations, invitations, applications, logins, sessions, phones] =
    await Promise.all([
      db.collection(OLD_USERS_TABLE).get(),
      db.collection(OLD_ADMINS_TABLE).get(),
      db.collection('v2_organizations').select('members').get(),
      db.collection('v2_organization_invitations').where('status', '==', 'pending').get(),
      db.collection('v2_onboarding_requests').select('userId').get(),
      db.collection(AUTH_ACCOUNTS_TABLE).get(),
      db.collection(AUTH_SESSIONS_TABLE).select('userId', 'panel').get(),
      db.collection('v2_guest_profiles').select('phoneNumber', 'phoneVerifiedAt').get(),
    ]);
  const report: PanelUserMigrationReport = {
    users: oldUsers.size,
    toCopy: noCounts(),
    alreadyCopied: noCounts(),
    inSeveralPanels: 0,
    panelCombinations: {},
    partnerPhones: 0,
    loginsTagged: 0,
    loginsCopied: 0,
    sessionsKept: 0,
    sessionsEnded: 0,
    problems: [],
  };

  // Who is already in the new tables: id and email.
  const existingIds = {} as Record<UserPanel, Set<string>>;
  const emailOwner = {} as Record<UserPanel, Map<string, string>>;
  await Promise.all(
    USER_PANELS.map(async (panel) => {
      const snap = await db.collection(USER_TABLES[panel]).select('email').get();
      existingIds[panel] = new Set(snap.docs.map((doc) => doc.id));
      emailOwner[panel] = new Map(snap.docs.map((doc) => [lowerEmail(doc.data()), doc.id]));
    }),
  );

  const verifiedPhones = new Map<string, { number: string; at: string }>();
  for (const doc of phones.docs) {
    const number: unknown = doc.get('phoneNumber');
    const at: unknown = doc.get('phoneVerifiedAt');
    if (typeof number === 'string' && typeof at === 'string')
      verifiedPhones.set(doc.id, { number, at });
  }
  const phoneOwner = new Map<string, string>();
  for (const doc of (await db.collection(USER_TABLES.partner).select('phoneNumber').get()).docs) {
    const number: unknown = doc.get('phoneNumber');
    if (typeof number === 'string') phoneOwner.set(number, doc.id);
  }
  const verifiedAt = (id: string) => verifiedPhones.get(id)?.at ?? '';
  const oldestPhoneFirst = [...oldUsers.docs].sort((a, b) =>
    verifiedAt(a.id).localeCompare(verifiedAt(b.id)),
  );

  const admins = new Map(oldAdmins.docs.map((doc) => [doc.id, doc.data()]));
  const applicants = new Set(applications.docs.map((doc) => String(doc.get('userId'))));
  const invitedRoles = new Map<string, OrganizationRole[]>();
  for (const doc of invitations.docs) {
    const email = lowerEmail(doc.data());
    const role = doc.get('role') as OrganizationRole;
    invitedRoles.set(email, [...(invitedRoles.get(email) ?? []), role]);
  }
  const memberships = new Map<string, { role: OrganizationRole; types: readonly string[] }[]>();
  for (const doc of organizations.docs) {
    const members = (doc.get('members') ?? []) as OrganizationMember[];
    const types = organizationTypes({ members });
    for (const { userId, role } of members)
      memberships.set(userId, [...(memberships.get(userId) ?? []), { role, types }]);
  }
  const socialUsers = new Set(
    logins.docs
      .filter((doc) => doc.get('providerId') !== 'credential')
      .map((doc) => String(doc.get('userId'))),
  );

  const writes: ((batch: FirebaseFirestore.WriteBatch) => void)[] = [];
  const create = (ref: DocumentReference, data: DocumentData) =>
    writes.push((batch) => void batch.create(ref, data));
  const panelsOf = new Map<string, UserPanel[]>();

  for (const doc of oldestPhoneFirst) {
    const { role, phoneNumber, phoneNumberVerified, ...login } = doc.data() as Record<
      string,
      unknown
    >;
    const workspaces = memberships.get(doc.id) ?? [];
    const panels = panelsForOldAccount({
      role,
      isAdmin: admins.has(doc.id),
      staffRoles: [
        ...workspaces.map((workspace) => workspace.role),
        ...(invitedRoles.get(lowerEmail(login)) ?? []),
      ],
      hasPartnerApplication: applicants.has(doc.id),
      usesGuestPanel:
        socialUsers.has(doc.id) || (role !== 'guest' && (await hasGuestActivity(db, doc.id))),
    });
    panelsOf.set(doc.id, panels);
    if (panels.length > 1) {
      const combination = panels.join(' + ');
      report.inSeveralPanels += 1;
      report.panelCombinations[combination] = (report.panelCombinations[combination] ?? 0) + 1;
    }

    for (const panel of panels) {
      if (existingIds[panel].has(doc.id)) {
        report.alreadyCopied[panel] += 1;
        continue;
      }
      const owner = emailOwner[panel].get(lowerEmail(login));
      if (owner !== undefined) {
        report.problems.push(
          `${doc.id}: not copied to ${USER_TABLES[panel]}, its email is already used there by ${owner}`,
        );
        continue;
      }
      emailOwner[panel].set(lowerEmail(login), doc.id);
      report.toCopy[panel] += 1;
      let partnerPhone = panel === 'partner' ? verifiedPhones.get(doc.id)?.number : undefined;
      const phoneHolder = partnerPhone && phoneOwner.get(partnerPhone);
      if (phoneHolder) {
        report.problems.push(
          `${doc.id}: copied to ${USER_TABLES.partner} without its phone number, which ${phoneHolder} already has`,
        );
        partnerPhone = undefined;
      }
      if (partnerPhone) {
        phoneOwner.set(partnerPhone, doc.id);
        report.partnerPhones += 1;
      }
      create(db.collection(USER_TABLES[panel]).doc(doc.id), {
        ...login,
        ...(panel === 'guest' && phoneNumber !== undefined
          ? { phoneNumber, phoneNumberVerified: phoneNumberVerified === true }
          : {}),
        ...(panel === 'partner'
          ? { types: [...new Set(workspaces.flatMap((workspace) => workspace.types))] }
          : {}),
        ...(partnerPhone ? { phoneNumber: partnerPhone, phoneNumberVerified: true } : {}),
        ...(panel === 'admin' ? adminColumns(doc.id, admins.get(doc.id)) : {}),
      });
    }
  }
  for (const id of admins.keys())
    if (!panelsOf.has(id))
      report.problems.push(`${id}: admin record without an account, not copied`);

  const loginIds = new Set(logins.docs.map((doc) => doc.id));
  for (const doc of logins.docs) {
    const panels = panelsOf.get(String(doc.get('userId')));
    if (!panels || doc.get('panel') !== undefined) continue;
    const isPassword = doc.get('providerId') === 'credential';
    const [first = 'guest', ...others] = isPassword ? panels : (['guest'] as const);
    for (const panel of others) {
      const copyId = `${doc.id}-${panel}`;
      if (loginIds.has(copyId)) continue;
      report.loginsCopied += 1;
      create(db.collection(AUTH_ACCOUNTS_TABLE).doc(copyId), { ...doc.data(), panel });
    }
    // Last: a login with a panel counts as done if this is run again.
    report.loginsTagged += 1;
    writes.push((batch) => void batch.update(doc.ref, { panel: first }));
  }

  for (const doc of sessions.docs) {
    if (doc.get('panel') !== undefined) continue;
    const panels = panelsOf.get(String(doc.get('userId')));
    // Nothing says which panel a shared account's old session was opened in.
    if (panels?.length !== 1) {
      report.sessionsEnded += 1;
      continue;
    }
    report.sessionsKept += 1;
    writes.push((batch) => void batch.update(doc.ref, { panel: panels[0] }));
  }

  if (options.apply) {
    for (let start = 0; start < writes.length; start += WRITES_PER_BATCH) {
      const batch = db.batch();
      for (const write of writes.slice(start, start + WRITES_PER_BATCH)) write(batch);
      await batch.commit();
    }
  }
  return report;
}

async function hasGuestActivity(db: Firestore, userId: string): Promise<boolean> {
  const found = await Promise.all([
    db.collection('v2_orders').where('userId', '==', userId).limit(1).get(),
    db.collection('v2_entitlements').where('userId', '==', userId).limit(1).get(),
    db.collection('v2_entitlements').where('currentHolderUserId', '==', userId).limit(1).get(),
  ]);
  return found.some((snap) => !snap.empty);
}

function adminColumns(id: string, admin: DocumentData | undefined): DocumentData {
  const isOwner = admin?.role === 'super';
  return {
    id,
    is_owner: isOwner,
    role: isOwner ? 'admin' : ((admin?.role as string | undefined) ?? 'support'),
    isActive: admin?.isActive === true,
    version: (admin?.version as number | undefined) ?? 1,
  };
}
