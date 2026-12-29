import MaskedViewBase from '@react-native-masked-view/masked-view';
import { BlurView } from 'expo-blur';
import * as React from 'react';
import { Platform, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { calm } from './calm';
import { onWeb, plain } from './style';
import { TicketShape } from './TicketShape';

import type { Look } from './style';
import type { Role, ViewProps } from 'react-native';

// The library's own types are older than this React Native.
const Masked = MaskedViewBase as unknown as React.ComponentType<{
  readonly style?: object | undefined;
  readonly maskElement: React.ReactElement;
  readonly children: React.ReactNode;
}>;

export interface BoxProps extends Pick<
  ViewProps,
  | 'onLayout'
  | 'onPointerDown'
  | 'onPointerMove'
  | 'onPointerUp'
  | 'onPointerCancel'
  | 'onPointerLeave'
  | 'onStartShouldSetResponder'
  | 'onMoveShouldSetResponder'
> {
  readonly style?: Look | undefined;
  readonly children?: React.ReactNode;
  readonly ref?: React.Ref<View> | undefined;
  /** Decoration: skipped by screen readers. */
  readonly quiet?: boolean;
  readonly label?: string | undefined;
  readonly role?: string | undefined;
  /** Read out by screen readers when it changes. */
  readonly live?: boolean;
  /** Round bites out of both sides, as on a ticket: [radius, distance from the top]. */
  readonly notch?: readonly [number, number];
  /** One round bite out of the middle of the top edge. */
  readonly hole?: number;
  /** A torn, zigzag bottom edge. */
  readonly zigzag?: boolean;
  /** Fades the content out towards the bottom. */
  readonly fade?: string;
  /** Blurred glass behind the content. */
  readonly blur?: number;
  /** Cuts the content to a CSS polygon in percent. */
  readonly clip?: string;
  /** Lets lettering inside size itself with "cqw", 1% of this box's width. */
  readonly measure?: boolean;
  /** A grey shape that shimmers while something loads. */
  readonly wait?: boolean;
  /** How many columns this takes in a `Grid`. */
  readonly span?: number;
}

type Flat = Record<string, unknown>;

/** Read out as one thing. Any other named box lets screen readers reach what is inside it. */
const ONE_THING = /^(img|status|timer|progressbar|meter)$/;

const OUTSIDE =
  /^(position|top|left|right|bottom|inset|width|height|min|max|margin|flex(Grow|Shrink|Basis)?$|alignSelf|transform|opacity|animation|transition|filter|shadow|zIndex|aspectRatio|pointerEvents|mixBlendMode|isolation)/;

/** Where a box sits, and what it looks like inside. */
export const divide = (style: Flat): [Flat, Flat] => {
  const outside: Flat = {};
  const inside: Flat = {};
  for (const [key, value] of Object.entries(style))
    (OUTSIDE.test(key) ? outside : inside)[key] = value;
  return [outside, inside];
};

/** iOS draws a drop shadow from the shape of the content through the shadow styles. */
const dropShadow = (style: Flat): Flat => {
  const text = style['filter'];
  if (Platform.OS !== 'ios' || typeof text !== 'string') return style;
  const m = /drop-shadow\((-?[\d.]+)(?:px)? (-?[\d.]+)(?:px)? ([\d.]+)(?:px)? (.+)\)$/.exec(text);
  if (!m) return style;
  const { filter: _unused, ...rest } = style;
  return {
    ...rest,
    shadowColor: m[4],
    shadowOffset: { width: Number(m[1]), height: Number(m[2]) },
    shadowRadius: Number(m[3]),
    shadowOpacity: 1,
  };
};

/**
 * iPhones can only do the brightness part of a filter. The grey comes from a layer on top instead,
 * and blur from the picture itself (see `Img`).
 */
const greyOf = (flat: Flat): React.ReactElement | null => {
  const text = flat['filter'];
  if (Platform.OS !== 'ios' || typeof text !== 'string') return null;
  const light = /brightness\([^)]*\)/.exec(text);
  if (light) flat['filter'] = light[0];
  else delete flat['filter'];
  if (!text.includes('grayscale(1)')) return null;
  flat['isolation'] = 'isolate';
  return (
    <View
      key="grey"
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 999,
        pointerEvents: 'none',
        backgroundColor: '#000',
        borderRadius: flat['borderRadius'] as number,
        mixBlendMode: 'saturation',
      }}
    />
  );
};

