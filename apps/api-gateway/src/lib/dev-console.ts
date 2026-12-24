import { execFileSync } from 'node:child_process';
import { stripVTControlCharacters, styleText } from 'node:util';

import type { GatewayConfig } from '../config/index.js';
import type { networkInterfaces } from 'node:os';

/**
 * ─── Local terminal output ────────────────────────────────────────────────────
 * Readable startup banner and log lines for a developer's own terminal. Every
 * other run (production, CI, piped output) keeps pino's JSON, which log tooling
 * parses — see `usesDevConsole`.
 */

type NetworkInterfaces = ReturnType<typeof networkInterfaces>;
type BannerConfig = Pick<
  GatewayConfig,
  | 'APP_VERSION'
  | 'FIRESTORE_EMULATOR_HOST'
  | 'FIRESTORE_PROJECT_ID'
  | 'HOST'
  | 'NODE_ENV'
  | 'PORT'
  | 'STORAGE_DRIVER'
>;

/** `emulators.ui.port` in firebase.json. */
const LOCAL_DATABASE_VIEWER = 'http://localhost:4000/firestore';

const ALL_INTERFACES = new Set(['0.0.0.0', '::']);
/** VM, container and VPN adapters: other devices on the Wi-Fi can't reach these. */
const VIRTUAL_INTERFACE = /^(bridge|vmnet|vboxnet|docker|br-|veth|utun|tun|tap|awdl|llw)/;

const LEVELS: Record<number, { icon: string; color: 'blue' | 'green' | 'yellow' | 'red' }> = {
  20: { icon: '🔵', color: 'blue' },
  30: { icon: '🟢', color: 'green' },
  40: { icon: '🟡', color: 'yellow' },
  50: { icon: '🔴', color: 'red' },
  60: { icon: '💥', color: 'red' },
};

/** Boot chatter the banner already covers. */
const COVERED_BY_BANNER =
  /^(Server listening at |api-gateway listening$|V2 .+ plugin initialized$)/;

export function usesDevConsole(
  config: Pick<GatewayConfig, 'NODE_ENV'>,
  isTTY: boolean | undefined,
): boolean {
  return config.NODE_ENV === 'development' && isTTY === true;
}

/** Addresses another device on the same network can open. */
export function networkUrls(
  config: Pick<GatewayConfig, 'HOST' | 'PORT'>,
  interfaces: NetworkInterfaces,
): string[] {
  return Object.entries(interfaces)
    .filter(([name]) => !VIRTUAL_INTERFACE.test(name))
    .flatMap(([, addresses]) => addresses ?? [])
    .filter(({ family, internal }) => family === 'IPv4' && !internal)
    .filter(({ address }) => ALL_INTERFACES.has(config.HOST) || address === config.HOST)
    .map(({ address }) => `http://${address}:${config.PORT}`);
}

/** Every address a browser can open this gateway at, as an `Origin` header value. */
export function gatewayOrigins(
  config: Pick<GatewayConfig, 'HOST' | 'NODE_ENV' | 'PORT' | 'PUBLIC_API_URL'>,
  interfaces: NetworkInterfaces,
): string[] {
  const published = new URL(config.PUBLIC_API_URL).origin;
  if (config.NODE_ENV === 'production') return [published];
  return [
    published,
    `http://localhost:${config.PORT}`,
    `http://127.0.0.1:${config.PORT}`,
    ...networkUrls(config, interfaces),
  ];
}

const link = (url: string) => styleText(['cyan', 'underline'], url);

/** One labelled row; extra values line up under the first. */
const row = (icon: string, label: string, ...values: string[]) =>
  `  ${icon} ${styleText('bold', label.padEnd(10))} ${values.join(`\n${' '.repeat(16)}`)}`;

export function renderDevStarting(): string {
  return `\n  🚀 Starting ${styleText(['bold', 'magenta'], 'C1RCLE API')}…\n`;
}

function databaseRows(config: BannerConfig): string[] {
  if (config.STORAGE_DRIVER !== 'firestore') {
    return [row('🧪', 'Database', 'In-memory (data is cleared on restart)')];
  }
  const project = config.FIRESTORE_PROJECT_ID;
  if (config.FIRESTORE_EMULATOR_HOST) {
    return [
      row('💻', 'Database', `Local · ${project} ${styleText('green', '(only on this computer)')}`),
      row('🔎', 'View data', link(LOCAL_DATABASE_VIEWER)),
    ];
  }
  return [
    row(
      '🔥',
      'Database',
      `Firestore · ${project} ${styleText('yellow', '(changes are saved to this project)')}`,
    ),
    row(
      '🔎',
      'View data',
      link(`https://console.firebase.google.com/project/${project}/firestore`),
    ),
  ];
}

