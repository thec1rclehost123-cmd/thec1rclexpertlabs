import * as React from 'react';
import { ScrollView } from 'react-native';

import { calm } from './calm';

import type { ScrollViewInstance } from 'react-native';

export interface SlidesProps {
  readonly index: number;
  readonly onIndex: (index: number) => void;
  /** Width of one slide with the gap after it. */
  readonly step: number;
  readonly gap: number;
  /** Space before the first slide and after the last. */
  readonly side: number;
  readonly height: number;
  readonly children: React.ReactNode;
}

/** A row of cards that always stops on one of them, and follows `index` when it changes. */
export function Slides({
  index,
  onIndex,
  step,
  gap,
  side,
  height,
  children,
}: SlidesProps): React.JSX.Element {
  const box = React.useRef<ScrollViewInstance>(null);
  const seen = React.useRef(index);
  const rest = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(() => {
    if (seen.current === index) return;
    seen.current = index;
    box.current?.scrollTo({ x: index * step, animated: !calm() });
  }, [index, step]);
  React.useEffect(
    () => () => {
      clearTimeout(rest.current);
    },
    [],
  );
  return (
    <ScrollView
      ref={box}
      horizontal
      style={{ height, flexGrow: 0 }}
      contentContainerStyle={{ gap, paddingHorizontal: side }}
      showsHorizontalScrollIndicator={false}
      snapToInterval={step}
      decelerationRate="fast"
      disableIntervalMomentum
      contentOffset={{ x: index * step, y: 0 }}
      scrollEventThrottle={32}
      onScroll={(e) => {
        const at = Math.round(e.nativeEvent.contentOffset.x / step);
        clearTimeout(rest.current);
        rest.current = setTimeout(() => {
          if (at === seen.current) return;
          seen.current = at;
          onIndex(at);
        }, 140);
      }}
    >
      {children}
    </ScrollView>
  );
}