/** The width of the nearest measured box, for lettering sized in "cqw". */
export const Width = React.createContext(0);

const SHIMMER = plain({
  position: 'absolute',
  top: 0,
  bottom: 0,
  left: 0,
  width: '300%',
  background: 'linear-gradient(100deg,#161616 30%,#262626 50%,#161616 70%)',
  animation: 'shim 1.4s ease-in-out infinite',
});

const still = (style: Flat): Flat => {
  if (!calm()) return style;
  return Object.fromEntries(
    Object.entries(style).filter(([key]) => !/^(animation|transition)/.test(key)),
  );
};

export const resolve = (look: Look | undefined): Flat => still(dropShadow(plain(look)));

export function Box({
  style,
  children,
  quiet,
  label,
  role,
  live,
  notch,
  hole,
  zigzag,
  fade,
  blur,
  clip,
  measure,
  wait,
  span: _span,
  ...rest
}: BoxProps): React.JSX.Element {
  const [wide, setWide] = React.useState(0);
  const flat = resolve(style);
  const grey = greyOf(flat);
  const moving = style !== undefined && ('animation' in style || 'transition' in style);
  const Shell = (moving ? Animated.View : View) as typeof View;
  const shared: ViewProps = {
    ...rest,
    ...(quiet
      ? { 'aria-hidden': true, importantForAccessibility: 'no-hide-descendants' as const }
      : null),
    ...(label === undefined
      ? null
      : { 'aria-label': label, accessible: ONE_THING.test(role ?? '') }),
    ...(role === undefined ? null : { role: role as Role }),
    // Screen readers stay inside an open sheet.
    ...(role === 'dialog' ? { 'aria-modal': true } : null),
    ...(live ? { 'aria-live': 'polite' as const } : null),
  };

  if (measure)
    return (
      <Shell
        {...shared}
        style={flat}
        onLayout={(e) => {
          setWide(e.nativeEvent.layout.width);
        }}
      >
        <Width.Provider value={wide}>{wide ? children : null}</Width.Provider>
        {grey}
      </Shell>
    );

  if (wait)
    return (
      <Shell {...shared} style={{ ...flat, backgroundColor: '#161616', overflow: 'hidden' }}>
        <Animated.View style={calm() ? null : SHIMMER} />
        {children}
      </Shell>
    );

  if (notch ?? hole ?? zigzag ?? fade ?? clip) {
    const cut = { notch, hole, zigzag, fade, clip };
    if (onWeb)
      return (
        <Shell {...shared} style={{ ...flat, ...TicketShape.css(cut) }}>
          {children}
        </Shell>
      );
    const [outside, inside] = divide(flat);
    // Inside the cut, or the filter would also paint what was cut away.
    if (outside['filter'] !== undefined) {
      inside['filter'] = outside['filter'];
      delete outside['filter'];
    }
    const tall =
      'height' in outside || 'inset' in outside || ('top' in outside && 'bottom' in outside);
    return (
      <Shell {...shared} style={outside}>
        <Masked style={tall ? { flex: 1 } : undefined} maskElement={<TicketShape {...cut} />}>
          <View style={[inside, tall ? { flex: 1 } : null]}>
            {children}
            {grey}
          </View>
        </Masked>
      </Shell>
    );
  }

  if (blur) {
    if (onWeb)
      return (
        <Shell {...shared} style={{ ...flat, backdropFilter: `blur(${String(blur)}px)` } as object}>
          {children}
        </Shell>
      );
    return (
      <Shell {...shared} style={{ ...flat, overflow: 'hidden' }}>
        {Platform.OS === 'ios' ? (
          <BlurView
            intensity={Math.min(100, blur * 2.4)}
            tint="dark"
            style={{ position: 'absolute', inset: 0 }}
          />
        ) : (
          <View style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(16,16,16,.82)' }} />
        )}
        {children}
        {grey}
      </Shell>
    );
  }

  return (
    <Shell {...shared} style={flat}>
      {children}
      {grey}
    </Shell>
  );
}
