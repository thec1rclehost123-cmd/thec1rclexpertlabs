import { EV } from './events';

import type { Sample } from './demo';

const LAMP = {
  id: 'lamp',
  name: 'Red Lamp',
  img: 'img/poster-red-lamp.jpg',
  col: '#A90A1F',
  date: 'Sat, 19 Dec',
  long: 'Saturday, 19 December',
  time: '10 PM',
  venue: 'The Basement',
  area: 'Koregaon Park',
  price: 899,
  host: 'THE C1RCLE',
  lamp: true,
};

/** ₹1,499 */
export const rupees = (amount: number): string => `₹${amount.toLocaleString('en-IN')}`;

/** A darker version of a poster's colour. */
export const darker = (hex: string, by: number): string => {
  const n = parseInt(hex.slice(1), 16);
  const part = (v: number): string =>
    Math.round(v * by)
      .toString(16)
      .padStart(2, '0');
  return `#${part(n >> 16)}${part((n >> 8) & 255)}${part(n & 255)}`;
};

const near = (amount: number, step: number): number =>
  Math.max(step, Math.round(amount / step) * step) - 1;

/** Sample prices for general, couple, VIP and early bird. The real ones come with the event. */
export const pricesOf = (price: number, lamp = false): [number, number, number, number] =>
  lamp
    ? [899, 1599, 2499, 699]
    : [price, near(price * 1.78, 50), near(price * 2.78, 100), near(price * 0.78, 50)];

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** Sample rule: refunds can be asked for until the same time the day before. */
const refundRule = (date: string, time: string, price: number): string => {
  if (!price) return 'Free entry, nothing to refund.';
  const day = DAYS.indexOf(date.slice(0, 3));
  const before = NAMES[(day + 6) % 7] ?? 'the day before';
  return `You can ask until ${before}, ${time}. The booking fee is not refunded.`;
};

/** Everything the booking screens show about an event: its colours, dates and prices. */
export const eventFor = (given: Sample): Sample => {
  const found = typeof given === 'string' ? EV[given] : given;
  const own = found && typeof found === 'object' ? found : null;
  const e = { ...LAMP, ...own };
  if (own && !own.lamp) e.lamp = false;
  const P = pricesOf(e.price, e.lamp);
  const { col } = e;
  return {
    ...e,
    notLamp: !e.lamp,
    plain: !e.lamp && !e.ttl,
    grad: `linear-gradient(180deg,${col} 0%,${darker(col, 0.72)} 30%,${darker(col, 0.34)} 64%,#000)`,
    grad2: `linear-gradient(180deg,${col} 0%,${darker(col, 0.72)} 26%,${darker(col, 0.34)} 56%,#000 88%)`,
    dark: darker(col, 0.55),
    deep: darker(col, 0.16),
    when: `${e.date}, ${e.time}`,
    refund: e.refund ?? refundRule(String(e.date), String(e.time), Number(e.price)),
    P,
    pga: P[0] ? rupees(P[0]) : 'Free, 1 per person',
    pcp: rupees(P[1]),
    pvip: rupees(P[2]),
    peb: rupees(P[3]),
  };
};
