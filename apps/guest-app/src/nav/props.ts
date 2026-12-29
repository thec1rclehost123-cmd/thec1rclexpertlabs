import * as React from 'react';

/*
 * What a screen was opened with. An address can only carry text, and some screens are handed a whole
 * order, so the address carries a key and the rest waits here.
 */
type Props = Record<string, unknown>;

const store = new Map<string, Props>();
const NONE: Props = {};
const listeners = new Set<() => void>();
let count = 0;

export const keep = (props: Props): string => {
  count += 1;
  const key = String(count);
  store.set(key, props);
  return key;
};

export const kept = (key: string | undefined): Props =>
  (key === undefined ? undefined : store.get(key)) ?? NONE;

export const replaceKept = (key: string, props: Props): void => {
  store.set(key, props);
  listeners.forEach((tell) => {
    tell();
  });
};

export const forget = (key: string | undefined): void => {
  // Kept until the closing movement is over.
  if (key) setTimeout(() => store.delete(key), 1000);
};

const subscribe = (tell: () => void): (() => void) => {
  listeners.add(tell);
  return () => listeners.delete(tell);
};

export const useKept = (key: string | undefined): Props => {
  const props = React.useSyncExternalStore(
    subscribe,
    () => kept(key),
    () => NONE,
  );
  // The last screen shown keeps its content while it slides away.
  const [last, setLast] = React.useState(props);
  if (props !== last && props !== NONE) setLast(props);
  return props === NONE ? last : props;
};
