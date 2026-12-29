import { dayOf, long, short, eventOf, TYPES, count } from './events.js';

// Orders: what a guest has booked. QR codes are real and scannable ("THE C1RCLE DEMO PASS n").
export const QR = [
  '3fd4e7f82cf20dd47176e9cebb752a5d8216a0ff555fc0028013fef970d8a4f79c9f2cb7a923070eeda1081c67c1282023a5966f3ff00b18eff77d660a523575ebf4baac68dd2af9e08f4e5fdf883',
  '3fd6e7f828720dd63176e8eebb75da5d8206a0ff555fc01e8013f1f979c4acf1d6572cd66923376eedb0481c7b31282653a591cf3ff00d18eff77d660ad235756bf4baec68dd0af9e0874e5fd7883',
  '3fc947f82dc20dd34976e970bb75e95d826b20ff555fc00e401549112fdddb0cd11915145ff8b72447697371d5b2a61f1c5a73c51f100fc887f1d54e09be2375a5fcba33975d421a608c23ffd1229',
  '3fdce7f828720dd57176e92ebb75ca5d8236a0ff555fc0048013f4f9749bacf7359b2e350d238c4eeda5281c7d21282133a597433ff00d18eff47d660ad235752bf4bacc68dd2af9e0974e5fdb883',
  '3fd9e7f828720dd63176e94ebb751a5d8236a0ff555fc0028013f4f97d5d24f2d15b2c928d22a6aeedc8c81c6b41282703a596c73ff00918eff47d660ad235756bf4baec68dd1af9e0874e5fd7883',
  '3fc147f829420dd24976e990bb75095d824b20ff555fc008401543112b9ed30c781d1796fbf83c64476d5371cf52a61e0c5a72e91f1009c887f2d54e093e237565fcba53975d421a609423ffd5229',
  '3fc447f829420dd10976e9f0bb75d95d824b20ff555fc00e4015431122585b099cdd15317bf916844700b371d932a6183c5a736d1f100dc887f2d54e093e237525fcba73975d721a608423ffd9229',
  '3fd4d7f826f20dd11176eae2bb75605d82d020ff555fc0236011768f98d8e5d2f14a79a209b0476d63a9e81c17af10c7357efe719f500e78dff60d62082e2b752df8ba28fadd1faca085077fd1b0d',
  '3fdfe7f82ef20dd6b176e9eebb751a5d8266a0ff555fc01a8013faf9758c24f250df2d44ad23556eedc4081c6341282c33a5955f3ff00918eff67d660bd23575abf4baac68dd3af9e0874e5fd3883',
  '3fd4e7f82b720dd4b176e80ebb75fa5d8256a0ff555fc0188013f1f9744224f07a5f2fa72923650eedd0481c7bc1282263a5934b3ff00b18eff67d620b5235752bf4baec68dd2af9e0974e5fd7883',
];
export const qrPath = (i) => {
  const b = QR[i % QR.length]
    .split('')
    .map((h) => parseInt(h, 16).toString(2).padStart(4, '0'))
    .join('')
    .replace(/^0*1/, '');
  let d = '';
  for (let y = 0; y < 25; y++)
    for (let x = 0; x < 25; x++)
      if (b[y * 25 + x] === '1') {
        let n = 1;
        while (x + n < 25 && b[y * 25 + x + n] === '1') n++;
        d += 'M' + x + ' ' + y + 'h' + n + 'v1h-' + n + 'z';
        x += n - 1;
      }
  return d;
};
export const PASS = { ga: 'General entry', cp: 'Couple', vip: 'VIP' };
// Everything the pages need to know about one order. Refund rule (16 Dec 2026): guest asks and the team approves, ticket price back and fee kept; host cancels, everything back.
export const orderOf = (o) => {
  const e = eventOf(o.ev);
  const when = dayOf(e, -(o.ago || 0));
  const kind = o.kind || 'tickets';
  const cart = o.cart || { ga: 2, cp: 0, vip: 0 };
  const pass = [];
  if (kind === 'table') pass.push({ name: 'Table ' + o.table.id, v: 0 });
  else if (kind === 'free') pass.push({ name: 'Free entry', v: 0 });
  else if (kind === 'claimed') pass.push({ name: PASS[o.type || 'ga'], v: 0 });
  else if (kind === 'tickets')
    TYPES.forEach((t, i) => {
      for (let k = 0; k < cart[t[0]]; k++) pass.push({ name: PASS[t[0]], v: e.P[i] });
    });
  const sub =
    kind === 'table'
      ? o.table.now
      : pass.reduce((a, p) => a + p.v, 0) + (o.extras || []).reduce((a, x) => a + x.v, 0);
  const fees = Math.round(sub * 0.059);
  const total = o.total === undefined ? sub + fees : o.total;
  const cut = sub + fees - total;
  let left = cut;
  pass.forEach((p, i) => {
    const c = i === pass.length - 1 ? left : Math.round((cut * p.v) / (sub || 1));
    left -= c;
    p.back = p.v - c;
  });
  const sent = o.sent || {};
  const off = o.off || {};
  const live = pass.map((_, i) => i).filter((i) => off[i] === undefined);
  const n = pass.length;
  const status = o.asked && !o.status ? 'asked' : o.status || 'ok';
  const later = status === 'later';
  const count =
    kind === 'guestlist'
      ? 'Guestlist for ' + o.people.length
      : kind === 'wait'
        ? 'Waitlist'
        : kind === 'claim'
          ? 'From Kabir'
          : kind === 'table'
            ? pass[0].name
            : kind === 'free'
              ? 'Free entry'
              : live.length === 1
                ? '1 pass'
                : live.length + ' passes';
  const chip = {
    pending: ['Pending approval', '#FFB02E'],
    used: ['Checked in', '#D9D9D9'],
    hostoff: ['Cancelled, refunded', '#FF6B3F'],
    wait: ['In line', '#FFB02E'],
    offer: ['Ticket ready', '#3DDC84'],
    moved: ['Time changed', '#FFB02E'],
    later: ['Postponed', '#FFB02E'],
    asked: ['Refund requested', '#FFB02E'],
    claim: ['Yours to claim', '#FFB394'],
    off: ['Refunded', '#FF6B3F'],
    ok: ['Confirmed', '#3DDC84'],
  }[!live.length && n ? 'off' : status];
  return Object.assign({}, o, {
    e,
    kind,
    when,
    later,
    day: later ? 'New date to come' : long(when),
    date: later ? 'New date to come' : short(when),
    t: +when,
    pass,
    sub,
    fees,
    total,
    cut,
    sent,
    off,
    live,
    count,
    chip: chip[0],
    chipC: chip[1],
    dead: status === 'hostoff' || (n > 0 && !live.length),
    past: !!o.ago,
  });
};
// The signed-in guest's wallet when the demo opens. Bought tickets are added on top of this.
export const SEED = [
  {
    id: 'g1',
    ev: 'gold',
    kind: 'guestlist',
    status: 'pending',
    people: [
      ['Aayush', '@aayush'],
      ['Tara', '@tara.k'],
    ],
  },
  { id: 'c1', ev: 'laser', kind: 'claim', status: 'claim' },
  { id: 'd1', ev: 'disco', cart: { ga: 4, cp: 0, vip: 0 }, via: 'Google Pay', no: 'C1 4790 33' },
  {
    id: 'p1',
    ev: 'signal',
    ago: 7,
    cart: { ga: 1, cp: 0, vip: 0 },
    status: 'hostoff',
    via: 'Google Pay',
    no: 'C1 4688 12',
  },
  {
    id: 'p2',
    ev: 'room',
    ago: 14,
    cart: { ga: 2, cp: 0, vip: 0 },
    status: 'used',
    via: 'Google Pay',
    no: 'C1 4571 90',
  },
  {
    id: 'p3',
    ev: 'eclipse',
    ago: 21,
    cart: { ga: 1, cp: 0, vip: 0 },
    status: 'used',
    via: 'PhonePe',
    no: 'C1 4402 65',
  },
];
export const MINE = {
  id: 'l1',
  ev: 'lamp',
  cart: { ga: 2, cp: 0, vip: 0 },
  via: 'Google Pay',
  no: 'C1 4821 07',
};
export const PALS = [
  ['Kabir', '/design-assets/img/kabir.webp'],
  ['Tara', '/design-assets/img/tara.webp'],
  ['Arya', '/design-assets/img/arya.webp'],
  ['Riya', '/design-assets/img/riya.webp'],
  ['Isha', '/design-assets/img/isha.webp'],
  ['Meher', '/design-assets/img/meher.webp'],
];
// The same order in the states the sample wallet can open with.
export const walletOf = (kind) => {
  if (kind === 'empty') return [];
  if (kind === 'offer')
    return [
      { id: 'w1', ev: 'lamp', kind: 'wait', status: 'offer', type: 'General entry' },
      ...SEED,
    ];
  const change = {
    back: { off: { 1: 899 } },
    moved: { status: 'moved', was: '9 PM' },
    later: { status: 'later' },
    asked: { asked: { i: 1, done: false } },
    answered: { asked: { i: 1, done: true } },
  }[kind];
  return kind ? [{ ...MINE, ...change }, ...SEED] : [...SEED];
};
