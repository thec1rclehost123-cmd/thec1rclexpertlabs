import { useIsFocused, useNavigation } from 'expo-router';
import * as React from 'react';
import { BackHandler, PanResponder, Platform, View } from 'react-native';

import { Box } from './Box';
import { Tap } from './Tap';

import type { Look } from './style';

/** Android's back button closes this first. The newest open part is asked first. */
export function useBack(back: (() => void) | undefined): void {
  const focused = useIsFocused();
  const latest = React.useRef(back);
  React.useEffect(() => {
    latest.current = back;
  });
  const on = back !== undefined && focused;
  React.useEffect(() => {
    if (!on || Platform.OS !== 'android') return undefined;
    const listen = BackHandler.addEventListener('hardwareBackPress', () => {
      latest.current?.();
      return true;
    });
    return () => {
      listen.remove();
    };
  }, [on]);
}

export interface LayerProps {
  readonly children?: React.ReactNode;
  readonly style?: Look | undefined;
  readonly onBack?: (() => void) | undefined;
}

/**
 * A screen on top of another one in the same booking, such as checkout over choosing tickets.
 * It carries the order with it. Back and a swipe from the left edge close only this layer.
 */
export function Layer({ children, style, onBack }: LayerProps): React.JSX.Element {
  const navigation = useNavigation();
  useBack(onBack);
  React.useEffect(() => {
    navigation.setOptions({ gestureEnabled: false });
    return () => {
      navigation.setOptions({ gestureEnabled: true });
    };
  }, [navigation]);
  const latest = React.useRef(onBack);
  React.useEffect(() => {
    latest.current = onBack;
  });
  // eslint-disable-next-line react-hooks/refs -- Runs on a swipe, not while drawing.
  const [edge] = React.useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dx > 8 && Math.abs(g.dy) < g.dx,
      onPanResponderRelease: (_, g) => {
        if (g.dx > 80) latest.current?.();
      },
    }),
  );
  return (
    <Box
      role="dialog"
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 40,
        overflow: 'hidden',
        backgroundColor: '#000',
        ...style,
      }}
    >
      {children}
      {onBack ? (
        <View
          {...edge.panHandlers}
          style={{ position: 'absolute', left: 0, top: 110, bottom: 110, width: 16, zIndex: 99 }}
        />
      ) : null}
    </Box>
  );
}

export interface ShadeProps {
  readonly onPress: () => void;
  readonly label?: string;
  readonly style?: Look | undefined;
}

/** The dark area behind a sheet. Tapping it, or Android's back button, closes the sheet. */
export function Shade({ onPress, label = 'Close', style }: ShadeProps): React.JSX.Element {
  useBack(onPress);
  return <Tap label={label} onPress={onPress} style={style} />;
}
