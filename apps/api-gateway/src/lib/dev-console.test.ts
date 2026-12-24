import { createServer } from 'node:net';
import { stripVTControlCharacters } from 'node:util';

import { describe, expect, it, vi } from 'vitest';

import {
  createDevLogStream,
  findPortOwner,
  formatDevLogLine,
  networkUrls,
  renderDevBanner,
  renderPortInUse,
  usesDevConsole,
} from './dev-console.js';

const address = (ip: string, internal = false) => ({
  address: ip,
  netmask: '255.255.255.0',
  family: 'IPv4' as const,
  mac: '00:00:00:00:00:00',
  internal,
  cidr: `${ip}/24`,
});

const interfaces = {
  lo0: [address('127.0.0.1', true)],
  en0: [address('192.168.1.5')],
  bridge100: [address('192.168.64.1')],
};

const config = {
  APP_VERSION: '0.1.0',
  FIRESTORE_PROJECT_ID: 'test-project',
  HOST: '0.0.0.0',
  NODE_ENV: 'development' as const,
  PORT: 8080,
  STORAGE_DRIVER: 'memory' as const,
};

const format = (entry: object) =>
  stripVTControlCharacters(formatDevLogLine(JSON.stringify({ time: 0, ...entry })) ?? '');

describe('usesDevConsole', () => {
  it('is on only for development in a real terminal', () => {
    expect(usesDevConsole({ NODE_ENV: 'development' }, true)).toBe(true);
    expect(usesDevConsole({ NODE_ENV: 'development' }, undefined)).toBe(false);
    expect(usesDevConsole({ NODE_ENV: 'production' }, true)).toBe(false);
  });
});

describe('networkUrls', () => {
  it('lists only addresses other devices can reach', () => {
    expect(networkUrls(config, interfaces)).toEqual(['http://192.168.1.5:8080']);
  });

  it('lists nothing when the server is bound to this machine only', () => {
    expect(networkUrls({ ...config, HOST: '127.0.0.1' }, interfaces)).toEqual([]);
  });
});

describe('renderDevBanner', () => {
  it('shows the links and warns when writes reach Firestore', () => {
    const memory = stripVTControlCharacters(renderDevBanner(config, interfaces, true, 1.234));
    expect(memory).toContain('is ready in 1.2s');
    expect(memory).toContain('http://localhost:8080/docs');
    expect(memory).toContain('http://192.168.1.5:8080');
    expect(memory).toContain('In-memory');

    const firestore = stripVTControlCharacters(
      renderDevBanner({ ...config, STORAGE_DRIVER: 'firestore' }, interfaces, false, 1),
    );
    expect(firestore).toContain('Firestore · test-project (changes are saved to this project)');
    expect(firestore).toContain('console.firebase.google.com/project/test-project/firestore');
    expect(firestore).not.toContain('/docs');
  });

  it('says the local database stays on this computer', () => {
    const local = stripVTControlCharacters(
      renderDevBanner(
        { ...config, STORAGE_DRIVER: 'firestore', FIRESTORE_EMULATOR_HOST: '127.0.0.1:8081' },
        interfaces,
        true,
        1,
      ),
    );
    expect(local).toContain('Local · test-project (only on this computer)');
    expect(local).toContain('http://localhost:4000/firestore');
    expect(local).not.toContain('changes are saved to this project');
    expect(local).not.toContain('console.firebase.google.com');
  });

  it('lists every network address under one label', () => {
    const text = stripVTControlCharacters(
      renderDevBanner(config, { ...interfaces, en1: [address('10.0.0.7')] }, true, 1),
    );
    expect(text.match(/Network/g)).toHaveLength(1);
    expect(text).toContain('http://192.168.1.5:8080\n                http://10.0.0.7:8080');
  });
});

describe('renderPortInUse', () => {
  it('explains the busy port and how to stop what is using it', () => {
    const text = stripVTControlCharacters(
      renderPortInUse(8080, { command: 'node', processGroup: 4321 }),
    );
    expect(text).toContain('Port 8080 is already in use by "node"');
    expect(text).toContain('kill -INT -- -4321');
    expect(text).not.toContain('EADDRINUSE');
  });

  it('still helps when the owner is unknown', () => {
    const text = stripVTControlCharacters(renderPortInUse(8080, null));
    expect(text).toContain('Press Ctrl+C in that terminal');
    expect(text).not.toContain('kill');
  });
});

describe('findPortOwner', () => {
  it('returns null for a port nobody is using', async () => {
    const server = createServer();
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address() as { port: number };
    await new Promise((resolve) => server.close(resolve));
    expect(findPortOwner(port)).toBeNull();
  });
});

describe('formatDevLogLine', () => {
  it('makes event names readable and keeps every field', () => {
    const text = format({
      level: 40,
      msg: 'payments_not_configured',
      of: 3,
      hint: 'Set the keys.',
    });
    expect(text).toContain('🟡');
    expect(text).toContain('Payments not configured of=3');
    expect(text).toContain('💡 Set the keys.');
  });

  it('prints error stacks', () => {
    const text = format({ level: 50, msg: 'boom', err: { stack: 'Error: boom\n    at here' } });
    expect(text).toContain('Error: boom');
    expect(text).toContain('at here');
  });

  it('drops boot chatter but never a warning or an unparseable line', () => {
    const write = vi.fn();
    const stream = createDevLogStream({ write });
    stream.write(JSON.stringify({ level: 30, time: 0, msg: 'Server listening at http://x' }));
    expect(write).not.toHaveBeenCalled();
    stream.write(JSON.stringify({ level: 40, time: 0, msg: 'api-gateway listening' }));
    stream.write('not json\n');
    expect(write).toHaveBeenCalledTimes(2);
    expect(write).toHaveBeenLastCalledWith('not json\n');
  });
});
