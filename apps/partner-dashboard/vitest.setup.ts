import '@testing-library/jest-dom/vitest';

import { cleanup, configure } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

import type * as DebounceModule from '@/lib/use-debounce';

configure({ asyncUtilTimeout: 10_000 });

// Search inputs are debounced in the app. Component tests assert on filter
// results right after typing, so debouncing is a pass-through here; the
// timing itself is covered in src/lib/use-debounce.test.ts.
vi.mock('@/lib/use-debounce', async (importActual) => {
  const actual = await importActual<typeof DebounceModule>();
  return {
    ...actual,
    useDebouncedValue: <T,>(value: T) => value,
    useDebouncedCallback: <Args extends unknown[]>(callback: (...args: Args) => void) => callback,
  };
});

// Node >= 25 ships an experimental global `localStorage` that, without
// `--localstorage-file`, is an empty stub which shadows jsdom's Storage. The
// repo pins Node 22 (where this is a no-op), but contributors on newer Node
// would see `localStorage.getItem` undefined in any component that reads it.
const existingStorage = (window as { localStorage?: Partial<Storage> }).localStorage;
if (typeof existingStorage?.getItem !== 'function') {
  const store = new Map<string, string>();
  const memoryStorage: Storage = {
    get length() {
      return store.size;
    },
    clear: () => {
      store.clear();
    },
    getItem: (key) => store.get(key) ?? null,
    key: (index) => [...store.keys()][index] ?? null,
    removeItem: (key) => {
      store.delete(key);
    },
    setItem: (key, value) => {
      store.set(key, value);
    },
  };
  Object.defineProperty(window, 'localStorage', { value: memoryStorage, configurable: true });
  Object.defineProperty(globalThis, 'localStorage', { value: memoryStorage, configurable: true });
}

afterEach(() => {
  cleanup();
});
