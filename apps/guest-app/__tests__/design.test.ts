/// <reference types="node" />
import * as fs from 'node:fs';
import * as path from 'node:path';

import { STATES } from '@/design/states';
import { slugOf } from '@/nav/nav';

const files = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((f) => {
    const at = path.join(dir, f.name);
    return f.isDirectory() ? files(at) : [at];
  });
const root = path.join(__dirname, '..');
/** Read as text, since the screens themselves need a phone. */
const list = fs
  .readFileSync(path.join(root, 'src/design/screens.ts'), 'utf8')
  .split('SCREENS = {')[1];
const screens = [...(list ?? '').matchAll(/^ {2}(\w+)[,:]/gm)].map((m) => m[1] ?? '');
const routes = new Set(
  files(path.join(root, 'app')).map((f) => path.basename(f).replace(/\.tsx$/, '')),
);

it('has a screen for every design number', () => {
  const missing = Object.entries(STATES).filter(([, s]) => !screens.includes(s.screen));
  expect(missing).toEqual([]);
});

it('has an address for every screen', () => {
  expect(screens.length).toBeGreaterThan(50);
  expect(screens.filter((name) => !routes.has(slugOf(name)))).toEqual([]);
});

it('only links to screens that exist', () => {
  const broken = files(path.join(root, 'src/screens')).flatMap((file) =>
    [...fs.readFileSync(file, 'utf8').matchAll(/\bto="([A-Z]\w+)"|demo\.go\(\s*'(\w+)'/g)]
      .map((m) => m[1] ?? m[2] ?? '')
      .filter((to) => !(to in STATES) && !routes.has(slugOf(to)))
      .map((to) => `${path.basename(file)}: ${to}`),
  );
  expect(broken).toEqual([]);
});
