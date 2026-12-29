import React from 'react';
import Base from '../ui/Base.jsx';
import { ui } from '../ui/styles.js';
import { Icon } from '../ui/Icon.jsx';
import { MN, rs, dayOf, long, picksOf } from '../data/events.js';
import { orderOf, MINE, PALS } from '../data/orders.js';
import Poster from './Poster.jsx';
import '../styles/OrderDesk.css';

// Send, refund and invoice
const MORE = [
  'Aarav Shah',
  'Aditi Kulkarni',
  'Ananya Rao',
  'Arjun Menon',
  'Dev Malhotra',
  'Farhan Sheikh',
  'Ira Joshi',
  'Karan Bhatia',
  'Leah D’Souza',
  'Mihir Patil',
  'Naina Kapoor',
  'Neil Fernandes',
  'Pooja Iyer',
  'Rohan Deshmukh',
  'Sana Qureshi',
  'Siddharth Nair',
  'Vikram Gill',
  'Zoya Khan',
].map((n) => [n]);
export default class OrderDesk extends Base {
  state = {
    i: null,
    who: null,
    tel: '',
    done: false,
    copied: false,
    all: this.props.mode === 'friends',
    q: '',
  };
  renderVals() {
    const S = this.state;
    const p = this.props;
    const o = p.order && p.order.e ? p.order : orderOf(MINE);
    const m = !p.mode || p.mode === 'friends' ? 'send' : p.mode;
    const n = o.pass.length;
    const to = p.to || (() => {});
    const edit = (x) => p.edit && p.edit(o.id, x);
    const tell = (t) => p.tell && p.tell(t);
    const name = (k) =>
      o.sent[k]
        ? o.sent[k] === 'a link'
          ? 'Sent by link'
          : o.sent[k]
        : k === 0
          ? o.who || 'Aayush'
          : n > 1
            ? 'Pass ' + (k + 1)
            : 'Your pass';
    const free = o.live.filter((k) => !o.sent[k]);
    const i = S.i === null ? free.find((k) => k > 0) || free[0] || 0 : S.i;
    const w = S.who;
    const link = w === 'a link';
    const left = free.length - 1;
    const via =
      o.via === 'Card' ? 'card' : / Bank|India/.test(o.via || '') ? 'bank account' : 'UPI account';
    const offs = Object.keys(o.off);
    const host = o.status === 'hostoff';
    const got = host ? o.total : offs.reduce((a, k) => a + o.off[k], 0);
    const now = new Date();
    const plus = (d) => long(new Date(now.getFullYear(), now.getMonth(), now.getDate() + d));
    const at = host ? 4 : 2;
    const gst = Math.round((o.fees - o.fees / 1.18) * 100) / 100;
    const r2 = (x) =>
      '\u20B9' + x.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const cg = Math.round(gst * 50) / 100;
    const G = n === 2 ? 116 : 96;
    const pal = (f) => ({
      n: f[0],
      f: f[0].split(' ')[0],
      img: f[1] || '',
      ini: f[1]
        ? ''
        : f[0]
            .split(' ')
            .map((z) => z[0])
            .join(''),
      on: w === f[0],
      ring: w === f[0] ? '4px #FF6B3F' : '0 transparent',
      b: w === f[0] ? '8px solid #FF6B3F' : '2px solid #7A7A7A',
      go: () => this.setState({ who: w === f[0] ? null : f[0], tel: '', all: false, q: '' }),
    });
    const ALL = PALS.concat(MORE);
    const near = PALS.some((f) => f[0] === w)
      ? PALS
      : ALL.filter((f) => f[0] === w)
          .concat(PALS)
          .slice(0, 6);
    const hit = ALL.filter(
      (f) =>
        f[0]
          .toLowerCase()
          .split(' ')
          .some((z) => z.startsWith(S.q.trim().toLowerCase())) ||
        f[0].toLowerCase().startsWith(S.q.trim().toLowerCase()),
    ).sort((x, y) => x[0].localeCompare(y[0]));
    const paid = o.past ? dayOf(o.e, -o.ago - 5) : now;
    const lines =
      o.kind === 'table'
        ? [{ n: 'Table ' + o.table.id + ' deposit', p: r2(o.sub) }]
        : picksOf(o.e, o.cart || { ga: 2, cp: 0, vip: 0 })
            .concat(o.extras || [])
            .map((l) => ({ n: l.n, p: r2(l.v) }));
    return {
      ev: o.ev,
      title: {
        send: S.done ? 'Pass sent' : 'Send a pass',
        refund: 'Your refund',
        invoice: 'Order and invoice',
      }[m],
      back: () => to(''),
      copied: S.copied,
      copy: () => this.setState({ copied: true }),
      copyT: S.copied ? 'Copied' : 'Copy',
      picking: m === 'send' && !S.done,
      fanW: 166 + (n - 1) * G,
      passes: o.pass.map((x, k) => {
        const on = k === i;
        const ok = free.includes(k);
        return {
          n:
            on && w
              ? link
                ? 'By link'
                : k < n - 1 && w[0] !== '+'
                  ? w.split(' ')[0]
                  : w
              : name(k),
          h:
            o.off[k] !== undefined
              ? 'Refunded'
              : o.sent[k]
                ? n > 2
                  ? 'Sent'
                  : 'Already sent'
                : n > 2 && k < n - 1
                  ? x.name.replace(' entry', '')
                  : x.name,
          l: name(k) + ', ' + x.name,
          on,
          x: k * G,
          z: k + 1,
          w: k === n - 1 ? 138 : G - 22,
          at:
            'translateY(' +
            (on ? -8 : 8) +
            'px) rotate(' +
            (n === 1 ? -2 : n === 2 ? [-4, 4][k] : n === 3 ? [-4, 0, 4][k] : k % 2 ? 2 : -2) +
            'deg)',
          art: ok ? 'none' : 'grayscale(1) brightness(.5)',
          bg: ok ? '#fff' : '#3A3A3A',
          c: ok ? '#000' : '#fff',
          cut: ok ? 'rgba(0,0,0,.45)' : 'rgba(255,255,255,.4)',
          go: () => ok && this.setState({ i: k }),
        };
      }),
      pals: near.map(pal),
      found: hit.map(pal),
      nobody: !hit.length,
      all: S.all,
      q: S.q,
      find: (x) => this.setState({ q: x.target.value }),
      openAll: () => this.setState({ all: true, q: '' }),
      shutAll: () => this.setState({ all: false, q: '' }),
      tel: S.tel,
      telRing: S.tel && w ? '#FF6B3F' : 'transparent',
      typeTel: (x) => {
        const d = x.target.value.replace(/\D/g, '').slice(0, 10);
        const t = d.length > 5 ? d.slice(0, 5) + ' ' + d.slice(5) : d;
        this.setState({ tel: t, who: d.length === 10 ? '+91 ' + t : null });
      },
      linkOn: link,
      linkB: link ? '8px solid #FF6B3F' : '2px solid rgba(255,255,255,.7)',
      pickLink: () => this.setState({ who: link ? null : 'a link', tel: '' }),
      noWho: !w,
      says: !w
        ? 'Everyone needs their own pass. Their name on it has to match their ID at the door.'
        : (link
            ? 'The first person to open the link gets the pass.'
            : 'When ' + w + ' claims it, your code for it stops working.') +
          ' Until then you can take it back. ' +
          (left > 1
            ? 'You keep ' + left + ' passes.'
            : left === 1
              ? 'You keep 1 pass.'
              : 'You won’t have a pass left.'),
      sendT: !w ? 'Pick who it’s for' : link ? 'Make the link' : 'Send to ' + w,
      sendB: w ? '#FF6B3F' : 'rgba(0,0,0,.42)',
      sendC: w ? '#fff' : '#E2D9D6',
      sendS: w ? '0 6px 20px rgba(255,90,40,.36)' : 'none',
      send: () => {
        if (!w) return;
        this.setState({ done: true, i, copied: false });
        edit({ sent: Object.assign({}, o.sent, { [i]: w }) });
      },
      sentOk: m === 'send' && S.done,
      whoN: link ? 'By link' : w,
      okT: link ? 'Your link is ready' : 'Sent to ' + w,
      okP: link
        ? 'Send it to one person. The first to open it gets the pass.'
        : 'We’ll tell you when ' + w + ' claims it.',
      byLink: link,
      pull: () => {
        const s = Object.assign({}, o.sent);
        delete s[i];
        edit({ sent: s });
        this.setState({ done: false, who: null, tel: '' });
        tell('The pass is yours again');
      },
      refunding: m === 'refund',
      amount: rs(got),
      going: (host ? 'came back to your ' : 'is going back to your ') + via + '.',
      refNo: 'RF ' + (o.no || 'C1 4821 07').slice(3),
      steps: [
        [
          host ? 'The host cancelled the night' : 'You asked for a refund',
          host
            ? 'Everything back, booking fee included'
            : 'For ' + (offs.length === 1 ? '1 pass' : offs.length + ' passes'),
        ],
        [
          host ? o.e.venue + ' approved it' : 'Our team approved it',
          host ? 'The same day' : 'Today',
        ],
        ['Sent to your bank', host ? 'The next day' : 'Usually the next day'],
        ['In your account', host ? 'Done' : 'By ' + plus(5)],
      ].map((k, x) => {
        const ok = x < at;
        const cur = x === at;
        return {
          n: k[0],
          d: k[1],
          ok,
          cur: cur ? 'step' : 'false',
          pad: x === 3 ? '0px' : '24px',
          rail: x === 3 ? 'transparent' : x < at - 1 ? '#FF6B3F' : 'rgba(255,255,255,.3)',
          bg: ok ? '#FF6B3F' : 'transparent',
          b: ok ? '0' : cur ? '3px solid #FF6B3F' : '2px solid rgba(255,255,255,.55)',
        };
      }),
      paper: m === 'invoice',
      name: o.e.name,
      whenS: o.date + ', ' + o.e.time,
      venue: o.e.venue,
      total: rs(o.total),
      pdf: () => tell('Saved as a PDF'),
      mail: () => tell('Sent to your email'),
      blocks: [
        {
          r: [
            { n: 'Order', p: o.no || 'C1 4821 07' },
            { n: 'Invoice', p: '[INVOICE NUMBER]' },
            { n: 'Paid', p: paid.getDate() + ' ' + MN[paid.getMonth()] + ' ' + paid.getFullYear() },
            { n: 'Paid with', p: o.via || 'Google Pay' },
            { n: 'Name', p: o.who || 'Aayush' },
          ],
        },
        {
          r: lines.concat(
            { n: 'Booking fee', p: r2(o.fees - gst) },
            { n: 'CGST on the fee, 9%', p: r2(cg) },
            { n: 'SGST on the fee, 9%', p: r2(gst - cg) },
            o.cut
              ? { n: o.code ? 'Discount, code ' + o.code : 'Discount', p: '−' + r2(o.cut) }
              : [],
          ),
        },
      ],
    };
  }

