import { ORDER, rs, dayOf, eventOf } from './events.js';

// Venues, hosts, artists and scenes, from the app. Stats only where the app has them.
export const VN = {
  base: {
    n: 'The Basement',
    a: 'Koregaon Park',
    img: '/design-assets/img/basement.webp',
    pos: '50% 40%',
    line: 'Low ceiling, red room, no photos at the decks.',
    st: [
      ['148', 'Nights'],
      ['9.6K', 'Followers'],
      ['350', 'Capacity'],
    ],
    fr: 'Tara, Kabir and 8 more friends follow',
  },
  kila: {
    n: 'Kila Hall',
    a: 'Camp',
    img: '/design-assets/img/gold.webp',
    pos: '50% 30%',
    line: 'A round hall with the booth in the middle.',
    st: [
      ['92', 'Nights'],
      ['14.1K', 'Followers'],
      ['1,200', 'Capacity'],
    ],
    fr: 'Kabir, Isha and 5 more friends follow',
  },
  glass: {
    n: 'Glasshouse',
    a: 'Baner',
    img: '/design-assets/img/disco.webp',
    pos: '40% 0',
    line: 'Plants, glass roof, one very big disco ball.',
    st: [
      ['57', 'Nights'],
      ['7.3K', 'Followers'],
      ['500', 'Capacity'],
    ],
    fr: 'Meher, Tara and 3 more friends follow',
  },
  sub: {
    n: 'Substation',
    a: 'Mundhwa',
    img: '/design-assets/img/laser.webp',
    pos: '50% 40%',
    line: 'An old power station with the cables still up.',
    st: [
      ['33', 'Nights'],
      ['5.8K', 'Followers'],
      ['700', 'Capacity'],
    ],
    fr: 'Riya, Arya and 4 more friends follow',
  },
  bunker: { n: 'Bunker X', a: 'Hadapsar', img: '/design-assets/img/stage.webp', pos: '50% 40%' },
  dist: {
    n: 'District Club',
    a: 'Kalyani Nagar',
    img: '/design-assets/img/neon.webp',
    pos: '50% 0',
  },
  pool: { n: 'The Pool Deck', a: 'Baner', img: '/design-assets/img/aqua.webp', pos: '50% 50%' },
  river: {
    n: 'Riverside Deck',
    a: 'Kalyani Nagar',
    img: '/design-assets/img/crowd.webp',
    pos: '50% 60%',
    x: 845,
    y: 474,
  },
};
export const HO = {
  circle: {
    n: 'THE C1RCLE',
    img: '/design-assets/img/host.webp',
    pos: '46% 22%',
    line: 'Late rooms and loud systems across Pune.',
    st: [
      ['64', 'Nights'],
      ['18.2K', 'Followers'],
      ['11', 'Venues'],
    ],
    fr: 'Kabir, Tara and 12 more friends follow',
  },
  dist: {
    n: 'District Club',
    img: '/design-assets/img/neon.webp',
    pos: '50% 0',
    st: [['9.6K', 'Followers']],
  },
  aqua: {
    n: 'Aqua Sundays',
    img: '/design-assets/img/aqua.webp',
    pos: '50% 50%',
    st: [['4.8K', 'Followers']],
  },
  afro: {
    n: 'House of Afro',
    img: '/design-assets/img/afro.webp',
    pos: '50% 50%',
    st: [['6.3K', 'Followers']],
  },
  mid: {
    n: 'Midnight Club',
    img: '/design-assets/img/midnight.webp',
    pos: '54% 40%',
    st: [['5.1K', 'Followers']],
  },
};
export const AR = {
  ishaan: {
    n: 'Ishaan V',
    img: '/design-assets/img/ishaan.webp',
    g: 'Disco, house',
    a: 'Pune',
    line: 'Slow disco and edits for the first hours of the night.',
    st: [
      ['21', 'Nights'],
      ['1.8K', 'Followers'],
      ['2', 'Cities'],
    ],
    fr: 'Kabir and 2 more friends follow',
    next: [
      ['lamp', '10 PM'],
      ['disco', '9 PM'],
    ],
    past: ['room', 'eclipse', 'aqua'],
  },
  subrosa: {
    n: 'Sub Rosa',
    img: '/design-assets/img/subrosa.webp',
    g: 'Afro house, amapiano',
    a: 'Mumbai',
    line: 'A Mumbai duo playing Afro house with live percussion.',
    st: [
      ['27', 'Nights'],
      ['3.3K', 'Followers'],
      ['5', 'Cities'],
    ],
    fr: 'Tara and 1 more friend follow',
    next: [['lamp', '11 PM']],
    past: ['afro', 'aqua', 'gold'],
  },
  kaveh: {
    n: 'Kaveh',
    img: '/design-assets/img/kaveh.webp',
    g: 'House, deep house',
    a: 'Pune',
    line: 'Plays house to the end of the night. Resident at The Basement.',
    st: [
      ['38', 'Nights'],
      ['4.1K', 'Followers'],
      ['3', 'Cities'],
    ],
    fr: 'Kabir, Tara and 4 more friends follow',
    next: [
      ['lamp', '12:30 AM'],
      ['afro', '11 PM'],
    ],
    past: ['room', 'signal', 'eclipse', 'neon'],
  },
};
export const SCN = {
  bollywood: ['Bollywood', ['midnight']],
  techno: ['Techno', ['laser', 'lamp', 'eclipse', 'signal']],
  hiphop: ['Hip-hop', ['neon', 'room']],
  afro: ['Afrobeats', ['gold', 'afro']],
  live: ['Live', ['disco', 'aqua']],
};
export const HASG = ['lamp', 'room', 'afro', 'gold'],
  HAST = ['lamp', 'room', 'midnight', 'neon', 'disco', 'gold'];
export const cost = (e) => (e.price ? rs(e.price) : e.right === 'Guestlist' ? 'Guestlist' : 'Free');
export const ALL = () =>
  ORDER.map((k) => {
    const e = eventOf(k);
    return Object.assign(e, { d: dayOf(e), t: +dayOf(e), cost: cost(e) });
  }).sort((a, b) => a.t - b.t);
export const slug = (M, n) => Object.keys(M).find((k) => M[k].n === n);
export const nightsAt = (kind, id) =>
  ALL().filter((e) => (kind === 'venue' ? e.venue === VN[id].n : e.host === HO[id].n));
export const nyeOf = (e) => e.d.getMonth() === 11 && e.d.getDate() === 31;
// The coming Friday to Sunday (or what is left of it).
export const inWeekend = (e) => {
  const n = new Date();
  n.setHours(0, 0, 0, 0);
  const w = n.getDay();
  const fri = new Date(
    n.getFullYear(),
    n.getMonth(),
    n.getDate() + (w === 0 ? -2 : w === 6 ? -1 : 5 - w),
  );
  const mon = new Date(fri.getFullYear(), fri.getMonth(), fri.getDate() + 3);
  return e.d >= n && e.d >= fri && e.d < mon;
};
export const many = (n) => (n === 1 ? '1 event' : n + ' events');
