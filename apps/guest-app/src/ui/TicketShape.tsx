import * as React from 'react';
import { View } from 'react-native';
import Svg, { ClipPath, Defs, Path } from 'react-native-svg';

export interface Cut {
  readonly notch?: readonly [number, number] | undefined;
  readonly hole?: number | undefined;
  readonly zigzag?: boolean | undefined;
  readonly fade?: string | undefined;
  readonly clip?: string | undefined;
}

const torn = (clip: string, w: number, h: number): string => {
  const points = [...clip.matchAll(/([\d.]+)%? ([\d.]+)%?/g)];
  return `M${points.map((p) => `${(Number(p[1]) * w) / 100} ${(Number(p[2]) * h) / 100}`).join('L')}Z`;
};

const outline = ({ notch, hole, zigzag }: Cut, w: number, h: number): string => {
  if (notch) {
    const [r, y] = notch;
    const R = String(r);
    return `M0 0H${w}V${y - r}A${R} ${R} 0 0 0 ${w} ${y + r}V${h}H0V${y + r}A${R} ${R} 0 0 0 0 ${y - r}Z`;
  }
  if (hole) {
    const R = String(hole);
    return `M0 0H${w / 2 - hole}A${R} ${R} 0 0 0 ${w / 2 + hole} 0H${w}V${h}H0Z`;
  }
  if (zigzag) {
    const teeth = Math.max(1, Math.round(w / 16));
    const step = w / teeth;
    let d = `M0 0H${w}V${h - 8}`;
    for (let i = teeth; i > 0; i -= 1) d += `L${(i - 0.5) * step} ${h}L${(i - 1) * step} ${h - 8}`;
    return `${d}Z`;
  }
  return `M0 0H${w}V${h}H0Z`;
};

/** The shape a ticket is cut to. Used as a mask, so only where it is solid matters. */
export function TicketShape(cut: Cut): React.JSX.Element {
  const [size, setSize] = React.useState({ w: 0, h: 0 });
  if (cut.fade)
    return <View style={{ flex: 1, backgroundImage: cut.fade.replace(/#000 0,/, '#000 0%,') }} />;
  return (
    <View
      style={{ flex: 1 }}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        setSize({ w: width, h: height });
      }}
    >
      {size.w ? (
        <Svg width={size.w} height={size.h}>
          {cut.clip ? (
            <Defs>
              <ClipPath id="torn">
                <Path d={torn(cut.clip, size.w, size.h)} />
              </ClipPath>
            </Defs>
          ) : null}
          <Path
            d={outline(cut, size.w, size.h)}
            fill="#000"
            {...(cut.clip ? { clipPath: 'url(#torn)' } : null)}
          />
        </Svg>
      ) : null}
    </View>
  );
}

/** The same cut for browsers. */
TicketShape.css = ({ notch, hole, zigzag, fade, clip }: Cut): object => {
  if (clip) return { clipPath: clip, ...TicketShape.css({ notch, hole, zigzag, fade }) };
  if (fade) return { maskImage: fade };
  if (notch) {
    const [r, y] = notch;
    const bite = (x: string, side: string): string =>
      `radial-gradient(circle ${r}px at ${x} ${y}px,transparent 96%,#000) ${side}/51% 100% no-repeat`;
    return { mask: `${bite('0', 'left')},${bite('100%', 'right')}` };
  }
  if (hole) return { mask: `radial-gradient(circle ${hole}px at 50% 0,transparent 96%,#000)` };
  if (zigzag)
    return {
      mask: 'linear-gradient(#000 0 0) 0 0/100% calc(100% - 7px) no-repeat,conic-gradient(from -45deg at 50% 100%,#000 0 90deg,transparent 0) 0 100%/16px 8px repeat-x',
    };
  return {};
};
