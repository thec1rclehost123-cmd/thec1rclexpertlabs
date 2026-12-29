import * as React from 'react';
import { Platform, Text } from 'react-native';
import Animated from 'react-native-reanimated';

import { TALL } from '@/theme/fonts';

import { Width, resolve } from './Box';
import { onWeb, systemFont } from './style';
import { OnOrange } from './Tap';

import type { Look } from './style';

export interface TProps {
  readonly style?: Look | undefined;
  readonly children?: React.ReactNode;
  readonly lines?: number | string | undefined;
  /** Never wraps. Event lettering that is wider than its box shrinks to fit. */
  readonly oneLine?: boolean;
  readonly heading?: boolean;
  readonly quiet?: boolean;
  readonly label?: string | undefined;
}

/** Text. Uses the phone's own font unless the style names an event font. */
export function T({
  style,
  children,
  lines,
  oneLine,
  heading,
  quiet,
  label,
}: TProps): React.JSX.Element {
  const flat = resolve(style);
  const wide = React.useContext(Width);
  if (wide)
    for (const [key, value] of Object.entries(flat))
      if (typeof value === 'string' && value.endsWith('cqw'))
        flat[key] = (parseFloat(value) * wide) / 100;
  // Writing on an orange button is always white.
  if (React.useContext(OnOrange)) flat['color'] = '#fff';
  // The event fonts have one weight. Asking for another makes Android fall back to its own font.
  if ('fontFamily' in flat) delete flat['fontWeight'];
  // iPhones cut the tall event letters at the top of their line. Room above, taken back by the
  // margin, keeps every letter whole in the same place.
  const size = Number(flat['fontSize']);
  const line = Number(flat['lineHeight'] ?? 0);
  const own = !('fontFamily' in flat) || flat['fontFamily'] === systemFont;
  if (!onWeb && size > 0 && (!own || (line > 0 && line < size * 1.05))) {
    const room = Math.round(size * 0.35);
    flat['paddingTop'] = Number(flat['paddingTop'] ?? 0) + room;
    flat['marginTop'] = Number(flat['marginTop'] ?? 0) - room;
    // iPhones also set letters too high when the line is shorter than the font.
    const tall = size * (own ? 1.193 : (TALL[String(flat['fontFamily'])] ?? 0));
    const low = Platform.OS === 'ios' ? (tall - Number(flat['lineHeight'] ?? tall)) / 2 : 0;
    if (low > 0) {
      flat['marginTop'] = Number(flat['marginTop']) + low;
      flat['marginBottom'] = Number(flat['marginBottom'] ?? 0) - low;
    }
  }
  const moving = style !== undefined && ('animation' in style || 'transition' in style);
  const Shell = (moving ? Animated.Text : Text) as typeof Text;
  const single = oneLine === true || flat['whiteSpace'] === 'nowrap';
  delete flat['whiteSpace'];
  if (single && onWeb) flat['whiteSpace'] = 'nowrap';
  const limit = Number(lines ?? (single && !onWeb ? 1 : 0));
  return (
    <Shell
      style={flat}
      maxFontSizeMultiplier={'fontFamily' in flat ? 1 : 1.25}
      {...(limit > 0
        ? { numberOfLines: limit, ellipsizeMode: flat['overflow'] || limit > 1 ? 'tail' : 'clip' }
        : null)}
      {...(single && !onWeb ? { adjustsFontSizeToFit: true, minimumFontScale: 0.5 } : null)}
      {...(heading ? { role: 'heading' as const } : null)}
      {...(quiet ? { 'aria-hidden': true } : null)}
      {...(label === undefined ? null : { 'aria-label': label })}
    >
      {children}
    </Shell>
  );
}
