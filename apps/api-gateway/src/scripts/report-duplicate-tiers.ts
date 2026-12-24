/* eslint-disable no-restricted-syntax -- Read-only data report across events, which no repository port offers. */
import { ticketTierNameKey } from '@c1rcle/core/domain';
import { getApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

import { getGatewayConfig } from '../config/index.js';
import { createV2Services } from '../lib/v2-services.js';

/**
 * ─── Events that already have duplicate ticket tier names ────────────────────
 *
 * New duplicates are rejected, but existing ones are kept because they may have
 * orders. This lists them so someone can decide what to do. It never writes.
 *
 *   pnpm --filter api-gateway report:duplicate-tiers
 *
 * Reads every ticket tier once, plus the event and orders of each affected event.
 */

interface TierRow {
  id: string;
  eventId: string;
  name: string;
  quantity?: number;
  priceInPaise?: number;
  status?: string;
}

async function main(): Promise<void> {
  const config = getGatewayConfig();
  if (config.STORAGE_DRIVER !== 'firestore') {
    throw new Error('STORAGE_DRIVER=memory has no stored ticket tiers to report on.');
  }
  createV2Services().repos(); // opens the Firestore app this script reads through
  const db = getFirestore(getApp('c1rcle-v2'));

  const snap = await db
    .collection('v2_event_catalog_tiers')
    .select('id', 'eventId', 'name', 'quantity', 'priceInPaise', 'status')
    .get();
  const groups = new Map<string, TierRow[]>();
  for (const doc of snap.docs) {
    const tier = doc.data() as TierRow;
    const key = `${tier.eventId}\n${ticketTierNameKey(tier.name)}`;
    groups.set(key, [...(groups.get(key) ?? []), tier]);
  }
  const duplicates = [...groups.values()].filter((tiers) => tiers.length > 1).flat();
  const eventIds = [...new Set(duplicates.map((tier) => tier.eventId))];
  console.info(
    `${config.FIRESTORE_PROJECT_ID}: ${snap.size} ticket tiers checked, ${eventIds.length} events with duplicate names`,
  );

  for (const eventId of eventIds) {
    const [event, orders] = await Promise.all([
      db.collection('v2_events').doc(eventId).get(),
      db.collection('v2_orders').where('eventId', '==', eventId).select('lines').get(),
    ]);
    const data = event.data();
    console.info(
      `\n${String(data?.title ?? '(event not found)')} [${String(data?.status ?? '-')}] starts ${String(data?.startAt ?? '-')}`,
    );
    console.info(`  event ${eventId}, organization ${String(data?.organizationId ?? '-')}`);
    for (const tier of duplicates.filter((row) => row.eventId === eventId)) {
      const orderCount = orders.docs.filter((doc) =>
        ((doc.data().lines ?? []) as { tierId?: string }[]).some((line) => line.tierId === tier.id),
      ).length;
      console.info(
        `  - "${tier.name}" ₹${(tier.priceInPaise ?? 0) / 100}, quantity ${tier.quantity ?? 0}, ${tier.status ?? '-'}, ${orderCount} orders (tier ${tier.id})`,
      );
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
