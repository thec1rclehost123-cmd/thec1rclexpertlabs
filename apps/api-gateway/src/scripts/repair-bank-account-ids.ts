/* eslint-disable no-restricted-syntax -- One-off data repair: renames Firestore documents, which no repository port can (or should) do. */
import { createHash } from 'node:crypto';

import { getApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

import { getGatewayConfig } from '../config/index.js';
import { createV2Services } from '../lib/v2-services.js';

/**
 * ─── Repair over-long bank account ids ───────────────────────────────────────
 *
 * Bank accounts used to embed the organization id in their own id. For partners
 * approved through onboarding that passes the 64-character wire limit, so every
 * read of the account failed with a 500. New accounts get short ids; this gives
 * the already-stored ones a short id too.
 *
 *   pnpm --filter api-gateway repair:bank-account-ids               # report only
 *   pnpm --filter api-gateway repair:bank-account-ids --apply       # repair
 *
 * Report-only by default. Each account moves in one transaction and only its id
 * changes. An account a payout already points to is skipped, never repointed.
 */

const MAX_ID_LENGTH = 64;

/** Same input, same id: a re-run can never create a second copy. */
function shortId(oldId: string, createdAt: string): string {
  const digest = createHash('sha256').update(oldId).digest('hex').slice(0, 32);
  return `bank-${Date.parse(createdAt)}-${digest}`;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2).filter((arg) => arg !== '--');
  const unknown = args.filter((arg) => arg !== '--apply');
  if (unknown.length > 0) throw new Error(`Unknown argument: ${unknown.join(', ')}`);
  const apply = args.includes('--apply');

  const config = getGatewayConfig();
  if (config.STORAGE_DRIVER !== 'firestore') {
    throw new Error('STORAGE_DRIVER=memory has no stored bank accounts to repair.');
  }
  createV2Services().repos(); // opens the Firestore app this script reads through
  const db = getFirestore(getApp('c1rcle-v2'));
  const accounts = db.collection('v2_bank_accounts');
  const payouts = db.collection('v2_payouts');

  const stored = await accounts.select('last4', 'isDefault').get();
  const tooLong = stored.docs.filter((doc) => doc.id.length > MAX_ID_LENGTH);
  console.info(
    `${config.FIRESTORE_PROJECT_ID}: ${stored.size} bank accounts, ${tooLong.length} with an id over ${MAX_ID_LENGTH} characters`,
  );

  for (const { ref } of tooLong) {
    const line = await db.runTransaction(async (tx) => {
      const [snap, used] = await Promise.all([
        tx.get(ref),
        tx.get(payouts.where('bankAccountId', '==', ref.id).limit(1)),
      ]);
      const data = snap.data();
      if (!data) return 'already gone';
      const label = `••${String(data.last4)}${data.isDefault === true ? ' (default)' : ''}`;
      if (!used.empty) return `${label} skipped: a payout uses it`;
      const id = shortId(ref.id, String(data.createdAt));
      if (apply) {
        tx.create(accounts.doc(id), { ...data, id });
        tx.delete(ref);
      }
      return `${label} ${apply ? 'moved to' : 'would move to'} ${id}`;
    });
    console.info(`  ${ref.id}\n    ${line}`);
  }
  if (!apply && tooLong.length > 0) console.info('Report only. Re-run with --apply to repair.');
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