  render() {
    const {
      all,
      amount,
      back,
      blocks,
      byLink,
      copy,
      copyT,
      ev,
      fanW,
      find,
      found,
      going,
      linkB,
      linkOn,
      mail,
      name,
      noWho,
      nobody,
      okP,
      okT,
      openAll,
      pals,
      paper,
      passes,
      pdf,
      pickLink,
      picking,
      pull,
      q,
      refNo,
      refunding,
      says,
      send,
      sendB,
      sendC,
      sendS,
      sendT,
      sentOk,
      shutAll,
      steps,
      tel,
      telRing,
      title,
      total,
      typeTel,
      venue,
      whenS,
      whoN,
    } = { ...this.props, ...this.renderVals() };
    return (
      <div>
        <div className="od">
          <div className="od-top">
            <button
              type="button"
              aria-label="Back to your order"
              onClick={back}
              style={{ ...ui.round, background: 'rgba(0,0,0,.42)' }}
            >
              <Icon name="back" />
            </button>
            <h2
              className="od-h"
              style={{
                margin: '0',
                fontSize: '36px',
                lineHeight: '1.08',
                fontWeight: '600',
                letterSpacing: '-.028em',
              }}
            >
              {title}
            </h2>
          </div>
          {picking ? (
            <div className="od-send" style={{ animation: 'odin .3s ease-out' }}>
              <div className="od-fan" role="group" aria-label="Which pass">
                <div
                  style={{
                    position: 'relative',
                    width: `${fanW}px`,
                    height: '266px',
                    margin: '0 auto',
                    flexShrink: '0',
                  }}
                >
                  {passes.map((r, i) => (
                    <button
                      key={i}
                      type="button"
                      aria-pressed={r.on}
                      onClick={r.go}
                      aria-label={r.l}
                      style={{
                        ...ui.bare,
                        position: 'absolute',
                        left: `${r.x}px`,
                        top: '18px',
                        width: '166px',
                        height: '218px',
                        zIndex: r.z,
                        transformOrigin: '50% 100%',
                        transform: r.at,
                        transition: 'transform .34s cubic-bezier(.2,.8,.2,1)',
                        filter: 'drop-shadow(0 8px 16px rgba(0,0,0,.5))',
                      }}
                    >
                      <span
                        style={{
                          position: 'absolute',
                          inset: '0',
                          borderRadius: '14px',
                          overflow: 'hidden',
                          background: '#1A1A1A',
                          ...ui.notch_s,
                        }}
                      >
                        <span
                          aria-hidden="true"
                          style={{
                            position: 'absolute',
                            inset: '0 0 auto',
                            height: '158px',
                            overflow: 'hidden',
                            filter: r.art,
                          }}
                        >
                          <Poster ev={ev} />
                        </span>
                        <span
                          style={{
                            position: 'absolute',
                            inset: 'auto 0 0',
                            height: '60px',
                            boxSizing: 'border-box',
                            background: r.bg,
                            color: r.c,
                            borderTop: `2px dashed ${r.cut}`,
                            padding: '9px 0 0 14px',
                          }}
                        >
                          <span
                            style={{
                              display: 'block',
                              width: `${r.w}px`,
                              fontSize: '20px',
                              lineHeight: '1.1',
                              fontWeight: '700',
                              letterSpacing: '-.012em',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {r.n}
                          </span>
                          <span
                            style={{
                              display: 'block',
                              width: `${r.w}px`,
                              fontSize: '14px',
                              lineHeight: '1.25',
                              fontWeight: '500',
                              marginTop: '2px',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {r.h}
                          </span>
                        </span>
                      </span>
                      {r.on ? (
                        <span
                          aria-hidden="true"
                          style={{
                            position: 'absolute',
                            left: '10px',
                            top: '10px',
                            width: '30px',
                            height: '30px',
                            borderRadius: '50%',
                            background: '#FF6B3F',
                            color: '#fff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Icon name="tick" />
                        </span>
                      ) : null}
                    </button>
                  ))}
                </div>
              </div>
              <div
                className="od-who"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  margin: '14px 0 6px',
                }}
              >
                <p style={{ margin: '0', fontSize: '17px', fontWeight: '600' }}>Who’s it for?</p>
                <button
                  type="button"
                  onClick={openAll}
                  style={{
                    ...ui.bare,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '7px',
                    minHeight: '44px',
                    fontSize: '16px',
                    fontWeight: '600',
                  }}
                >
                  <Icon name="search" />
                  See all
                </button>
              </div>
              <div className="od-pal">
                {pals.map((f, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-pressed={f.on}
                    onClick={f.go}
                    style={{ ...ui.bare, textAlign: 'center', fontSize: '15px', fontWeight: '600' }}
                  >
                    {f.img ? (
                      <img
                        src={f.img}
                        alt=""
                        style={{
                          display: 'block',
                          width: '68px',
                          height: '68px',
                          borderRadius: '50%',
                          objectFit: 'cover',
                          margin: '4px auto 9px',
                          boxShadow: `0 0 0 ${f.ring}`,
                        }}
                      />
                    ) : null}
                    {f.ini ? (
                      <span
                        aria-hidden="true"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: '68px',
                          height: '68px',
                          borderRadius: '50%',
                          background: 'rgba(0,0,0,.42)',
                          fontSize: '22px',
                          margin: '4px auto 9px',
                          boxShadow: `0 0 0 ${f.ring}`,
                        }}
                      >
                        {f.ini}
                      </span>
                    ) : null}
                    {f.f}
                  </button>
                ))}
              </div>
              <label
                className="od-tel"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  height: '56px',
                  marginTop: '20px',
                  borderRadius: '28px',
                  background: 'rgba(0,0,0,.36)',
                  padding: '0 22px',
                  gap: '12px',
                  fontSize: '17px',
                  fontWeight: '500',
                  boxShadow: `inset 0 0 0 2px ${telRing}`,
                }}
              >
                <span aria-hidden="true">+91</span>
                <input
                  className="od-in ring"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="off"
                  aria-label="Or a phone number"
                  placeholder="Or a phone number"
                  value={tel ?? ''}
                  onChange={typeTel}
                  style={{
                    flex: '1',
                    minWidth: '0',
                    height: '100%',
                    border: '0',
                    outline: '0',
                    background: 'none',
                    color: '#fff',
                    font: 'inherit',
                  }}
                />
              </label>
              <button
                type="button"
                aria-pressed={linkOn}
                onClick={pickLink}
                className="od-link"
                style={{
                  ...ui.bare,
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '14px',
                  minHeight: '64px',
                  marginTop: '8px',
                  padding: '0 6px',
                }}
              >
                <span style={{ flexShrink: '0' }}>
                  <Icon name="link" />
                </span>
                <span style={{ flex: '1' }}>
                  <span style={{ display: 'block', fontSize: '17px', fontWeight: '600' }}>
                    Make a link instead
                  </span>
                  <span
                    className="od-for"
                    style={{
                      display: 'block',
                      fontSize: '15px',
                      color: '#EDE4E1',
                      marginTop: '2px',
                    }}
                  >
                    For someone who isn’t on THE C1RCLE yet
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  style={{
                    width: '26px',
                    height: '26px',
                    boxSizing: 'border-box',
                    borderRadius: '50%',
                    border: linkB,
                    flexShrink: '0',
                  }}
                />
              </button>
              <p
                className="od-says"
                style={{
                  margin: '16px 6px 14px',
                  minHeight: '46px',
                  fontSize: '15px',
                  lineHeight: '1.5',
                  color: '#F0E8E5',
                }}
              >
                {says}
              </p>
              <button
                type="button"
                onClick={send}
                aria-disabled={noWho}
                style={{
                  ...ui.cta,
                  justifyContent: 'center',
                  background: sendB,
                  color: sendC,
                  boxShadow: sendS,
                  fontSize: '19px',
                  fontWeight: '600',
                }}
              >
                {sendT}
              </button>
            </div>
          ) : null}
          {sentOk ? (
            <div role="status" style={{ textAlign: 'center', animation: 'odin .35s ease-out' }}>
              <div
                style={{
                  position: 'relative',
                  width: '210px',
                  height: '278px',
                  margin: '4px auto 0',
                  filter: 'drop-shadow(0 18px 30px rgba(0,0,0,.45))',
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    inset: '0',
                    borderRadius: '18px',
                    overflow: 'hidden',
                    background: '#fff',
                    WebkitMask:
                      'radial-gradient(circle 8px at 0 202px,transparent 96%,#000) left/51% 100% no-repeat,radial-gradient(circle 8px at 100% 202px,transparent 96%,#000) right/51% 100% no-repeat',
                    mask: 'radial-gradient(circle 8px at 0 202px,transparent 96%,#000) left/51% 100% no-repeat,radial-gradient(circle 8px at 100% 202px,transparent 96%,#000) right/51% 100% no-repeat',
                  }}
                >
                  <div
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      inset: '0 0 auto',
                      height: '202px',
                      overflow: 'hidden',
                    }}
                  >
                    <Poster ev={ev} />
                  </div>
                  <div
                    style={{
                      position: 'absolute',
                      inset: 'auto 0 0',
                      height: '76px',
                      boxSizing: 'border-box',
                      borderTop: '2px dashed rgba(0,0,0,.45)',
                      padding: '14px 16px 0',
                      textAlign: 'left',
                      color: '#000',
                    }}
                  >
                    <div
                      style={{
                        fontSize: '21px',
                        lineHeight: '1.1',
                        fontWeight: '700',
                        letterSpacing: '-.02em',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {whoN}
                    </div>
                    <div style={{ fontSize: '15px', fontWeight: '500', marginTop: '4px' }}>
                      Not claimed yet
                    </div>
                  </div>
                </div>
              </div>
              <h3
                style={{
                  margin: '28px 0 0',
                  fontSize: '32px',
                  lineHeight: '1.1',
                  fontWeight: '600',
                  letterSpacing: '-.025em',
                }}
              >
                {okT}
              </h3>
              <p
                style={{
                  margin: '10px auto 0',
                  maxWidth: '380px',
                  fontSize: '17px',
                  lineHeight: '1.5',
                  color: '#F0E8E5',
                  textWrap: 'pretty',
                }}
              >
                {okP}
              </p>
              {byLink ? (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    maxWidth: '420px',
                    height: '56px',
                    margin: '20px auto 0',
                    borderRadius: '28px',
                    background: 'rgba(0,0,0,.4)',
                    padding: '0 6px 0 22px',
                    boxSizing: 'border-box',
                  }}
                >
                  <span
                    style={{
                      flex: '1',
                      minWidth: '0',
                      textAlign: 'left',
                      fontSize: '16px',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    thec1rcle.com/p/7Q4K
                  </span>
                  <button
                    type="button"
                    aria-live="polite"
                    onClick={copy}
                    style={{
                      ...ui.pill,
                      height: '44px',
                      borderRadius: '22px',
                      background: '#fff',
                      color: '#000',
                    }}
                  >
                    {copyT}
                  </button>
                </div>
              ) : null}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  gap: '10px',
                  marginTop: '26px',
                }}
              >
                <button
                  type="button"
                  onClick={back}
                  style={{
                    ...ui.pill,
                    height: '58px',
                    borderRadius: '29px',
                    padding: '0 40px',
                    background: '#FF6B3F',
                    color: '#fff',
                    fontSize: '18px',
                    boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                  }}
                >
                  Done
                </button>
                <button
                  type="button"
                  onClick={pull}
                  style={{
                    ...ui.pill,
                    height: '58px',
                    borderRadius: '29px',
                    padding: '0 26px',
                    background: 'rgba(0,0,0,.42)',
                    color: '#fff',
                    fontSize: '17px',
                  }}
                >
                  Take it back
                </button>
              </div>
            </div>
          ) : null}
          {refunding ? (
            <div style={{ animation: 'odin .3s ease-out' }}>
              <div
                style={{
                  fontSize: 'clamp(64px,17cqw,96px)',
                  lineHeight: '1',
                  fontWeight: '700',
                  letterSpacing: '-.055em',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {amount}
              </div>
              <p style={{ margin: '10px 0 0', fontSize: '19px', lineHeight: '1.4' }}>{going}</p>
              <ol style={{ listStyle: 'none', margin: '32px 0 0', padding: '0' }}>
                {steps.map((k, i) => (
                  <li
                    key={i}
                    aria-current={k.cur}
                    style={{ position: 'relative', padding: `0 0 ${k.pad} 44px` }}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        position: 'absolute',
                        left: '12px',
                        top: '26px',
                        bottom: '0',
                        width: '2px',
                        background: k.rail,
                      }}
                    />
                    <span
                      aria-hidden="true"
                      style={{
                        position: 'absolute',
                        left: '0',
                        top: '0',
                        width: '26px',
                        height: '26px',
                        boxSizing: 'border-box',
                        borderRadius: '50%',
                        background: k.bg,
                        border: k.b,
                        color: '#fff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {k.ok ? <Icon name="tick" /> : null}
                    </span>
                    <div style={{ fontSize: '18px', lineHeight: '26px', fontWeight: '600' }}>
                      {k.n}
                    </div>
                    <div style={{ fontSize: '16px', color: '#EDE4E1', marginTop: '2px' }}>
                      {k.d}
                    </div>
                  </li>
                ))}
              </ol>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '14px',
                  marginTop: '30px',
                  padding: '16px 16px 16px 20px',
                  borderRadius: '20px',
                  background: 'rgba(0,0,0,.36)',
                }}
              >
                <div>
                  <div style={{ fontSize: '15px', color: '#EDE4E1' }}>
                    Refund number, if you need to ask your bank
                  </div>
                  <div style={{ fontSize: '18px', fontWeight: '600', marginTop: '3px' }}>
                    {refNo}
                  </div>
                </div>
                <button
                  type="button"
                  aria-live="polite"
                  onClick={copy}
                  style={{
                    ...ui.pill,
                    height: '44px',
                    borderRadius: '22px',
                    background: 'rgba(255,255,255,.18)',
                    color: '#fff',
                  }}
                >
                  {copyT}
                </button>
              </div>
            </div>
          ) : null}
          {paper ? (
            <div style={{ animation: 'odin .3s ease-out' }}>
              <div
                className="od-pad"
                style={{
                  background: '#fff',
                  color: '#000',
                  borderRadius: '10px 10px 0 0',
                  padding: '26px 30px 38px',
                  fontVariantNumeric: 'tabular-nums',
                  WebkitMask:
                    'conic-gradient(from -45deg at bottom,transparent,#000 1deg 89deg,transparent 90deg) 50%/20px 100%',
                  mask: 'conic-gradient(from -45deg at bottom,transparent,#000 1deg 89deg,transparent 90deg) 50%/20px 100%',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-end',
                    gap: '14px',
                  }}
                >
                  <div
                    style={{
                      fontSize: '30px',
                      lineHeight: '1',
                      fontWeight: '700',
                      letterSpacing: '-.035em',
                    }}
                  >
                    {name}
                  </div>
                  <div style={{ textAlign: 'right', fontSize: '15px', lineHeight: '1.4' }}>
                    {whenS}
                    <br />
                    {venue}
                  </div>
                </div>
                {blocks.map((b, i) => (
                  <div
                    key={i}
                    style={{
                      marginTop: '18px',
                      paddingTop: '18px',
                      borderTop: '2px dashed rgba(0,0,0,.28)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '9px',
                      fontSize: '16px',
                    }}
                  >
                    {b.r.map((l, i) => (
                      <div
                        key={i}
                        style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}
                      >
                        <span>{l.n}</span>
                        <span style={{ textAlign: 'right' }}>{l.p}</span>
                      </div>
                    ))}
                  </div>
                ))}
                <div
                  style={{
                    marginTop: '18px',
                    paddingTop: '18px',
                    borderTop: '2px dashed rgba(0,0,0,.28)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '23px',
                    fontWeight: '700',
                    letterSpacing: '-.02em',
                  }}
                >
                  <span>Total paid</span>
                  <span>{total}</span>
                </div>
                <p
                  style={{ margin: '16px 0 0', fontSize: '14px', lineHeight: '1.5', color: '#444' }}
                >
                  Sold by [HOST’S LEGAL NAME]
                  <br />
                  GST number [GSTIN]
                  <br />
                  [How GST on the ticket price is shown]
                </p>
              </div>
              <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                <button
                  type="button"
                  onClick={pdf}
                  style={{
                    ...ui.pill,
                    flex: '1',
                    justifyContent: 'center',
                    height: '58px',
                    borderRadius: '29px',
                    background: '#fff',
                    color: '#000',
                    fontSize: '17px',
                  }}
                >
                  Save as PDF
                </button>
                <button
                  type="button"
                  onClick={mail}
                  style={{
                    ...ui.pill,
                    flex: '1',
                    justifyContent: 'center',
                    height: '58px',
                    borderRadius: '29px',
                    background: 'rgba(0,0,0,.42)',
                    color: '#fff',
                    fontSize: '17px',
                  }}
                >
                  Email it to me
                </button>
              </div>
            </div>
          ) : null}
          {all ? (
            <div
              style={{ position: 'fixed', inset: '0', zIndex: '80', containerType: 'inline-size' }}
            >
              <button type="button" aria-label="Close" onClick={shutAll} style={ui.shade} />
              <div
                className="pn"
                role="dialog"
                aria-modal="true"
                aria-label="Your friends"
                style={{
                  ...ui.pn,
                  background: '#141414',
                  padding: '22px 0 0',
                  height: 'min(680px,82%)',
                  display: 'flex',
                  flexDirection: 'column',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0 16px 0 24px',
                  }}
                >
                  <h2
                    style={{
                      margin: '0',
                      fontSize: '26px',
                      lineHeight: '1.15',
                      fontWeight: '600',
                      letterSpacing: '-.022em',
                    }}
                  >
                    Your friends
                  </h2>
                  <button
                    type="button"
                    aria-label="Close"
                    onClick={shutAll}
                    style={{ ...ui.round, background: '#262626' }}
                  >
                    <Icon name="x" />
                  </button>
                </div>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    height: '54px',
                    flexShrink: '0',
                    margin: '16px 16px 8px',
                    padding: '0 20px',
                    borderRadius: '27px',
                    background: '#262626',
                  }}
                >
                  <Icon name="search" />
                  <input
                    className="od-in ring"
                    type="text"
                    inputMode="search"
                    autoComplete="off"
                    aria-label="Search your friends"
                    placeholder="Search by name"
                    value={q ?? ''}
                    onChange={find}
                    style={{
                      flex: '1',
                      minWidth: '0',
                      height: '100%',
                      border: '0',
                      outline: '0',
                      background: 'none',
                      WebkitAppearance: 'none',
                      appearance: 'none',
                      color: '#fff',
                      font: 'inherit',
                      fontSize: '17px',
                      fontWeight: '500',
                    }}
                  />
                </label>
                <div
                  style={{
                    flex: '1',
                    minHeight: '0',
                    overflowY: 'auto',
                    scrollbarWidth: 'none',
                    padding: '0 16px 24px',
                  }}
                >
                  {found.map((f, i) => (
                    <button
                      key={i}
                      type="button"
                      aria-pressed={f.on}
                      onClick={f.go}
                      style={{
                        ...ui.bare,
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '16px',
                        minHeight: '68px',
                        padding: '0 8px',
                      }}
                    >
                      {f.img ? (
                        <img
                          src={f.img}
                          alt=""
                          style={{
                            width: '48px',
                            height: '48px',
                            borderRadius: '50%',
                            objectFit: 'cover',
                            flexShrink: '0',
                          }}
                        />
                      ) : null}
                      {f.ini ? (
                        <span
                          aria-hidden="true"
                          style={{
                            width: '48px',
                            height: '48px',
                            borderRadius: '50%',
                            background: '#333',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '17px',
                            fontWeight: '600',
                            flexShrink: '0',
                          }}
                        >
                          {f.ini}
                        </span>
                      ) : null}
                      <span style={{ flex: '1', fontSize: '18px', fontWeight: '600' }}>{f.n}</span>
                      <span
                        aria-hidden="true"
                        style={{
                          width: '26px',
                          height: '26px',
                          boxSizing: 'border-box',
                          borderRadius: '50%',
                          border: f.b,
                          flexShrink: '0',
                        }}
                      />
                    </button>
                  ))}
                  {nobody ? (
                    <div role="status" style={{ textAlign: 'center', padding: '48px 16px 0' }}>
                      <p
                        style={{
                          margin: '0',
                          fontSize: '22px',
                          fontWeight: '600',
                          letterSpacing: '-.015em',
                        }}
                      >
                        No friend with that name
                      </p>
                      <p
                        style={{
                          margin: '8px 0 22px',
                          fontSize: '16px',
                          lineHeight: '1.45',
                          color: '#C8C8C8',
                        }}
                      >
                        You can still send the pass to a phone number or make a link.
                      </p>
                      <button
                        type="button"
                        onClick={shutAll}
                        style={{
                          ...ui.pill,
                          height: '52px',
                          borderRadius: '26px',
                          padding: '0 28px',
                          background: '#fff',
                          color: '#000',
                          fontSize: '17px',
                        }}
                      >
                        Go back
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    );
  }
}
