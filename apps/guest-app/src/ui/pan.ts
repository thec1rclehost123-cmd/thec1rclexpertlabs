import { Dimensions, PanResponder } from 'react-native';

import { screenWidth } from './safe';

import type { GestureResponderEvent, GestureResponderHandlers } from 'react-native';

export interface Finger {
  readonly x: number;
  readonly y: number;
}

export interface PanActions {
  readonly start: (fingers: readonly Finger[]) => void;
  readonly move: (fingers: readonly Finger[]) => void;
  readonly end: () => void;
}

const fingersOf = (e: GestureResponderEvent): Finger[] => {
  // In a wide browser window the app sits in the middle.
  const aside = (Dimensions.get('window').width - screenWidth()) / 2;
  const { touches } = e.nativeEvent;
  const list = touches.length ? touches : [e.nativeEvent];
  return list.map((t) => ({ x: t.pageX - aside, y: t.pageY }));
};

/** Dragging with one finger and pinching with two, for the two maps. Buttons on top still work. */
export const makePan = (actions: () => PanActions): GestureResponderHandlers => {
  let count = 0;
  return PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_, g) => g.numberActiveTouches > 1 || Math.hypot(g.dx, g.dy) > 6,
    onPanResponderGrant: (e) => {
      const fingers = fingersOf(e);
      count = fingers.length;
      actions().start(fingers);
    },
    onPanResponderMove: (e) => {
      const fingers = fingersOf(e);
      if (fingers.length !== count) {
        count = fingers.length;
        actions().start(fingers);
      } else actions().move(fingers);
    },
    onPanResponderRelease: () => {
      actions().end();
    },
    onPanResponderTerminate: () => {
      actions().end();
    },
  }).panHandlers;
};
