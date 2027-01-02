import { USER_PANELS } from '@c1rcle/core/domain';
import { firestoreClient } from '@c1rcle/core/infrastructure';
import { migratePanelUsers, USER_TABLES } from '@c1rcle/core/infrastructure/firestore';

import { getGatewayConfig } from '../config/index.js';

/**
 * Copies accounts from the old single table into one table per panel. See
 * `panel-user-migration.ts` in core for the rules.
 *
 *   Check only, changes nothing:
 *     pnpm --filter api-gateway migrate:panel-users
 *   Copy (the project name must match the configured database):
 *     pnpm --filter api-gateway migrate:panel-users --apply --project <project-id>
 */
async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const apply = args.includes('--apply');
  const config = getGatewayConfig();
  if (config.STORAGE_DRIVER !== 'firestore')
    throw new Error('Set STORAGE_DRIVER=firestore: the memory driver has no accounts to copy.');

  const project = config.FIRESTORE_PROJECT_ID;
  if (apply && args[args.indexOf('--project') + 1] !== project)
    throw new Error(`To copy accounts in "${project}", add: --project ${project}`);

  const where = config.FIRESTORE_EMULATOR_HOST ? 'local database' : 'ONLINE database';
  console.info(`${apply ? 'Copying accounts in' : 'Checking'} "${project}" (${where})\n`);
  const report = await migratePanelUsers(firestoreClient(config), { apply });

  console.info(`Accounts in the old table: ${report.users}`);
  for (const panel of USER_PANELS)
    console.info(
      `  ${USER_TABLES[panel].padEnd(14)} ${apply ? 'copied' : 'to copy'}: ${report.toCopy[panel]}, already there: ${report.alreadyCopied[panel]}`,
    );
  console.info(`People in more than one panel: ${report.inSeveralPanels}`);
  for (const [panels, count] of Object.entries(report.panelCombinations))
    console.info(`  ${panels}: ${count}`);
  console.info(`Partner accounts that get their phone number: ${report.partnerPhones}`);
  console.info(
    `Logins given a panel: ${report.loginsTagged}, extra copies: ${report.loginsCopied}`,
  );
  console.info(
    `Sessions that stay signed in: ${report.sessionsKept}, must sign in again: ${report.sessionsEnded}`,
  );
  console.info(`Problems: ${report.problems.length}`);
  for (const problem of report.problems) console.info(`  - ${problem}`);
  if (!apply) console.info('\nNothing was changed. This was only a check.');
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
