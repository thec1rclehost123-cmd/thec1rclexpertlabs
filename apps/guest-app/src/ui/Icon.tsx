import * as React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { Box } from './Box';
import { OnOrange } from './Tap';

import type { Look } from './style';

const SHAPES = {
  arrow: () => (
    <>
      <Path d="M4 12h16M14 6l6 6-6 6" />
    </>
  ),
  back: () => (
    <>
      <Path d="M15 5l-7 7 7 7" />
    </>
  ),
  bell: () => (
    <>
      <Path d="M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15zM10 21h4" />
    </>
  ),
  bellRing: () => (
    <>
      <Path d="M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15zM10 20.500h4" />
      <Path d="M3.500 6.500a8 8 0 0 1 2.500-3M20.500 6.500a8 8 0 0 0-2.500-3" />
    </>
  ),
  bin: () => (
    <>
      <Path d="M5 7h14M10 4h4M7 7l1 13h8l1-13" />
    </>
  ),
  blocked: () => (
    <>
      <Circle cx={12} cy={12} r={9} />
      <Path d="M5.700 5.700l12.600 12.600" />
    </>
  ),
  calendar: () => (
    <>
      <Rect x={4} y={5.5} width={16} height={14.5} rx={3} />
      <Path d="M4 10h16M8.500 3.500v4M15.500 3.500v4" />
    </>
  ),
  camera: () => (
    <>
      <Path d="M4 8h3l2-2.500h6L17 8h3v11H4z" />
      <Circle cx={12} cy={13} r={3.5} />
    </>
  ),
  car: () => (
    <>
      <Path d="M4 16.5v-4l2-5.200A1.500 1.500 0 0 1 7.400 6.300h9.200a1.500 1.500 0 0 1 1.400 1l2 5.200v4zM4 12.500h16M7 16.500v2M17 16.500v2" />
      <Circle cx={8} cy={14.5} r={0.6} />
      <Circle cx={16} cy={14.5} r={0.6} />
    </>
  ),
  card: () => (
    <>
      <Rect x={3} y={6} width={18} height={13} rx={2.5} />
      <Path d="M3 10.5h18M7 15h4" />
    </>
  ),
  chat: () => (
    <>
      <Path d="M20 12a8 8 0 0 1-11.5 7.2L4 20l1-4A8 8 0 1 1 20 12z" />
    </>
  ),
  check: () => (
    <>
      <Path d="M5 12.500l4.500 4.500L19 7.500" />
    </>
  ),
  clock: () => (
    <>
      <Path d="M12 7v5l3 2M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0" />
    </>
  ),
  close: () => (
    <>
      <Path d="M6 6l12 12M18 6L6 18" />
    </>
  ),
  compass: () => (
    <>
      <Circle cx={12} cy={12} r={9} />
      <Path d="M15.5 8.5l-2 5-5 2 2-5z" />
    </>
  ),
  down: () => (
    <>
      <Path d="M6 9l6 6 6-6" />
    </>
  ),
  download: () => (
    <>
      <Path d="M12 3v12M7 10l5 5 5-5M5 20h14" />
    </>
  ),
  envelope: () => (
    <>
      <Path d="M4 6h16v13H4zM4 11h16" />
    </>
  ),
  exit: () => (
    <>
      <Circle cx={12} cy={12} r={9} />
      <Path d="M8 12h8M13 9l3 3-3 3" />
    </>
  ),
  filters: () => (
    <>
      <Path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
      <Circle cx={16} cy={7} r={2} />
      <Circle cx={8} cy={17} r={2} />
    </>
  ),
  flag: () => (
    <>
      <Path d="M6 21V4h11l-2 4 2 4H6" />
    </>
  ),
  forward: () => (
    <>
      <Path d="M9 5l7 7-7 7" />
    </>
  ),
  gear: () => (
    <>
      <Path d="M10.29 5.62L10.56 2.91L13.44 2.91L13.71 5.62L15.30 6.28L17.41 4.56L19.44 6.59L17.72 8.70L18.38 10.29L21.09 10.56L21.09 13.44L18.38 13.71L17.72 15.30L19.44 17.41L17.41 19.44L15.30 17.72L13.71 18.38L13.44 21.09L10.56 21.09L10.29 18.38L8.70 17.72L6.59 19.44L4.56 17.41L6.28 15.30L5.62 13.71L2.91 13.44L2.91 10.56L5.62 10.29L6.28 8.70L4.56 6.59L6.59 4.56L8.70 6.28z" />
      <Circle cx={12} cy={12} r={2.8} />
    </>
  ),
  grid: () => (
    <>
      <Rect x={4} y={4} width={6} height={6} rx={1} />
      <Rect x={14} y={4} width={6} height={6} rx={1} />
      <Rect x={4} y={14} width={6} height={6} rx={1} />
      <Path d="M14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2" />
    </>
  ),
  heart: () => (
    <>
      <Path d="M12 20S4 15 4 9a4 4 0 0 1 8-1.500A4 4 0 0 1 20 9c0 6-8 11-8 11z" />
    </>
  ),
  help: () => (
    <>
      <Circle cx={12} cy={12} r={9} />
      <Path d="M9.6 9.5a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.2 1-1.2 1.8M12 16.8h.01" />
    </>
  ),
  hide: () => (
    <>
      <Path d="M4 4l16 16M9.900 5.700A9.500 9.500 0 0 1 12 5.500c5 0 8 4 9.500 6.500a17 17 0 0 1-2.600 3.300M6.300 7.300A16 16 0 0 0 2.500 12C4 14.500 7 18.500 12 18.500c1.700 0 3.200-.5 4.500-1.200M10 10a2.800 2.800 0 0 0 4 4" />
    </>
  ),
  instagram: () => (
    <>
      <Rect x={3.5} y={3.5} width={17} height={17} rx={5} />
      <Circle cx={12} cy={12} r={4} />
      <Path d="M17 7h.01" strokeWidth={2.6} />
    </>
  ),
  key: () => (
    <>
      <Circle cx={8} cy={15} r={4} />
      <Path d="M11 12l8.5-8.5M16 7l2.5 2.5" />
    </>
  ),
  link: () => (
    <>
      <Path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
    </>
  ),
  list: () => (
    <>
      <Path d="M8.500 6.500H20M8.500 12H20M8.500 17.500H20M4 6.500h.010M4 12h.010M4 17.500h.010" />
    </>
  ),
  locate: () => (
    <>
      <Circle cx={12} cy={12} r={6.5} />
      <Circle cx={12} cy={12} r={1.5} fill="currentColor" />
      <Path d="M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3" />
    </>
  ),
  lock: () => (
    <>
      <Rect x={5} y={11} width={14} height={9} rx={2.5} />
      <Path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>
  ),
  map: () => (
    <>
      <Path d="M3 6.500l6-2.500 6 2.500 6-2.500v13.500l-6 2.500-6-2.500-6 2.500zM9 4v13.500M15 6.500V20" />
    </>
  ),
  message: () => (
    <>
      <Path d="M4 5h16v11H9l-5 4z" />
    </>
  ),
  minus: () => (
    <>
      <Path d="M5 12h14" />
    </>
  ),
  more: () => (
    <>
      <Path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth={3} />
    </>
  ),
  music: () => (
    <>
      <Circle cx={7} cy={17.5} r={2.5} />
      <Circle cx={17} cy={15.5} r={2.5} />
      <Path d="M9.500 17.500V6l10-2v11.500" />
    </>
  ),
  mute: () => (
    <>
      <Path d="M4 9.500v5h3.500L12 18V6L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5" />
    </>
  ),
  offline: () => (
    <>
      <Path d="M2 8.5a15 15 0 0 1 20 0M5 12a10 10 0 0 1 14 0M8.5 15.5a5 5 0 0 1 7 0M12 19h.01M3 3l18 18" />
    </>
  ),
  page: () => (
    <>
      <Path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6" />
    </>
  ),
  people: () => (
    <>
      <Circle cx={9} cy={8} r={3.5} />
      <Path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6" />
    </>
  ),
  person: () => (
    <>
      <Circle cx={12} cy={8} r={4} />
      <Path d="M4 21c1-4.500 4-6 8-6s7 1.500 8 6" />
    </>
  ),
  phone: () => (
    <>
      <Rect x={7} y={2.5} width={10} height={19} rx={2.5} />
      <Path d="M11 18.5h2" />
    </>
  ),
  photo: () => (
    <>
      <Path d="M4 5h16v14H4zM4 15l4.500-4.500 4 4L15 12l5 5" />
      <Circle cx={15.5} cy={8.5} r={1.5} />
    </>
  ),
  pin: () => (
    <>
      <Path d="M12 21s-7-6-7-11.500a7 7 0 0 1 14 0C19 15 12 21 12 21z" />
      <Circle cx={12} cy={9.5} r={2.5} />
    </>
  ),
  plan: () => (
    <>
      <Rect x={4} y={4} width={16} height={16} rx={3} />
      <Path d="M4 14h7v6M14 4v6h6" />
    </>
  ),
  plus: () => (
    <>
      <Path d="M12 5v14M5 12h14" />
    </>
  ),
  receipt: () => (
    <>
      <Path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6" />
    </>
  ),
  scan: () => (
    <>
      <Path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M7 12h10" />
    </>
  ),
  search: () => (
    <>
      <Circle cx={11} cy={11} r={6.5} />
      <Path d="M16 16l4.500 4.500" />
    </>
  ),
  send: () => (
    <>
      <Path d="M4 12l16-8-6 16-3-7z" />
    </>
  ),
  share: () => (
    <>
      <Path d="M12 15V3M8 7l4-4 4 4M5 12v8h14v-8" />
    </>
  ),
  shield: () => (
    <>
      <Path d="M12 3l7.5 2.8V11c0 4.8-3.2 8.2-7.5 10-4.3-1.8-7.5-5.2-7.5-10V5.8z" />
    </>
  ),
  signOut: () => (
    <>
      <Path d="M10 17l5-5-5-5M15 12H3M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4" />
    </>
  ),
  soundcloud: () => (
    <>
      <Path d="M7 18h10.5a3.5 3.5 0 0 0 .4-7A5.5 5.5 0 0 0 7.3 9.6 4.2 4.2 0 0 0 7 18z" />
    </>
  ),
  spanner: () => (
    <>
      <Path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-.5-.5-2.5z" />
    </>
  ),
  spotify: () => (
    <>
      <Circle cx={12} cy={12} r={9} />
      <Path d="M7.5 9.5c3-1 6.5-.7 9 .8M8 12.6c2.4-.7 5.2-.4 7.2.8M8.6 15.4c1.8-.4 3.8-.2 5.3.6" />
    </>
  ),
  spread: () => (
    <>
      <Path d="M10 4v6H4M14 20v-6h6M10 10L4 4M14 14l6 6" />
    </>
  ),
  star: () => (
    <>
      <Path d="M12 3.500l2.600 5.300 5.800.8-4.200 4.100 1 5.800L12 16.800 6.800 19.500l1-5.800L3.600 9.600l5.800-.8z" />
    </>
  ),
  tag: () => (
    <>
      <Path d="M3 12V4h8l10 10-8 8zM7.5 8.5h.01" />
    </>
  ),
  ticket: () => (
    <>
      <Path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z" />
      <Path d="M14 7v2m0 2v2m0 2v2" />
    </>
  ),
  ticketStub: () => (
    <>
      <Path d="M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4z" />
      <Path d="M14 6.500v2M14 11v2M14 15.500v2" />
    </>
  ),
  undo: () => (
    <>
      <Path d="M8 5L4 9l4 4M4 9h10a5.500 5.500 0 0 1 0 11h-3" />
    </>
  ),
  up: () => (
    <>
      <Path d="M12 19V5M6 11l6-6 6 6" />
    </>
  ),
  venue: () => (
    <>
      <Path d="M4 21V9l8-5 8 5v12M9.500 21v-6h5v6M2.500 21h19" />
    </>
  ),
  youtube: () => (
    <>
      <Rect x={3} y={6} width={18} height={12} rx={4} />
      <Path d="M10.5 9.5v5l4-2.5z" fill="currentColor" />
    </>
  ),
};

export type IconName = keyof typeof SHAPES;

export interface IconProps {
  readonly name: IconName;
  readonly size?: number | string;
  readonly color?: string | undefined;
  readonly weight?: number | string;
  readonly fill?: string | undefined;
  readonly style?: Look | undefined;
}

/** Line icons on a 24 point square. */
export function Icon({
  name,
  size = 24,
  color: own = '#fff',
  weight = 1.8,
  fill = 'none',
  style,
}: IconProps): React.JSX.Element {
  const color = React.useContext(OnOrange) ? '#fff' : own;
  const drawing = (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={fill}
      stroke={color}
      strokeWidth={weight}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {SHAPES[name]()}
    </Svg>
  );
  return style ? (
    <Box quiet style={{ flexShrink: 0, ...style }}>
      {drawing}
    </Box>
  ) : (
    <View aria-hidden style={{ flexShrink: 0 }}>
      {drawing}
    </View>
  );
}
