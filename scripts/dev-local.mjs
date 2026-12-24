/* eslint-disable no-restricted-syntax -- Launcher outside the app: it passes the environment on to child processes. */
/**
 * ─── Local development without the cloud database ────────────────────────────
 * `pnpm dev:local` runs the API against a Firestore emulator on this computer,
 * so it needs no cloud quota and can't change shared data. `pnpm dev` is
 * unchanged and still uses the project in `.env.development`.
 *
 * The first run creates the dev panel accounts (`seed:dev-panels`). Data is
 * saved to `.temp/local-db` on Ctrl+C and loaded on the next run; delete that
 * folder and `.temp/local-db.seeded` to start fresh.
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, openSync, writeFileSync } from 'node:fs';
import { connect } from 'node:net';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DATA = join(ROOT, '.temp/local-db');
const SEEDED = `${DATA}.seeded`;
const LOG = `${DATA}.log`;
const PROJECT = 'demo-c1rcle'; // `demo-` projects can never reach the cloud
const FIRESTORE_PORT = 8081; // both ports come from firebase.json
const AUTH_PORT = 9099;
const API_PORT = Number(process.env.PORT ?? 8080);
const MIN_JAVA = 21;

const isOpen = (port) =>
  new Promise((resolve) => {
    const socket = connect({ port, host: '127.0.0.1' });
    const done = (open) => {
      socket.destroy();
      resolve(open);
    };
    socket.once('connect', () => done(true));
    socket.once('error', () => done(false));
  });

/** The emulator needs a recent Java; the default one on a Mac is often older. */
function findJavaHome() {
  const homes = [
    process.env.JAVA_HOME,
    ...[21, 23, 24, 25].map(
      (version) => `/opt/homebrew/opt/openjdk@${version}/libexec/openjdk.jdk/Contents/Home`,
    ),
    '/opt/homebrew/opt/openjdk/libexec/openjdk.jdk/Contents/Home',
  ].filter(Boolean);
  const major = (command) => {
    const { stderr } = spawnSync(command, ['-version'], { encoding: 'utf8' });
    return Number(/version "(\d+)/.exec(stderr ?? '')?.[1] ?? 0);
  };
  const home = homes.find((path) => major(join(path, 'bin/java')) >= MIN_JAVA);
  if (home) return home;
  if (major('java') >= MIN_JAVA) return null;
  throw new Error(`Java ${MIN_JAVA} or newer is needed. Install it with: brew install openjdk@21`);
}

const exited = (child) =>
  new Promise((resolve) => {
    child.once('exit', (code) => resolve(code ?? 1));
    child.once('error', () => resolve(1));
  });

async function main() {
  for (const port of [API_PORT, FIRESTORE_PORT, AUTH_PORT]) {
    if (await isOpen(port)) {
      throw new Error(
        `Port ${port} is already in use.\n` +
          '💡 The API or local database is probably running in another terminal.\n' +
          '   Press Ctrl+C in that terminal, then run this command again.\n' +
          `   To see what is using the port: lsof -nP -iTCP:${port} -sTCP:LISTEN`,
      );
    }
  }
  const javaHome = findJavaHome();
  mkdirSync(join(ROOT, '.temp'), { recursive: true });

  console.info('🗄️  Starting the local database…');
  const log = openSync(LOG, 'w');
  const emulator = spawn(
    'firebase',
    [
      ...['emulators:start', '--only', 'firestore,auth', '--project', PROJECT],
      ...(existsSync(DATA) ? ['--import', DATA] : []),
      ...['--export-on-exit', DATA],
    ],
    {
      cwd: ROOT,
      // Its own process group: Ctrl+C reaches the API first, then we stop this
      // cleanly so it has time to save the data.
      detached: true,
      stdio: ['ignore', log, log],
      env: javaHome
        ? { ...process.env, JAVA_HOME: javaHome, PATH: `${javaHome}/bin:${process.env.PATH}` }
        : process.env,
    },
  );
  let running = true;
  const emulatorExit = exited(emulator).then(() => (running = false));
  let child = null;
  let stopping = false;
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => {
      stopping = true;
      if (signal === 'SIGTERM') child?.kill(signal);
    });
  }

  const run = (args) => {
    child = spawn('pnpm', args, {
      cwd: ROOT,
      stdio: 'inherit',
      env: {
        ...process.env,
        STORAGE_DRIVER: 'firestore',
        FIRESTORE_PROJECT_ID: PROJECT,
        FIRESTORE_EMULATOR_HOST: `127.0.0.1:${FIRESTORE_PORT}`,
        FIREBASE_AUTH_EMULATOR_HOST: `127.0.0.1:${AUTH_PORT}`,
      },
    });
    return exited(child);
  };

  let code = 0;
  try {
    const deadline = Date.now() + 90_000; // the first run downloads the emulator
    while (!((await isOpen(FIRESTORE_PORT)) && (await isOpen(AUTH_PORT)))) {
      if (!running || Date.now() > deadline) {
        throw new Error(`The local database did not start. See ${LOG}`);
      }
      if (stopping) return 130;
      await new Promise((resolve) => setTimeout(resolve, 300));
    }
    if (!existsSync(SEEDED)) {
      console.info('🌱 First run: creating the dev accounts (about a minute)…');
      code = await run(['--silent', 'seed:dev-panels']);
      if (code !== 0) return code;
      writeFileSync(SEEDED, '');
    }
    if (!stopping) code = await run(['dev']);
  } finally {
    if (running) {
      console.info('\n💾 Saving the local database…');
      emulator.kill('SIGINT');
      await emulatorExit;
    }
  }
  return stopping ? 0 : code;
}

main()
  .then((code) => process.exit(code))
  .catch((error) => {
    console.error(`❌ ${error.message}`);
    process.exit(1);
  });
