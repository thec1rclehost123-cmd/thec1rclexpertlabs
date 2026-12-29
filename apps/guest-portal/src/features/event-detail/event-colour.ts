/** Used until a poster's own colour is known, and when it can't be read. */
export const FALLBACK_EVENT_COLOUR = '#7a2a0c';
/** Nights that are over or cancelled. */
export const QUIET_EVENT_COLOUR = '#2e2e2e';

const HUE_BUCKETS = 24;
/** White text has to stay easy to read on the colour. */
const MIN_WHITE_CONTRAST = 7;

function toHsl(red: number, green: number, blue: number): [number, number, number] {
  const r = red / 255;
  const g = green / 255;
  const b = blue / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lightness = (max + min) / 2;
  const range = max - min;
  if (range === 0) return [0, 0, lightness];
  const saturation = range / (1 - Math.abs(2 * lightness - 1));
  const sector =
    max === r ? ((g - b) / range + 6) % 6 : max === g ? (b - r) / range + 2 : (r - g) / range + 4;
  return [sector * 60, saturation, lightness];
}

function toRgb(hue: number, saturation: number, lightness: number): [number, number, number] {
  const reach = saturation * Math.min(lightness, 1 - lightness);
  const channel = (offset: number) => {
    const at = (offset + hue / 30) % 12;
    return Math.round(255 * (lightness - reach * Math.max(-1, Math.min(at - 3, 9 - at, 1))));
  };
  return [channel(0), channel(8), channel(4)];
}

export function contrastWithWhite([red, green, blue]: readonly [number, number, number]): number {
  const linear = (value: number) => {
    const part = value / 255;
    return part <= 0.040_45 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  };
  return 1.05 / (0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue) + 0.05);
}

/** True when a poster is so light that its glow would wash out white text. */
export function isPalePoster(pixels: ArrayLike<number>): boolean {
  let total = 0;
  let seen = 0;
  for (let index = 0; index + 3 < pixels.length; index += 4) {
    if ((pixels[index + 3] ?? 0) < 128) continue;
    seen += 1;
    total +=
      0.2126 * (pixels[index] ?? 0) +
      0.7152 * (pixels[index + 1] ?? 0) +
      0.0722 * (pixels[index + 2] ?? 0);
  }
  return seen > 0 && total / seen > 125;
}

/** Picks the poster's strongest colour and darkens it enough to carry white text. */
export function pickEventColour(pixels: ArrayLike<number>): string {
  const buckets = Array.from({ length: HUE_BUCKETS }, () => ({
    weight: 0,
    x: 0,
    y: 0,
    s: 0,
    l: 0,
  }));
  let seen = 0;
  let colourful = 0;
  for (let index = 0; index + 3 < pixels.length; index += 4) {
    if ((pixels[index + 3] ?? 0) < 128) continue;
    seen += 1;
    const [hue, saturation, lightness] = toHsl(
      pixels[index] ?? 0,
      pixels[index + 1] ?? 0,
      pixels[index + 2] ?? 0,
    );
    // Near-black, near-white and grey pixels say nothing about the colour of the night.
    const weight = saturation * (1 - Math.abs(2 * lightness - 1));
    if (weight < 0.12) continue;
    const bucket = buckets[Math.floor((hue / 360) * HUE_BUCKETS) % HUE_BUCKETS];
    if (!bucket) continue;
    colourful += 1;
    const angle = (hue * Math.PI) / 180;
    bucket.weight += weight;
    bucket.x += Math.cos(angle) * weight;
    bucket.y += Math.sin(angle) * weight;
    bucket.s += saturation * weight;
    bucket.l += lightness * weight;
  }
  if (seen === 0) return FALLBACK_EVENT_COLOUR;
  if (colourful / seen < 0.04) return '#22242a';

  const best = buckets.reduce((top, bucket) => (bucket.weight > top.weight ? bucket : top));
  const hue = ((Math.atan2(best.y, best.x) * 180) / Math.PI + 360) % 360;
  const saturation = Math.min(0.88, Math.max(0.5, best.s / best.weight));
  let lightness = Math.min(0.34, Math.max(0.16, best.l / best.weight));
  let rgb = toRgb(hue, saturation, lightness);
  while (contrastWithWhite(rgb) < MIN_WHITE_CONTRAST && lightness > 0.08) {
    lightness -= 0.01;
    rgb = toRgb(hue, saturation, lightness);
  }
  return `#${rgb.map((value) => value.toString(16).padStart(2, '0')).join('')}`;
}
