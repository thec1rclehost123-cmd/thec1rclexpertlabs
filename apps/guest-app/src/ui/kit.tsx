import * as React from 'react';

import { Box } from './Box';
import { Icon } from './Icon';
import { Num } from './parts';
import { safeBottom, safeTop } from './safe';
import { T } from './T';
import { GLOW, ORANGE, Tap } from './Tap';

import type { IconName } from './Icon';
import type { Look } from './style';

export interface RoundProps {
  readonly icon: IconName;
  readonly label: string;
  readonly onPress: () => void;
  readonly style?: Look;
  readonly color?: string;
}

/** A round button with an icon. */
export function Round({ icon, label, onPress, style, color }: RoundProps): React.JSX.Element {
  return (
    <Tap
      label={label}
      onPress={onPress}
      style={{
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(0,0,0,.42)',
        alignItems: 'center',
        justifyContent: 'center',
        ...style,
      }}
    >
      <Icon name={icon} size={22} {...(color ? { color } : null)} />
    </Tap>
  );
}

export interface TopBarProps {
  readonly title: string;
  readonly onBack?: (() => void) | undefined;
  readonly backLabel?: string;
}

/** Back button and title at the top of a screen. */
export function TopBar({ title, onBack, backLabel = 'Back' }: TopBarProps): React.JSX.Element {
  return (
    <Box
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        minHeight: 44,
        marginTop: safeTop(54),
      }}
    >
      {onBack ? (
        <Round icon="back" label={backLabel} onPress={onBack} />
      ) : (
        <Box style={{ width: 44 }} />
      )}
      <T
        heading
        lines={1}
        style={{ flexShrink: 1, color: '#fff', fontSize: 18, fontWeight: '600' }}
      >
        {title}
      </T>
      <Box style={{ width: 44 }} />
    </Box>
  );
}

export interface CtaProps {
  readonly children: string;
  readonly onPress: () => void;
  /** Shown on the right, such as the total. Changed digits roll over. */
  readonly amount?: string | undefined;
  /** Grey instead of orange, for the second button. */
  readonly quiet?: boolean;
  readonly dim?: boolean;
  readonly style?: Look;
}

/** The big button at the bottom of a screen. */
export function Cta({ children, onPress, amount, quiet, dim, style }: CtaProps): React.JSX.Element {
  const text = { color: '#fff', fontSize: 19, fontWeight: '600', letterSpacing: -0.15 } as const;
  return (
    <Tap
      onPress={onPress}
      style={{
        minHeight: 64,
        borderRadius: 32,
        paddingVertical: 8,
        paddingHorizontal: 26,
        backgroundColor: quiet ? 'rgba(255,255,255,.12)' : ORANGE,
        boxShadow: quiet ? 'none' : GLOW,
        opacity: dim ? 0.7 : 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: amount ? 'space-between' : 'center',
        gap: 12,
        ...style,
      }}
    >
      <T style={{ ...text, flexShrink: 1, textAlign: amount ? 'left' : 'center' }}>{children}</T>
      {amount?.startsWith('₹') ? (
        <Num value={amount} style={{ ...text, fontVariant: ['tabular-nums'] }} />
      ) : amount ? (
        <T style={{ ...text, fontSize: 16, fontWeight: '500' }}>{amount}</T>
      ) : null}
    </Tap>
  );
}

/** Keeps the main button at the bottom while the page scrolls behind it. */
export function BottomBar({ children }: { readonly children: React.ReactNode }): React.JSX.Element {
  return (
    <Box
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        paddingTop: 34,
        paddingHorizontal: 16,
        paddingBottom: safeBottom(34),
        background: 'linear-gradient(180deg,rgba(0,0,0,0),rgba(0,0,0,.75) 36%,#000 66%)',
        pointerEvents: 'box-none',
      }}
    >
      {children}
    </Box>
  );
}

/** The soft grey card used for lists and bills. */
export const CARD: Look = {
  borderRadius: 20,
  backgroundColor: 'rgba(255,255,255,.07)',
  borderWidth: 1,
  borderColor: 'rgba(255,255,255,.1)',
};
