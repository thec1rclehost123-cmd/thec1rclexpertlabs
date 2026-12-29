import * as React from 'react';
import { Pressable } from 'react-native';
import Animated from 'react-native-reanimated';

import { nav } from '@/nav/nav';

import { resolve } from './Box';

import type { Look } from './style';
import type { Role } from 'react-native';

const Moving = Animated.createAnimatedComponent(Pressable);

/** Every orange button has this fill and this glow. */
export const ORANGE = '#FF6B3F';
export const GLOW = '0 6px 20px rgba(255,90,40,.36)';

/** Tells text and icons inside that they are on an orange button. */
export const OnOrange = React.createContext(false);

/** Set while a finger is swiping, so letting go does not also press what is under it. */
export const Swiping = React.createContext<React.RefObject<boolean> | null>(null);

export interface TapProps {
  readonly style?: Look | undefined;
  readonly children?: React.ReactNode;
  readonly label?: string | undefined;
  readonly role?: string;
  readonly onPress?: (() => void) | undefined;
  /** The screen to open, or a web address. */
  readonly to?: string | undefined;
  /** The event to open it with. */
  readonly event?: string | undefined;
  /** This link means "go back". */
  readonly back?: boolean;
  /** This link is a tab in the bottom bar. */
  readonly tab?: boolean;
  readonly disabled?: boolean | undefined;
  readonly on?: boolean | string | undefined;
  readonly expanded?: boolean | string | undefined;
  readonly quiet?: boolean;
  /** How many columns this takes in a `Grid`. */
  readonly span?: number;
}

/** Anything that can be pressed: a button when it has `onPress`, a link when it has `to`. */
export function Tap({
  style,
  children,
  label,
  role,
  onPress,
  to,
  event,
  back,
  tab,
  disabled,
  on,
  expanded,
}: TapProps): React.JSX.Element {
  const [down, setDown] = React.useState(false);
  const swiping = React.useContext(Swiping);
  const flat = resolve(style);
  const orange = flat['backgroundColor'] === ORANGE;
  if (orange) flat['boxShadow'] = GLOW;
  if (down)
    flat['transform'] = [...((flat['transform'] as object[] | undefined) ?? []), { scale: 0.97 }];
  const moving = style !== undefined && ('animation' in style || 'transition' in style);
  const Shell = (moving ? Moving : Pressable) as typeof Pressable;
  const small = (size: unknown): number =>
    typeof size === 'number' && size < 44 ? Math.ceil((44 - size) / 2) : 0;
  const x = small(flat['width']);
  const y = small(flat['height']);
  return (
    <Shell
      style={flat}
      role={(role ?? (to ? 'link' : 'button')) as Role}
      disabled={disabled === true}
      {...(x || y ? { hitSlop: { left: x, right: x, top: y, bottom: y } } : null)}
      {...(label === undefined ? null : { 'aria-label': label })}
      {...(on === undefined
        ? null
        : role === 'radio' || role === 'switch' || role === 'checkbox'
          ? { 'aria-checked': on === true || on === 'true' }
          : { 'aria-selected': on === true || on === 'true' })}
      {...(expanded === undefined
        ? null
        : { 'aria-expanded': expanded === true || expanded === 'true' })}
      {...(disabled ? { 'aria-disabled': true } : null)}
      onPressIn={() => {
        setDown(true);
      }}
      onPressOut={() => {
        setDown(false);
      }}
      onPress={() => {
        if (swiping?.current) return;
        onPress?.();
        if (to) nav.follow(to, { event, back: back === true, tab: tab === true });
      }}
    >
      {orange ? <OnOrange.Provider value>{children}</OnOrange.Provider> : children}
    </Shell>
  );
}
