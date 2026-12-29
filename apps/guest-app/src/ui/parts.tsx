import * as React from 'react';
import { PanResponder, View } from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import Svg, { Defs, Line, LinearGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';

import { BARS } from './bars';
import { Box, resolve } from './Box';
import { calm } from './calm';
import { onWeb } from './style';
import { T } from './T';

import type { Look } from './style';

export interface GridProps {
  readonly children?: React.ReactNode;
  readonly style?: Look | undefined;
  /** How many equal columns, or one entry a column: a width, "fill" or "fit". */
  readonly cols: number | readonly (number | string)[];
  readonly gap?: unknown;
  readonly rowGap?: unknown;
  readonly label?: string | undefined;
  readonly quiet?: boolean;
}

const cells = (children: React.ReactNode): React.ReactNode[] =>
  React.Children.toArray(children).flatMap((child) =>
    React.isValidElement<{ children?: React.ReactNode }>(child) && child.type === React.Fragment
      ? cells(child.props.children)
      : [child],
  );

/** Rows of equal cells. */
export function Grid({
  children,
  style,
  cols,
  gap = 0,
  rowGap,
  label,
  quiet,
}: GridProps): React.JSX.Element {
  const list = cells(children);
  const plan = typeof cols === 'number' ? Array.from({ length: cols }, () => 'fill') : cols;
  const n = plan.length;
  const spanOf = (cell: React.ReactNode): number =>
    React.isValidElement<{ span?: number }>(cell) ? Math.min(n, cell.props.span ?? 1) : 1;
  const rows: React.ReactNode[][] = [];
  let room = 0;
  for (const cell of list) {
    if (room < spanOf(cell)) {
      rows.push([]);
      room = n;
    }
    rows[rows.length - 1]?.push(cell);
    room -= spanOf(cell);
  }
  const width = Number(gap);
  const { alignItems, ...box } = style ?? {};
  // Each cell of an equal grid starts at the same share of the row, whatever its neighbours span.
  const cell = (kind: number | string | undefined, span: number): object | null =>
    typeof kind === 'number'
      ? { width: kind }
      : kind === 'fill'
        ? { flexGrow: span, flexShrink: 1, flexBasis: (span - 1) * width, minWidth: 0 }
        : null;
  return (
    <Box
      style={{ justifyContent: 'center', ...box, gap: Number(rowGap ?? gap) }}
      {...(label === undefined ? null : { label })}
      {...(quiet ? { quiet } : null)}
    >
      {rows.map((row, r) => (
        <View
          key={r}
          style={{
            flexDirection: 'row',
            columnGap: width,
            alignItems: alignItems as 'center' | undefined,
          }}
        >
          {row.map((item, i) => (
            <View key={i} style={cell(plan[i], spanOf(item))}>
              {item}
            </View>
          ))}
          {/* An unfinished last row keeps its cells the same width. */}
          {typeof cols === 'number' && row.reduce<number>((sum, item) => sum + spanOf(item), 0) < n
            ? Array.from(
                { length: n - row.reduce<number>((sum, item) => sum + spanOf(item), 0) },
                (_, i) => <View key={`rest${String(i)}`} style={cell('fill', 1)} />,
              )
            : null}
        </View>
      ))}
    </Box>
  );
}

/** Opens and closes with its own height. */
export function Reveal({
  children,
  open,
}: {
  readonly children?: React.ReactNode;
  readonly open: boolean;
}): React.JSX.Element {
  const [tall, setTall] = React.useState(0);
  return (
    <Box
      style={{
        height: open ? tall : 0,
        overflow: 'hidden',
        transition: 'height .25s cubic-bezier(.2,.8,.2,1)',
      }}
      {...(open ? null : { quiet: true })}
    >
      <View
        style={{ position: 'absolute', left: 0, right: 0, top: 0 }}
        onLayout={(e) => {
          setTall(e.nativeEvent.layout.height);
        }}
      >
        {children}
      </View>
    </Box>
  );
}

/** A dashed line along one edge of a box. */
export function Dash({
  edge,
  width,
  color,
}: {
  readonly edge: string;
  readonly width: number;
  readonly color: string;
}): React.JSX.Element {
  const upright = edge === 'left' || edge === 'right';
  return (
    <View
      aria-hidden
      pointerEvents="none"
      style={[
        { position: 'absolute' },
        upright ? { top: 0, bottom: 0, width } : { left: 0, right: 0, height: width },
        { [edge]: 0 },
      ]}
    >
      <Svg width="100%" height="100%">
        <Line
          x1={upright ? width / 2 : 0}
          y1={upright ? 0 : width / 2}
          x2={upright ? width / 2 : '100%'}
          y2={upright ? '100%' : width / 2}
          stroke={color}
          strokeWidth={width}
          strokeDasharray={`${width * 3} ${width * 3}`}
        />
      </Svg>
    </View>
  );
}

export interface BarcodeProps {
  readonly code: number;
  readonly box: readonly [number, number];
  readonly width: number | string;
  readonly height: number | string;
  readonly color: string;
  readonly style?: Look | undefined;
}

export function Barcode({
  code,
  box,
  width,
  height,
  color,
  style,
}: BarcodeProps): React.JSX.Element {
  return (
    <Svg
      width={width}
      height={height}
      viewBox={`0 0 ${box[0]} ${box[1]}`}
      preserveAspectRatio="none"
      style={resolve(style)}
      aria-hidden
    >
      {(BARS[code] ?? []).map(([x, w]) => (
        <Rect key={x} x={x} y={0} width={w} height={box[1]} fill={color} />
      ))}
    </Svg>
  );
}

export interface NumProps {
  readonly value: string | number | null | undefined;
  readonly style?: Look | undefined;
}

const amount = (text: string): number => Number(text.replace(/[^0-9]/g, '')) || 0;

/** A number whose changed digits all swap at the same moment: up when it grows, down when it shrinks. */
export function Num({ value, style }: NumProps): React.JSX.Element {
  const now = String(value ?? '');
  const [seen, setSeen] = React.useState({ now, was: now });
  if (seen.now !== now) setSeen({ now, was: seen.now });
  const { was } = seen;
  const up = amount(now) >= amount(was);
  const enter = up ? FadeInDown : FadeInUp;
  return (
    <View
      aria-hidden
      style={{
        flexDirection: 'row',
        justifyContent:
          style?.textAlign === 'center'
            ? 'center'
            : style?.textAlign === 'right'
              ? 'flex-end'
              : 'flex-start',
      }}
    >
      {now.split('').map((digit, i) => {
        const place = now.length - i;
        const changed = was !== now && was[was.length - place] !== digit;
        return (
          <Animated.View
            key={`${place}-${digit}`}
            {...(changed && !calm() ? { entering: enter.duration(240) } : null)}
          >
            <T style={{ fontVariant: ['tabular-nums'], ...style }}>{digit}</T>
          </Animated.View>
        );
      })}
    </View>
  );
}

export interface SliderProps {
  readonly label?: string | undefined;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly value: number;
  readonly track?: string | undefined;
  readonly onChange: (value: number) => void;
}

export function Slider({ label, min, max, step, value, onChange }: SliderProps): React.JSX.Element {
  const [wide, setWide] = React.useState(1);
  const from = React.useRef(0);
  const live = React.useRef({ wide, min, max, step, value, onChange });
  React.useEffect(() => {
    live.current = { wide, min, max, step, value, onChange };
  });
  // eslint-disable-next-line react-hooks/refs -- Runs on a drag, not while drawing.
  const [drag] = React.useState(() => {
    const move = (x: number): void => {
      const s = live.current;
      const share = Math.min(1, Math.max(0, (x - 15) / (s.wide - 30)));
      const next = s.min + Math.round((share * (s.max - s.min)) / s.step) * s.step;
      if (next !== s.value) s.onChange(next);
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        from.current = e.nativeEvent.locationX;
        move(from.current);
      },
      onPanResponderMove: (_, g) => {
        move(from.current + g.dx);
      },
    });
  });
  const share = (value - min) / (max - min);
  const nudge = (by: number): void => {
    onChange(Math.min(max, Math.max(min, value + by * step)));
  };
  return (
    <View
      {...drag.panHandlers}
      style={{ height: 44, justifyContent: 'center' }}
      accessible
      role="slider"
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => {
        nudge(e.nativeEvent.actionName === 'increment' ? 1 : -1);
      }}
      onLayout={(e) => {
        setWide(e.nativeEvent.layout.width);
      }}
    >
      <View
        pointerEvents="none"
        style={{ height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,.2)' }}
      >
        <View
          style={{
            width: 15 + share * (wide - 30),
            height: 6,
            borderRadius: 3,
            backgroundColor: '#FF4400',
          }}
        />
      </View>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: share * (wide - 30),
          width: 30,
          height: 30,
          borderRadius: 15,
          backgroundColor: '#fff',
          boxShadow: '0 2px 10px rgba(0,0,0,.6)',
        }}
      />
    </View>
  );
}

