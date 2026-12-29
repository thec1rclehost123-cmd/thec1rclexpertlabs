import * as React from 'react';
import Animated, {
  useAnimatedProps,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { Circle, Path } from 'react-native-svg';

import { calm } from './calm';

import type { CircleProps, PathProps } from 'react-native-svg';

const MovingPath = Animated.createAnimatedComponent(Path);
const MovingCircle = Animated.createAnimatedComponent(Circle);

interface Drawn {
  /** Length of the line. */
  readonly length: number;
  readonly ms?: number;
  readonly delay?: number;
}

const useDrawn = ({ length, ms = 400, delay = 0 }: Drawn): { strokeDashoffset?: number } => {
  const left = useSharedValue(calm() ? 0 : length);
  React.useEffect(() => {
    left.set(withDelay(delay, withTiming(0, { duration: ms })));
  }, [delay, left, ms]);
  return useAnimatedProps(() => ({ strokeDashoffset: left.get() }));
};

/** A line that draws itself, such as the tick after something is sent. */
export function DrawPath({ length, ms, delay, ...rest }: PathProps & Drawn): React.JSX.Element {
  const moving = useDrawn({ length, ...(ms ? { ms } : null), ...(delay ? { delay } : null) });
  return <MovingPath {...rest} strokeDasharray={length} animatedProps={moving} />;
}

/** A ring that draws itself. */
export function DrawCircle({ length, ms, delay, ...rest }: CircleProps & Drawn): React.JSX.Element {
  const moving = useDrawn({ length, ...(ms ? { ms } : null), ...(delay ? { delay } : null) });
  return <MovingCircle {...rest} strokeDasharray={length} animatedProps={moving} />;
}
