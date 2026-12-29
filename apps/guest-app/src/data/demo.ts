import { nav } from '@/nav/nav';

import type { GoOptions } from '@/nav/nav';

/*
 * The pretend server. SAMPLE DATA ONLY: replace each function here with the real API.
 * Nothing is kept after the app closes. `docs/design-screens.md` lists the address each one becomes.
 */

/* eslint-disable @typescript-eslint/no-explicit-any -- Sample records have no agreed shape until the API gives them one. */
export type Sample = any;

interface Data {
  tickets: Sample[];
  saved: string[];
  me: Sample;
  set: Record<string, Sample>;
}

const data: Data = {
  tickets: [],
  saved: ['laser', 'nosig', 'afro', 'eclipse', 'aqua', 'neon'],
  me: null,
  set: {},
};
let current: Sample = null;
const followers = new Set<() => void>();

export const demo = {
  /** The event behind each open event page, by id. */
  shown: {} as Record<string, Sample>,
  /** The sample week starts on Monday 14 December 2026. */
  today: { dow: 0, label: 'MON 14', day: 'Monday' },

  go: (name: string, options?: GoOptions): void => {
    nav.go(name, options);
  },
  /** The event being booked. Null means Red Lamp. */
  curEv: (...event: Sample[]): Sample => {
    if (event.length) current = event[0] ?? null;
    return current;
  },

  /* Bookings: POST /orders, GET /me/tickets */
  book: (ticket: Sample): void => {
    data.tickets.unshift({ ...ticket, id: `${String(Date.now())}-${String(data.tickets.length)}` });
    nav.reload('Tickets');
  },
  tickets: (): Sample[] => data.tickets,
  dropTicket: (match: (ticket: Sample) => boolean): void => {
    data.tickets = data.tickets.filter((t) => !match(t));
    nav.reload('Tickets');
  },

  /* Saved events */
  saved: ((id?: string) => (id ? data.saved.includes(id) : [...data.saved])) as Sample,
  save: (id: string, on: boolean): void => {
    data.saved = data.saved.filter((x) => x !== id);
    if (on) data.saved.push(id);
  },

  /* Follows: venue, host and "artist:" ids */
  following: (id: string): boolean => data.set[`follow:${id}`] ?? (id === 'kila' || id === 'dist'),
  follow: (id: string, on: boolean): void => {
    data.set[`follow:${id}`] = on;
    followers.forEach((tell) => {
      tell();
    });
  },
  onFollow: (tell: () => void): (() => void) => {
    followers.add(tell);
    return () => followers.delete(tell);
  },

  /* Profile and settings */
  me: (): Sample => data.me,
  setMe: (me: Sample): void => {
    data.me = me;
    nav.reload('Profile');
  },
  get: (key: string): Sample => data.set[key],
  set: (key: string, value: Sample): void => {
    data.set[key] = value;
  },
};