export interface GradientTextProps {
  readonly children?: React.ReactNode;
  readonly style?: Look | undefined;
  readonly quiet?: boolean;
  readonly label?: string | undefined;
  /** Colour and place of each stop, top to bottom. */
  readonly colors: string;
}

/** One line of lettering filled with a gradient. */
export function GradientText({
  children,
  style,
  colors,
  label,
  quiet,
}: GradientTextProps): React.JSX.Element {
  if (onWeb)
    return (
      <T
        heading
        style={
          {
            ...style,
            backgroundImage: colors,
            backgroundClip: 'text',
            color: 'transparent',
          } as Look
        }
        {...(quiet ? { quiet } : null)}
        {...(label === undefined ? null : { label })}
      >
        {children}
      </T>
    );
  const size = Number(style?.fontSize ?? 16);
  const stops = [...colors.matchAll(/(#[0-9a-f]{3,8}) ([\d.]+)%/gi)];
  const {
    color: _color,
    fontSize: _size,
    lineHeight,
    letterSpacing: _gap,
    fontFamily,
    fontWeight: _weight,
    textAlign: _align,
    ...place
  } = style ?? {};
  return (
    <Box
      style={{ height: Number(lineHeight ?? size), ...place }}
      label={label ?? (typeof children === 'string' ? children : '')}
    >
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="ink" x1="0" y1="0" x2="0" y2="1">
            {stops.map((s) => (
              <Stop key={s[2]} offset={`${s[2] ?? '0'}%`} stopColor={s[1] ?? '#fff'} />
            ))}
          </LinearGradient>
        </Defs>
        <SvgText
          x="50%"
          y={size * 0.88}
          textAnchor="middle"
          fontSize={size}
          {...(fontFamily ? { fontFamily: String(fontFamily) } : null)}
          fill="url(#ink)"
        >
          {children}
        </SvgText>
      </Svg>
    </Box>
  );
}
