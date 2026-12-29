import { CommonActions, StackActions, TabActions } from 'expo-router/react-navigation';
import { Linking } from 'react-native';

import { STATES } from '@/design/states';

import { forget, keep, replaceKept, kept } from './props';

/*
 * Moves between screens. Four tabs, each with its own stack.
 *
 * Screens ask for one another by name ("Event", "Pass"). `app/(tabs)` has one route file for each
 * name. The rules for where Back leads are the ones in the approved design.
 */

export const TABS = ['Explore', 'Hosts', 'Tickets', 'Profile'] as const;
export type Tab = (typeof TABS)[number];

/** These rise from the bottom. Every other screen slides in from the right. */
export const RISE = [
  'Filters',
  'Guests',
  'ClaimPass',
  'ContactSync',
  'Report',
  'Block',
  'LogOut',
  'Search',
  'Guestlist',
];

export type Props = Record<string, unknown>;

export interface GoOptions {
  readonly label?: string;
  readonly ev?: string | undefined;
  readonly props?: Props | undefined;
}

interface Follow {
  readonly event?: string | undefined;
  readonly back?: boolean;
  readonly tab?: boolean;
  readonly label?: string;
}

interface NavRoute {
  readonly key: string;
  readonly name: string;
  readonly params?: unknown;
  readonly state?: NavState;
}
interface NavState {
  readonly key?: string;
  readonly index?: number;
  readonly routes: readonly NavRoute[];
}
interface Navigator {
  isReady: () => boolean;
  getRootState: () => unknown;
  dispatch: (action: never) => void;
}

/** "ChangePhone" lives at "change-phone". */
export const slugOf = (name: string): string =>
  name === 'Explore' ? 'index' : name.replace(/(?!^)([A-Z])/g, '-$1').toLowerCase();
const nameOf = (slug: string): string =>
  slug === 'index'
    ? 'Explore'
    : slug.replace(/(^|-)([a-z0-9])/g, (_, __, letter: string) => letter.toUpperCase());

const isTab = (name: string): name is Tab => (TABS as readonly string[]).includes(name);

let navigator: Navigator | null = null;
let eventInHand: ((name: string) => void) | null = null;
const toTop = new Map<string, () => void>();
const listeners = new Set<() => void>();
const versions: Record<string, number> = {};

interface Place {
  readonly tab: Tab;
  readonly tabs: NavState;
  readonly stack: NavState;
  readonly outside: number;
  readonly rootKey: string | undefined;
}

const place = (): Place | null => {
  if (!navigator?.isReady()) return null;
  let root = navigator.getRootState() as NavState | undefined;
  // expo-router keeps the app's own navigator one level down.
  while (root && !root.routes.some((r) => r.name === '(tabs)')) root = root.routes[0]?.state;
  const at = root?.routes.findIndex((r) => r.name === '(tabs)') ?? -1;
  const tabs = root?.routes[at]?.state;
  if (!root || !tabs) return null;
  const group = tabs.routes[tabs.index ?? 0];
  const tab = TABS.find((t) => `(${t.toLowerCase()})` === group?.name) ?? 'Explore';
  const stack = group?.state ?? { routes: [{ key: '', name: slugOf(tab) }] };
  return { tab, tabs, stack, outside: root.routes.length - 1 - at, rootKey: root.key };
};

const send = (action: object, target: string | undefined): void => {
  navigator?.dispatch((target ? { ...action, target } : action) as never);
};

const keyOf = (route: NavRoute | undefined): string | undefined =>
  (route?.params as { k?: string } | undefined)?.k;

const push = (at: Place, name: string, props: Props, swap = false): void => {
  const k = keep(props);
  const slug = slugOf(name);
  send(swap ? StackActions.replace(slug, { k }) : StackActions.push(slug, { k }), at.stack.key);
};

const popTo = (at: Place, index: number): void => {
  const count = at.stack.routes.length - 1 - index;
  if (index < 0 || count <= 0) return;
  for (const route of at.stack.routes.slice(index + 1)) forget(keyOf(route));
  send(StackActions.pop(count), at.stack.key);
};

