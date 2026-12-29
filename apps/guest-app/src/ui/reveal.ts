import * as React from 'react';

import type { ScrollViewInstance, TextInputInstance } from 'react-native';

/** Room kept under a field being typed in, enough for the button at the bottom of a page. */
const UNDER = 130;
/** Room kept above it, for the bar at the top. */
const OVER = 120;

type Show = (field: TextInputInstance) => void;

/** How the nearest scrolling list brings a field into view above the keyboard. */
export const Reveal = React.createContext<Show | null>(null);

export interface Revealer {
  readonly show: Show;
  /** Remembers how far the list is scrolled. */
  readonly moved: (y: number) => void;
}

export function useReveal(list: React.RefObject<ScrollViewInstance | null>): Revealer {
  const at = React.useRef(0);
  return React.useMemo(
    () => ({
      moved: (y) => {
        at.current = y;
      },
      show: (field) => {
        const box = list.current;
        if (!box) return;
        box.measureInWindow((_x, top, _w, tall) => {
          field.measureInWindow((_fx, y, _fw, h) => {
            const low = y + h - (top + tall - UNDER);
            const high = top + OVER - y;
            const by = low > 0 ? low : high > 0 ? -high : 0;
            if (by !== 0) box.scrollTo({ y: Math.max(0, at.current + by), animated: true });
          });
        });
      },
    }),
    [list],
  );
}
