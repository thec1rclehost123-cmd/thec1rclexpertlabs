import { Dimensions, Platform } from 'react-native';
import { cubicBezier } from 'react-native-reanimated';

import { keyframes } from '@/theme/keyframes';

import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';

type Raw = string | number | null | undefined;

type NativeLook = ViewStyle & TextStyle & ImageStyle;

/**
 * React Native styles plus the few short forms the design uses:
 * `background` (colour or gradient), `animation` and `transition` (CSS text, with the names in
 * `theme/keyframes.ts`), `textShadow`, and lengths that may arrive as text such as "12px".
 */
export type Look = { [K in keyof NativeLook]?: NativeLook[K] | Raw } & {
  background?: Raw;
  animation?: Raw;
  transition?: Raw;
  textShadow?: Raw;
  visibility?: Raw;
  /** CSS text: "1px solid #fff". */
  border?: Raw;
  animationDelay?: Raw;
};

type Flat = Record<string, unknown>;

/** Phone height share, 0 to 100. */
export const vh = (share: number): number => (Dimensions.get('window').height * share) / 100;

const px = (text: string): string | number => {
  const s = text.trim();
  if (/^-?[\d.]+(px)?$/.test(s)) return parseFloat(s);
  return s;
};

const split = (text: string, by: RegExp): string[] => {
  const out: string[] = [];
  let depth = 0;
  let part = '';
  for (const c of text) {
    if (c === '(') depth += 1;
    if (c === ')') depth -= 1;
    if (depth === 0 && by.test(c)) {
      if (part) out.push(part);
      part = '';
    } else part += c;
  }
  if (part) out.push(part);
  return out;
};

