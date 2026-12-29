import { StatusBar } from 'expo-status-bar';
import * as React from 'react';
import { Keyboard, Platform, ScrollView, View } from 'react-native';

import { nav } from '@/nav/nav';
import { TabRoot } from '@/nav/screen';

import { resolve } from './Box';
import { calm } from './calm';
import { Reveal, useReveal } from './reveal';
import { vh } from './style';

import type { Look } from './style';
import type { ScrollViewInstance } from 'react-native';

/** How much of the screen the keyboard covers right now. */
export function useKeyboard(): number {
  const [space, setSpace] = React.useState(0);
  React.useEffect(() => {
    const ios = Platform.OS === 'ios';
    const shown = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', (e) => {
      setSpace(e.endCoordinates.height);
    });
    const hidden = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => {
      setSpace(0);
    });
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);
  return space;
}

export interface PageProps {
  readonly children?: React.ReactNode;
  /** The page is longer than the phone. */
  readonly scroll?: boolean;
  /** Stays in place while the page scrolls: bars, sheets and messages. */
  readonly pinned?: React.ReactNode;
  readonly background?: string | undefined;
  /** Empty space at the end of a scrolling page. */
  readonly foot?: number;
}

/** One phone screen. */
export function Page({ children, scroll, pinned, background, foot }: PageProps): React.JSX.Element {
  const keyboard = useKeyboard();
  const list = React.useRef<ScrollViewInstance>(null);
  const reveal = useReveal(list);
  const tab = React.useContext(TabRoot);
  // Tapping the tab you are on goes back to the top.
  React.useEffect(
    () =>
      tab && scroll
        ? nav.onTop(tab, () => {
            list.current?.scrollTo({ y: 0, animated: !calm() });
          })
        : undefined,
    [tab, scroll],
  );
  const paint = resolve({ background: background ?? '#000' });
  return (
    <View style={[{ flex: 1, overflow: 'hidden' }, paint]}>
      <StatusBar style="light" />
      <View style={{ flex: 1, marginBottom: keyboard }}>
        {scroll ? (
          <ScrollView
            ref={list}
            onScroll={(e) => {
              reveal.moved(e.nativeEvent.contentOffset.y);
            }}
            scrollEventThrottle={32}
            style={{ flex: 1 }}
            contentContainerStyle={{
              minHeight: vh(100),
              paddingBottom: foot ?? 0,
              overflow: 'hidden',
            }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <Reveal.Provider value={reveal.show}>{children}</Reveal.Provider>
          </ScrollView>
        ) : (
          children
        )}
        {pinned}
      </View>
    </View>
  );
}

export interface ScrollProps {
  readonly children?: React.ReactNode;
  readonly style?: Look | undefined;
  /** Style of the content inside, such as its padding and gap. */
  readonly inside?: Look | undefined;
  /** Scrolls sideways. */
  readonly across?: boolean;
  /** Sideways lists stop on whole items of this width. */
  readonly snap?: number;
  /** Opens at the end and stays there as it grows, like a chat. */
  readonly startAtEnd?: boolean;
  readonly ref?: React.RefObject<ScrollViewInstance | null> | undefined;
  readonly label?: string | undefined;
  readonly quiet?: boolean;
}

export function Scroll({
  children,
  style,
  inside,
  across,
  snap,
  startAtEnd,
  ref,
  label,
}: ScrollProps): React.JSX.Element {
  const own = React.useRef<ScrollViewInstance>(null);
  const box = ref ?? own;
  const reveal = useReveal(box);
  const outer = React.useContext(Reveal);
  return (
    <ScrollView
      ref={box}
      {...(startAtEnd
        ? {
            onContentSizeChange: () => {
              box.current?.scrollToEnd({ animated: false });
            },
          }
        : null)}
      horizontal={across === true}
      onScroll={(e) => {
        reveal.moved(e.nativeEvent.contentOffset.y);
      }}
      scrollEventThrottle={32}
      style={[across ? { flexGrow: 0 } : null, resolve(style)]}
      contentContainerStyle={resolve(inside)}
      showsVerticalScrollIndicator={false}
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      {...(snap ? { snapToInterval: snap, decelerationRate: 'fast' as const } : null)}
      {...(label === undefined ? null : { 'aria-label': label })}
    >
      <Reveal.Provider value={across ? outer : reveal.show}>{children}</Reveal.Provider>
    </ScrollView>
  );
}
