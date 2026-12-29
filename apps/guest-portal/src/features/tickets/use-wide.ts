'use client';

import { useCallback, useSyncExternalStore } from 'react';

/** 860px is where the list and the open order sit side by side. */
export const SIDE_BY_SIDE = '(min-width: 860px)';
/** From here the open order has room for the wide ticket. */
export const WIDE_TICKET = '(min-width: 1166px)';

/** False on the server and where the browser can't say, which gives the phone layout. */
export function useWide(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (typeof window.matchMedia !== 'function') return () => undefined;
      const media = window.matchMedia(query);
      media.addEventListener('change', onChange);
      return () => {
        media.removeEventListener('change', onChange);
      };
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => typeof window.matchMedia === 'function' && window.matchMedia(query).matches,
    () => false,
  );
}