/** React Native needs a unit on every colour stop: "red 0" becomes "red 0%". */
const gradient = (text: string): string =>
  text
    .replace(/([\s])0(?=\s*[,)])/g, '$10%')
    .replace(/#([0-9a-f]{3})0\b(?=[\s,)])/gi, 'rgba(0,0,0,0)');

const paint = (value: Raw, out: Flat): void => {
  if (value === null || value === undefined) return;
  const text = String(value);
  if (text === 'none') {
    out['backgroundColor'] = 'transparent';
    return;
  }
  if (!text.includes('gradient(')) {
    out['backgroundColor'] = text;
    return;
  }
  const layers = split(text, /,/).map((s) => s.trim());
  const last = layers[layers.length - 1] ?? '';
  if (!last.includes('gradient(')) {
    out['backgroundColor'] = last;
    layers.pop();
  }
  out['backgroundImage'] = gradient(layers.join(', '));
};

const seconds = (text: string): number =>
  text.endsWith('ms') ? parseFloat(text) : parseFloat(text) * 1000;
const isTime = (text: string): boolean => /^-?[\d.]+m?s$/.test(text);
const curve = (text: string): unknown => {
  const m = /^cubic-bezier\((.+)\)$/.exec(text);
  if (!m?.[1]) return text;
  const [a = 0, b = 0, c = 1, d = 1] = m[1].split(',').map(Number);
  return cubicBezier(a, b, c, d);
};
const isCurve = (text: string): boolean => /^(cubic-bezier\(|steps\(|ease|linear)/.test(text);

const animate = (text: string, out: Flat): void => {
  if (!text || text === 'none') return;
  const [first] = split(text, /,/);
  let delay: number | undefined;
  let duration: number | undefined;
  for (const word of split(first ?? '', /\s/)) {
    if (isTime(word)) {
      if (duration === undefined) duration = seconds(word);
      else delay = seconds(word);
    } else if (isCurve(word)) out['animationTimingFunction'] = curve(word);
    else if (word === 'infinite') out['animationIterationCount'] = 'infinite';
    else if (/^(both|forwards|backwards)$/.test(word)) out['animationFillMode'] = word;
    else if (/^(alternate|reverse|normal)/.test(word)) out['animationDirection'] = word;
    else if (/^\d+$/.test(word)) out['animationIterationCount'] = Number(word);
    else if (word in keyframes) out['animationName'] = keyframes[word];
  }
  if (!out['animationName']) return;
  out['animationDuration'] = duration ?? 0;
  if (delay) out['animationDelay'] = delay;
};

const MOVES: Record<string, string | null> = {
  background: 'backgroundColor',
  'background-color': 'backgroundColor',
  'border-color': 'borderColor',
  border: 'borderColor',
  'box-shadow': 'boxShadow',
  visibility: null,
  'grid-template-rows': null,
  filter: null,
};

const moveOver = (text: string, out: Flat): void => {
  if (!text || text === 'none') return;
  const names: string[] = [];
  const times: number[] = [];
  const waits: number[] = [];
  const curves: unknown[] = [];
  for (const part of split(text, /,/)) {
    const [name = '', ...rest] = split(part.trim(), /\s/);
    const to = name in MOVES ? MOVES[name] : name;
    if (!to) continue;
    const spans = rest.filter(isTime).map(seconds);
    names.push(to);
    times.push(spans[0] ?? 0);
    waits.push(spans[1] ?? 0);
    curves.push(curve(rest.find(isCurve) ?? 'ease'));
  }
  if (!names.length) return;
  out['transitionProperty'] = names;
  out['transitionDuration'] = times;
  out['transitionDelay'] = waits;
  out['transitionTimingFunction'] = curves;
};

const MOVE_ARGS: Record<string, string[]> = {
  translate: ['translateX', 'translateY'],
  translate3d: ['translateX', 'translateY'],
  scale: ['scale'],
};
/** "translate(4px,2px) rotate(3deg)" as the list React Native animates. */
export const moves = (text: string): Record<string, string | number>[] => {
  const out: Record<string, string | number>[] = [];
  for (const m of text.matchAll(/(\w+)\(([^)]*)\)/g)) {
    const name = m[1] ?? '';
    const args = (m[2] ?? '').split(',').map(px);
    if (name === 'scale' && args.length === 2)
      out.push({ scaleX: args[0] ?? 1 }, { scaleY: args[1] ?? 1 });
    else
      (MOVE_ARGS[name] ?? [name]).forEach((key, i) => {
        const v = args[i];
        if (v !== undefined) out.push({ [key]: /^(rotate|skew)/.test(key) ? String(v) : v });
      });
  }
  return out;
};

const shade = (text: string, out: Flat): void => {
  const [first = ''] = split(text, /,/);
  const words = split(first.trim(), /\s/);
  const sizes = words.filter((w) => /^-?[\d.]+(px)?$/.test(w)).map(parseFloat);
  out['textShadowOffset'] = { width: sizes[0] ?? 0, height: sizes[1] ?? 0 };
  out['textShadowRadius'] = sizes[2] ?? 0;
  out['textShadowColor'] = words.find((w) => !/^-?[\d.]+(px)?$/.test(w)) ?? '#000';
};

const SIDES = ['Top', 'Right', 'Bottom', 'Left'] as const;
const around = (name: string, text: string, out: Flat): void => {
  const v = split(text, /\s/).map(px);
  const all = [v[0], v[1] ?? v[0], v[2] ?? v[0], v[3] ?? v[1] ?? v[0]];
  SIDES.forEach((side, i) => {
    out[name + side] = all[i];
  });
};

/** Turns a Look into plain React Native style. */
export const plain = (look: Look | undefined): Flat => {
  const out: Flat = {};
  if (!look) return out;
  for (const [key, value] of Object.entries(look)) {
    if (value === undefined || value === null) continue;
    const text = typeof value === 'string' || typeof value === 'number' ? String(value) : '';
    if (key === 'background') paint(value as Raw, out);
    else if (key === 'animation') animate(text, out);
    else if (key === 'transition') moveOver(text, out);
    else if (key === 'border') {
      const [width = '0', line = 'solid', color = '#000'] = split(text, /\s/);
      out['borderWidth'] = parseFloat(width) || 0;
      if (parseFloat(width)) {
        out['borderStyle'] = line;
        out['borderColor'] = color;
      }
    } else if (key === 'textShadow') shade(text, out);
    else if (key === 'visibility') {
      if (value === 'hidden') out['opacity'] = 0;
    } else if ((key === 'margin' || key === 'padding') && typeof value === 'string')
      around(key, value, out);
    else if (key === 'transform' && typeof value === 'string') {
      if (value !== 'none') out['transform'] = moves(value);
    } else if (key === 'fontWeight') out[key] = text;
    else if (key === 'filter' && value === 'none') continue;
    else if (key === 'boxShadow' && value === 'none') continue;
    else if (key === 'borderRadius' && typeof value === 'string' && /\s/.test(value)) {
      const [a, b = a, c = a, d = b] = split(value, /\s/).map(px);
      out['borderTopLeftRadius'] = a;
      out['borderTopRightRadius'] = b;
      out['borderBottomRightRadius'] = c;
      out['borderBottomLeftRadius'] = d;
    } else if (typeof value === 'string' && /^-?[\d.]+(px)?$/.test(value))
      out[key] = parseFloat(value);
    else out[key] = value;
  }
  return out;
};

export const isMoving = (style: Flat): boolean =>
  'animationName' in style || 'transitionProperty' in style;

export const onWeb = Platform.OS === 'web';

/** The phone's own font, for text inside drawings. */
export const systemFont = onWeb ? '-apple-system, system-ui, sans-serif' : 'System';

const FAMILY: Record<string, string> = {
  'Instrument Serif': 'InstrumentSerif',
};
/** Font names as loaded in `theme/fonts.ts`: "Six Caps" is "SixCaps". */
export const family = (name: string): string => FAMILY[name] ?? name.replace(/ /g, '');

const written: Record<string, Look> = {};
/** The lettering of an event name, kept as CSS text with the event: "font-family:'Anton';font-size:46px". */
export const lettering = (text: string | null | undefined): Look => {
  if (!text) return {};
  const known = written[text];
  if (known) return known;
  const raw: Record<string, string> = {};
  for (const part of text.split(/;(?![^(]*\))/)) {
    const at = part.indexOf(':');
    if (at > 0) raw[part.slice(0, at).trim()] = part.slice(at + 1).trim();
  }
  const out: Record<string, unknown> = {};
  const size = parseFloat(raw['font-size'] ?? '16');
  const unit = raw['font-size']?.endsWith('cqw') ? 'cqw' : '';
  const sized = (value: number): string | number => (unit ? `${text}${unit}` : value);
  for (const [key, value] of Object.entries(raw)) {
    if (key === 'font-family')
      out['fontFamily'] = family((value.split(',')[0] ?? '').replace(/['"]/g, '').trim());
    else if (key === 'line-height')
      out['lineHeight'] = value.endsWith('px')
        ? parseFloat(value)
        : sized(Math.round(parseFloat(value) * size * 10) / 10);
    else if (key === 'letter-spacing')
      out['letterSpacing'] = value.endsWith('em')
        ? sized(parseFloat(value) * size)
        : parseFloat(value);
    else {
      const name = key.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
      out[name] = px(value);
    }
  }
  const look = out as Look;
  written[text] = look;
  return look;
};
