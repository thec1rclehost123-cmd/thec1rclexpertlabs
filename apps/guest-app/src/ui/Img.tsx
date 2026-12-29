import { Image } from 'expo-image';
import * as React from 'react';

import { pictureOf } from '@/theme/pictures';

import { Box, divide, resolve } from './Box';
import { onWeb } from './style';

import type { Look } from './style';
import type { ImageContentPosition, ImageContentFit } from 'expo-image';

export interface ImgProps {
  readonly src: string | null | undefined;
  readonly style?: Look | undefined;
  readonly label?: string | undefined;
  readonly fit?: string;
  /** Which part to keep when the picture is cropped, such as "50% 30%". */
  readonly at?: string | undefined;
  readonly fade?: string;
  readonly notch?: readonly [number, number];
}

const place = (at: string | undefined): ImageContentPosition => {
  const [x = '50%', y = '50%'] = (at ?? '').split(/\s+/).filter(Boolean);
  const share = (v: string): `${number}%` => (v === '0' ? '0%' : v) as `${number}%`;
  return { left: share(x), top: share(y) };
};

const EFFECTS = /^(animation|transition|filter|mixBlendMode|boxShadow|transform|opacity|shadow)/;

/** A picture. `src` is a name in `theme/pictures.ts` or a web address. */
export function Img({
  src,
  style,
  label,
  fit = 'cover',
  at,
  fade,
  notch,
}: ImgProps): React.JSX.Element | null {
  if (!src) return null;
  const picture = pictureOf(src);
  const look: Look =
    (style?.height === undefined || style.height === 'auto') &&
    style?.inset === undefined &&
    style?.aspectRatio === undefined &&
    picture.ratio
      ? { ...style, height: undefined, aspectRatio: picture.ratio }
      : (style ?? {});
  const shared = {
    source: picture.source,
    contentFit: fit as ImageContentFit,
    contentPosition: place(at),
    ...(label ? { accessibilityLabel: label, accessible: true } : { 'aria-hidden': true }),
  };
  if (!fade && !notch && !Object.keys(look).some((key) => EFFECTS.test(key)))
    return <Image {...shared} style={resolve(look)} />;
  const soft = /blur\(([\d.]+)px\)/.exec(typeof look.filter === 'string' ? look.filter : '');
  const [, inside] = divide(resolve(look));
  const { boxShadow: _shadow, ...rest } = inside;
  return (
    <Box style={look} {...(fade ? { fade } : null)} {...(notch ? { notch } : null)}>
      <Image
        {...shared}
        {...(soft && !onWeb ? { blurRadius: Number(soft[1]) * 1.6 } : null)}
        style={{ width: '100%', height: '100%', ...rest }}
      />
    </Box>
  );
}
