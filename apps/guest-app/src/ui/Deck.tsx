import * as React from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { calm } from './calm';
import { screenWidth } from './safe';
import { Swiping } from './Tap';

import type { SharedValue } from 'react-native-reanimated';

const WIDTH = 278;
const HEIGHT = 392;
const APART = 232;
const SPRING = { mass: 1, stiffness: 170, damping: 26 };

interface CardProps {
  readonly n: number;
  /** How many cards there are when the deck goes round and round, otherwise 0. */
  readonly round: number;
  readonly at: SharedValue<number>;
  readonly apart: SharedValue<number>;
  readonly children: React.ReactNode;
}

function Card({ n, round, at, apart, children }: CardProps): React.JSX.Element {
  const style = useAnimatedStyle(() => {
    const half = round / 2;
    const p = round ? ((((n - at.get() + half) % round) + round) % round) - half : n - at.get();
    const far = Math.abs(p);
    return {
      transform: [{ translateX: p * apart.get() }, { scale: 1 - 0.14 * Math.min(far, 1) }],
      opacity: far < 1 ? 1 - 0.5 * far : Math.max(0, 0.5 * (2 - far)),
      zIndex: 5 - Math.round(far),
    };
  });
  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: (screenWidth() - WIDTH) / 2,
          top: 0,
          width: WIDTH,
          height: HEIGHT,
          borderRadius: 26,
          overflow: 'hidden',
          backgroundColor: '#111',
          boxShadow: '0 0 0 1px rgba(255,255,255,.22),0 24px 60px rgba(0,0,0,.6)',
        },
        style,
      ]}
    >
      {children}
    </Animated.View>
  );
}

export interface DeckProps {
  /** The card in front. With `round` it keeps counting past the last one. */
  readonly index: number;
  readonly onIndex: (index: number) => void;
  /** After the last card comes the first one again. */
  readonly round?: boolean;
  /** Fans out when it first appears. */
  readonly fan?: boolean;
  readonly top?: number;
  readonly children: React.ReactNode;
}

/** Big cards you swipe through, one in front and the next ones behind it. */
export function Deck({
  index,
  onIndex,
  round,
  fan,
  top = 0,
  children,
}: DeckProps): React.JSX.Element {
  const cards = React.Children.toArray(children);
  const count = cards.length;
  const at = useSharedValue(index);
  const from = useSharedValue(index);
  const apart = useSharedValue(fan && !calm() ? 150 : APART);
  const swiping = React.useRef(false);

  React.useEffect(() => {
    if (fan) apart.set(withTiming(APART, { duration: 500 }));
  }, [apart, fan]);
  React.useEffect(() => {
    at.set(calm() ? index : withSpring(index, SPRING));
  }, [at, index]);

  const hold = (on: boolean): void => {
    if (on) swiping.current = true;
    else
      setTimeout(() => {
        swiping.current = false;
      }, 60);
  };

  const pan = Gesture.Pan()
    .activeOffsetX([-8, 8])
    .failOffsetY([-12, 12])
    // eslint-disable-next-line react-hooks/refs -- Runs on a swipe, not while drawing.
    .onStart(() => {
      from.set(at.get());
      scheduleOnRN(hold, true);
    })
    .onUpdate((e) => {
      at.set(from.get() - e.translationX / APART);
    })
    .onEnd((e) => {
      let step = 0;
      if (Math.abs(e.velocityX) > 450) step = e.velocityX < 0 ? 1 : -1;
      else if (Math.abs(e.translationX) > 80) step = e.translationX < 0 ? 1 : -1;
      const next = round ? index + step : Math.min(count - 1, Math.max(0, index + step));
      at.set(withSpring(next, { ...SPRING, velocity: -e.velocityX / APART }));
      scheduleOnRN(onIndex, next);
    })
    // eslint-disable-next-line react-hooks/refs -- Runs on a swipe, not while drawing.
    .onFinalize(() => {
      scheduleOnRN(hold, false);
    });

  return (
    <Swiping.Provider value={swiping}>
      <GestureDetector gesture={pan}>
        <View style={{ height: HEIGHT, marginTop: top }}>
          {cards.map((card, n) => (
            <Card key={n} n={n} round={round ? count : 0} at={at} apart={apart}>
              {card}
            </Card>
          ))}
        </View>
      </GestureDetector>
    </Swiping.Provider>
  );
}