export function renderDevBanner(
  config: BannerConfig,
  interfaces: NetworkInterfaces,
  docsEnabled: boolean,
  readyInSeconds: number,
): string {
  const local = `http://localhost:${config.PORT}`;
  const network = networkUrls(config, interfaces);

  return [
    '',
    `  🎉 ${styleText(['bold', 'magenta'], 'C1RCLE API')} ${styleText('dim', `v${config.APP_VERSION}`)} ${styleText('green', `is ready in ${readyInSeconds.toFixed(1)}s`)}`,
    '',
    row('🏠', 'Local', link(local)),
    network.length > 0
      ? row(
          '📡',
          'Network',
          ...network.map(link),
          styleText('dim', 'for a phone or computer on the same network'),
        )
      : row('📡', 'Network', styleText('dim', 'not available')),
    ...(docsEnabled ? [row('📚', 'API docs', link(`${local}/docs`))] : []),
    '',
    row('🌱', 'Mode', config.NODE_ENV),
    ...databaseRows(config),
    '',
    `  ${styleText('dim', 'Press Ctrl+C to stop')}`,
    '',
    '',
  ].join('\n');
}

export interface PortOwner {
  command: string;
  /** Everything started by one terminal command, e.g. `pnpm dev` and its children. */
  processGroup: number;
}

/** What is already listening on `port`; `null` when that can't be read (e.g. no `lsof`). */
export function findPortOwner(port: number): PortOwner | null {
  const run = (file: string, args: string[]) =>
    execFileSync(file, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  try {
    const pid = run('lsof', ['-tnP', `-iTCP:${port}`, '-sTCP:LISTEN']).split('\n')[0];
    if (!pid) return null;
    const [, processGroup, command] =
      /^\s*(\d+)\s+(.+)$/.exec(run('ps', ['-o', 'pgid=,comm=', '-p', pid])) ?? [];
    if (!processGroup || !command) return null;
    return { command: command.split('/').at(-1) ?? command, processGroup: Number(processGroup) };
  } catch {
    return null;
  }
}

/**
 * Replaces the `EADDRINUSE` stack trace. The command stops the whole process
 * group, like Ctrl+C in its terminal: stopping only the listener would leave
 * its file watcher running, and that starts the server again on the next save.
 */
export function renderPortInUse(port: number, owner: PortOwner | null): string {
  return [
    '',
    `  🔴 ${styleText(['bold', 'red'], `Port ${port} is already in use`)}${owner ? ` ${styleText('dim', `by "${owner.command}"`)}` : ''}`,
    '',
    '  💡 The API is probably running in another terminal.',
    '     1. Press Ctrl+C in that terminal.',
    ...(owner
      ? [`        Can't find it? Run: ${styleText('cyan', `kill -INT -- -${owner.processGroup}`)}`]
      : []),
    '     2. Press Ctrl+C here, then run your command again.',
    '',
    '',
  ].join('\n');
}

/** Turns one pino JSON line into a readable one; `null` means don't print it. */
export function formatDevLogLine(line: string): string | null {
  let entry: Record<string, unknown>;
  try {
    entry = JSON.parse(line) as Record<string, unknown>;
  } catch {
    return line;
  }
  const { level, time, pid: _pid, hostname: _hostname, msg, hint, err, ...fields } = entry;
  const message = typeof msg === 'string' ? stripVTControlCharacters(msg) : '';
  if (level === 30 && COVERED_BY_BANNER.test(message)) return null;

  const { icon, color } = LEVELS[Number(level)] ?? { icon: '⚪', color: 'blue' };
  const clock = new Date(Number(time)).toLocaleTimeString('en-GB');
  const details = Object.entries(fields)
    .map(([key, value]) => `${key}=${typeof value === 'number' ? value : JSON.stringify(value)}`)
    .join(' ');
  const lines = [
    `  ${icon} ${styleText('dim', clock)} ${styleText(color, readable(message))}${details ? ` ${styleText('dim', details)}` : ''}`,
  ];
  if (typeof hint === 'string') lines.push(`     💡 ${stripVTControlCharacters(hint)}`);
  if (err !== undefined) lines.push(indent(errorText(err)));
  return `${lines.join('\n')}\n`;
}

/** Pino destination that writes `formatDevLogLine` output. */
export function createDevLogStream(output: { write(text: string): unknown }) {
  return {
    write(line: string): void {
      const text = formatDevLogLine(line);
      if (text !== null) output.write(text);
    },
  };
}

/** `payments_not_configured` → `Payments not configured`; sentences pass through. */
function readable(message: string): string {
  if (!/^[a-z0-9]+(_[a-z0-9]+)+$/.test(message)) return message;
  const words = message.replaceAll('_', ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function errorText(err: unknown): string {
  const stack = (err as { stack?: unknown } | null)?.stack;
  return typeof stack === 'string' ? stripVTControlCharacters(stack) : JSON.stringify(err);
}

function indent(text: string): string {
  return text.replaceAll(/^/gm, '     ');
}