const toTab = (at: Place, name: Tab, reset: boolean): void => {
  if (name === at.tab && !reset) {
    if (at.stack.routes.length > 1) popTo(at, 0);
    else toTop.get(name)?.();
    return;
  }
  if (reset) {
    // The flow is finished: close what is open here and there, and start that tab afresh.
    const there = at.tabs.routes.find((r) => r.name === `(${name.toLowerCase()})`)?.state;
    for (const stack of new Set([at.stack, there])) {
      if (stack?.key && stack.routes.length > 1) send(StackActions.popToTop(), stack.key);
    }
    nav.reload(name);
  }
  if (name !== at.tab) send(TabActions.jumpTo(`(${name.toLowerCase()})`), at.tabs.key);
};

export const nav = {
  connect: (ref: Navigator, onEvent: (name: string) => void): void => {
    navigator = ref;
    eventInHand = onEvent;
  },

  go: (to: string, { label = '', ev, props: given }: GoOptions = {}): void => {
    const known = STATES[to];
    const name = known?.screen ?? to;
    const props = known?.props ?? given;
    const back = /^(back|close|cancel$)/i.test(label);
    let at = place();
    if (!at) return;
    if (at.outside > 0) {
      // Opened from the design list. Back returns there; anything else carries on in the tabs.
      send(StackActions.pop(back ? 1 : at.outside), at.rootKey);
      if (back) return;
      at = place() ?? at;
    }
    const { stack } = at;
    const from = stack.routes[stack.routes.length - 1];
    const before = stack.routes[stack.routes.length - 2];
    const fromName = nameOf(from?.name ?? '');
    const beforeName = before ? nameOf(before.name) : '';
    if (back && !/^back to (red lamp|gold rush)/i.test(label) && before) {
      popTo(at, stack.routes.length - 2);
      return;
    }
    if (isTab(name)) {
      toTab(at, name, !isTab(label));
      return;
    }
    if (
      name === 'Event' &&
      /^back to /i.test(label) &&
      !/^(Event|Explore|Tiers|Guestlist)$/.test(beforeName)
    ) {
      push(at, name, { ev: ev ?? 'lamp' }, true);
      return;
    }
    if ((fromName === 'Guestlist' || fromName === 'GuestlistSent') && before) {
      popTo(at, stack.routes.length - 2);
      return;
    }
    if (fromName === 'Filters' && name === 'Search') {
      const old = keyOf(before);
      if (beforeName === 'Search' && old && kept(old)['filtered']) {
        replaceKept(old, props ?? {});
        popTo(at, stack.routes.length - 2);
      } else push(at, name, props ?? {}, true);
      return;
    }
    if (ev || props) {
      push(at, name, props ?? { ev });
      return;
    }
    const slug = slugOf(name);
    const open = stack.routes.findLastIndex(
      (r, i) => r.name === slug && i < stack.routes.length - 1,
    );
    if (open >= 0) popTo(at, open);
    else push(at, name, {});
  },

  /** A link on a screen was tapped. */
  follow: (to: string, { event, back, tab, label }: Follow = {}): void => {
    if (/^(https?|tel|mailto):/.test(to)) {
      void Linking.openURL(to).catch(() => undefined);
      return;
    }
    const at = place();
    const top = at?.stack.routes[at.stack.routes.length - 1];
    if (top?.name === 'event') {
      const ev = kept(keyOf(top))['ev'];
      eventInHand?.(typeof ev === 'string' ? ev : 'lamp');
    }
    nav.go(to, { label: back ? 'Back' : tab ? to : (label ?? ''), ev: event });
  },

  back: (): void => {
    nav.go('Explore', { label: 'Back' });
  },

  /** The first screen of this tab is out of date: build it again. */
  reload: (name: string): void => {
    versions[name] = (versions[name] ?? 0) + 1;
    listeners.forEach((tell) => {
      tell();
    });
  },
  version: (name: string): number => versions[name] ?? 0,
  subscribe: (tell: () => void): (() => void) => {
    listeners.add(tell);
    return () => listeners.delete(tell);
  },

  /** How to scroll a tab's first screen back to the top. */
  onTop: (name: string, scroll: () => void): (() => void) => {
    toTop.set(name, scroll);
    return () => {
      if (toTop.get(name) === scroll) toTop.delete(name);
    };
  },

  reset: (): void => {
    const at = place();
    if (at?.stack.key)
      send(
        CommonActions.reset({ index: 0, routes: [{ name: at.stack.routes[0]?.name ?? 'index' }] }),
        at.stack.key,
      );
  },
};
