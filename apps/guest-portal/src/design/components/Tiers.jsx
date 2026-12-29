import React from 'react';
import Base from '../ui/Base.jsx';
import { ui } from '../ui/styles.js';
import { Icon } from '../ui/Icon.jsx';
import { rs, dk, eventOf, TYPES, wash } from '../data/events.js';
import Poster from './Poster.jsx';
import SiteHeader from './SiteHeader.jsx';
import '../styles/Tiers.css';

// Choose tickets
// Which events take a guestlist or tables (from the app's search data).
const GL = {
    lamp: 'Free before 11 PM',
    room: 'Free before 11 PM',
    afro: 'Free before 11 PM',
    gold: 'Free before 11 PM',
  },
  TB = {
    lamp: 'From \u20B915,000 for 4',
    room: 'From \u20B915,000 for 4',
    midnight: 'From \u20B912,000 for 4',
    neon: 'From \u20B925,000 for 4',
    disco: 'From \u20B925,000 for 4',
    gold: 'From \u20B920,000 for 4',
  };
// The picture behind a window: photo posters stay sharp, posters with printed words are blurred so they don't clash.
const winOf = (e) => ({
  flat: dk(e.col, 0.58),
  winPos:
    { lamp: '50% 97%', laser: '50% 62%', gold: '50% 40%', disco: '50% 78%' }[e.id] || '50% 45%',
  winF: e.ttl ? 'saturate(1.1)' : 'blur(20px) saturate(1.5) brightness(1.25)',
  winS: e.ttl ? 'none' : 'scale(1.08)',
});
export default class Tiers extends Base {
  constructor(p) {
    super(p);
    const c = p.cart || { ga: 2, cp: 0, vip: 0 };
    const hand = [];
    TYPES.forEach((t) => {
      for (let i = 0; i < c[t[0]]; i++) hand.push(t[0]);
    });
    this.state = { hand, open: '' };
  }
  put = (hand) => {
    const c = { ga: 0, cp: 0, vip: 0 };
    hand.forEach((k) => {
      c[k] += 1;
    });
    this.setState({ hand });
    if (this.props.change) this.props.change(c);
  };
  renderVals() {
    const s = this.state;
    const p = this.props;
    const e = eventOf(p.ev);
    const hand = s.hand;
    const n = hand.length;
    const tell = (t) => p.tell && p.tell(t);
    const MAX = 10;
    const D = {
      ga: ['in before 1 AM', 'One person. Walk in any time before 1 AM and stay till close.'],
      cp: ['entry for two', 'Two people on one ticket. Arrive together, before 1 AM.'],
      vip: [
        '',
        'One person. Skip the line, come in any time, and get the raised deck by the booth.',
      ],
    };
    const info = (k) => ({
      on: s.open === k,
      open: s.open === k ? 'true' : 'false',
      turn: s.open === k ? '180deg' : '0deg',
      info: () => this.setState({ open: s.open === k ? '' : k }),
    });
    const rows = TYPES.map((t, i) => {
      const k = t[0];
      const q = hand.filter((x) => x === k).length;
      const can = n < MAX && q < t[5];
      return Object.assign(
        {
          n: t[1],
          p: rs(e.P[i]) + ', ' + D[k][0],
          few: k === 'vip',
          d: D[k][1],
          q,
          has: q > 0,
          zero: !q,
          gone: false,
          hi: can ? 1 : 0.35,
          full: can ? 'false' : 'true',
          bg: q ? 'color-mix(in srgb,' + e.col + ' 38%,#1E1E1E)' : '#1A1A1A',
          col: '#fff',
          sub: '#D6CCC8',
          about: 'About ' + t[1],
          lessL: 'Remove one ' + t[1],
          moreL: 'Add one ' + t[1],
          less: () => {
            const j = hand.lastIndexOf(k);
            this.put(hand.filter((x, m) => m !== j));
          },
          more: () =>
            can
              ? this.put(hand.concat(k))
              : tell(
                  n >= MAX ? 'You can buy up to 10 tickets at once' : 'Only 3 VIP tickets are left',
                ),
        },
        info(k),
      );
    });
    rows.push(
      Object.assign(
        {
          n: 'Early bird',
          p: rs(e.P[3]) + ', sold out',
          few: false,
          d: 'The same as General entry at a lower price. We’ll message you if one frees up.',
          has: false,
          zero: false,
          gone: true,
          bg: '#1A1A1A',
          col: '#C8C8C8',
          sub: '#C8C8C8',
          about: 'About Early bird',
        },
        info('eb'),
      ),
    );
    const top = hand.slice(-6);
    const m = top.length;
    const turn = m === 2 ? [-6, 9] : [-2, 10, -12, 14, -16, 18];
    const slide = m === 2 ? [-40, 44] : [0, 50, -50, 62, -58, 62];
    const fan = [];
    for (let i = 0; i < 6; i++) {
      const on = i < m;
      const d = m - 1 - i;
      const ghost = !m && !i;
      const t = TYPES.find((x) => x[0] === (top[i] || 'ga'));
      fan.push({
        t: t[2],
        a: t[3],
        c: t[4],
        m: on
          ? 'translate(' +
            (m === 1 ? 0 : slide[d]) +
            'px,' +
            -d * 3 +
            'px) rotate(' +
            (m === 1 ? 0 : turn[d]) +
            'deg) scale(' +
            (1 - d * 0.035) +
            ')'
          : ghost
            ? 'scale(.96)'
            : 'translateY(90px) scale(.9)',
        o: on ? 1 : ghost ? 0.3 : 0,
        f: on && d > 0 ? 0 : 1,
        d: on ? Math.min(d * 0.14, 0.5) : 0,
      });
    }
    const SH = {
      ga: 'Walk in any time before 1 AM and stay till close.',
      cp: 'Two people on one ticket. Arrive together, before 1 AM.',
      vip: 'Skip the line, come in any time, and get the raised deck by the booth.',
    };
    const sheet = TYPES.map((t, i) =>
      Object.assign({}, rows[i], {
        n: t[2],
        d: SH[t[0]],
        tag: t[0] === 'vip' ? '3 left' : '',
        price: rs(e.P[i]),
      }),
    );
    sheet.push(
      Object.assign({}, rows[3], {
        d: 'General entry at a lower price. We’ll message you if one frees up.',
        tag: 'Sold out',
        price: rs(e.P[3]),
      }),
    );
    const sum = hand.reduce((a, k) => a + e.P[TYPES.findIndex((t) => t[0] === k)], 0);
    sheet.forEach((r, i) => {
      r.lit = r.gone ? 0.55 : 1;
      r.clip = r.q ? 'inset(0 0 0 0)' : 'inset(0 100% 0 0)';
      r.top = 'calc(var(--h)*-' + i + ')';
      r.qt = r.q || 1;
      r.qw = r.q ? '2em' : '0';
    });
    const g = GL[e.id];
    const tb = TB[e.id];
    const edge = 'max(28px,calc(50cqw - 540px))';
    return Object.assign(winOf(e), {
      goTo: this.props.go,
      e,
      sheet,
      hasG: !!g,
      hasT: !!tb,
      saysG: g,
      saysT: tb,
      lineG: '0',
      lineT: g ? '1px solid rgba(255,255,255,.1)' : '0',
      lists: !!(g || tb),
      rowsN: g || tb ? 5 : 4,
      padEdge: edge,
      padMid: tb ? '32px' : edge,
      padT: g ? '32px' : edge,
      grad: wash(e.col),
      rows,
      fan,
      some: n > 0,
      none: !n,
      cta: n === MAX ? 'Checkout, 10 max' : 'Checkout',
      total: rs(sum),
      back: p.back,
      next: p.next,
      tell: p.tell,
      guestlist: p.guestlist,
      tables: p.tables,
      wait: p.wait,
      waitA: p.waiting ? 'true' : 'false',
      waitT: p.waiting ? 'On the waitlist' : 'Join waitlist',
      waitB: p.waiting ? '#fff' : 'transparent',
      waitC: p.waiting ? '#000' : '#fff',
    });
  }

  render() {
    const {
      back,
      cta,
      e,
      fan,
      flat,
      goTo,
      grad,
      guestlist,
      hasG,
      hasT,
      lineG,
      lineT,
      lists,
      next,
      none,
      padEdge,
      padMid,
      padT,
      rows,
      rowsN,
      saysG,
      saysT,
      sheet,
      some,
      tables,
      tell,
      total,
      wait,
      waitA,
      waitB,
      waitC,
      waitT,
      winF,
      winPos,
      winS,
    } = { ...this.props, ...this.renderVals() };
    return (
      <div>
        <div
          style={{
            position: 'relative',
            background: '#000',
            color: '#fff',
            fontFamily: '-apple-system,BlinkMacSystemFont,system-ui,sans-serif',
            WebkitFontSmoothing: 'antialiased',
          }}
        >
          <div
            style={{
              container: 'ev / inline-size',
              position: 'relative',
              minHeight: '100vh',
              overflowX: 'clip',
            }}
          >
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                inset: '0 0 auto',
                height: 'min(100%,860px)',
                background: grad,
              }}
            />
            <div
              className="d"
              aria-hidden="true"
              style={{ position: 'absolute', inset: '0', background: flat }}
            />
            <div
              className="d"
              style={{ position: 'sticky', top: '0', zIndex: '30', pointerEvents: 'none' }}
            >
              <SiteHeader go={goTo} active="explore" tell={tell} bare={true} />
            </div>
            <main className="d ty-page" style={{ '--n': rowsN }}>
              <div
                className="ty-pad"
                style={{ display: 'flex', alignItems: 'center', gap: '18px', height: '104px' }}
              >
                <button
                  type="button"
                  aria-label="Back to the event"
                  onClick={back}
                  style={ui.round}
                >
                  <Icon name="back" />
                </button>
                <div
                  aria-hidden="true"
                  style={{
                    position: 'relative',
                    width: '60px',
                    height: '80px',
                    borderRadius: '10px',
                    overflow: 'hidden',
                    flexShrink: '0',
                  }}
                >
                  <Poster ev={e.id} />
                </div>
                <div>
                  <h1
                    style={{
                      margin: '0',
                      fontSize: '28px',
                      lineHeight: '1.15',
                      fontWeight: '600',
                      letterSpacing: '-.022em',
                    }}
                  >
                    Choose tickets
                  </h1>
                  <p style={{ margin: '5px 0 0', fontSize: '16px', fontWeight: '500' }}>
                    {e.name} at {e.venue}, {e.long}, {e.time}
                  </p>
                </div>
              </div>
              <div>
                {sheet.map((r, i) => (
                  <div key={i} className="ty-row ty-pad">
                    <div className="ty-hv" aria-hidden="true" />
                    <div className="ty-win" aria-hidden="true" style={{ clipPath: r.clip }}>
                      <div className="ty-pic" style={{ top: r.top }}>
                        <img
                          src={e.img}
                          alt=""
                          style={{
                            width: '100%',
                            height: '100%',
                            display: 'block',
                            objectFit: 'cover',
                            objectPosition: winPos,
                            filter: winF,
                            transform: winS,
                          }}
                        />
                      </div>
                      <div
                        style={{
                          position: 'absolute',
                          inset: '0',
                          background:
                            'linear-gradient(90deg,rgba(0,0,0,.3),rgba(0,0,0,.42) 55%,rgba(0,0,0,.6))',
                        }}
                      />
                    </div>
                    <h2 className="ty-n" style={{ margin: '0', opacity: r.lit }}>
                      <span className="ty-q" aria-live="polite" style={{ maxWidth: r.qw }}>
                        {r.qt}&nbsp;
                      </span>
                      <span>{r.n}</span>
                    </h2>
                    <p
                      style={{
                        margin: '0',
                        fontSize: '16px',
                        lineHeight: '1.42',
                        fontWeight: '500',
                        textWrap: 'pretty',
                      }}
                    >
                      {r.d}
                    </p>
                    <div>
                      <div
                        style={{
                          fontSize: '28px',
                          fontWeight: '600',
                          letterSpacing: '-.022em',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {r.price}
                      </div>
                      {r.tag ? (
                        <div style={{ fontSize: '15px', fontWeight: '600', marginTop: '2px' }}>
                          {r.tag}
                        </div>
                      ) : null}
                    </div>
                    <div>
                      {r.zero ? (
                        <button
                          type="button"
                          aria-label={r.moreL}
                          aria-disabled={r.full}
                          onClick={r.more}
                          style={{
                            ...ui.bare,
                            height: '58px',
                            borderRadius: '29px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            width: '100%',
                            background: '#fff',
                            color: '#000',
                            fontSize: '17px',
                            fontWeight: '600',
                            opacity: r.hi,
                          }}
                        >
                          Add
                        </button>
                      ) : null}
                      {r.has ? (
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <button
                            type="button"
                            aria-label={r.lessL}
                            onClick={r.less}
                            style={{
                              ...ui.bare,
                              height: '58px',
                              borderRadius: '29px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              width: '48%',
                              maxWidth: '60px',
                              background: 'rgba(0,0,0,.62)',
                              color: '#fff',
                            }}
                          >
                            <Icon name="minus" />
                          </button>
                          <button
                            type="button"
                            aria-label={r.moreL}
                            aria-disabled={r.full}
                            onClick={r.more}
                            style={{
                              ...ui.bare,
                              height: '58px',
                              borderRadius: '29px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              width: '48%',
                              maxWidth: '60px',
                              background: '#fff',
                              color: '#000',
                              opacity: r.hi,
                            }}
                          >
                            <Icon name="plus" />
                          </button>
                        </div>
                      ) : null}
                      {r.gone ? (
                        <button
                          type="button"
                          aria-pressed={waitA}
                          onClick={wait}
                          style={{
                            ...ui.bare,
                            height: '58px',
                            borderRadius: '29px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            width: '100%',
                            fontSize: '14px',
                            fontWeight: '600',
                            whiteSpace: 'nowrap',
                            background: waitB,
                            color: waitC,
                            boxShadow: 'inset 0 0 0 1.5px rgba(255,255,255,.5)',
                          }}
                        >
                          {waitT}
                        </button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
              {lists ? (
                <div className="ty-lists">
                  {hasG ? (
                    <button
                      type="button"
                      className="ty-list"
                      onClick={guestlist}
                      style={{ ...ui.bare, color: '#fff', padding: `0 ${padMid} 0 ${padEdge}` }}
                    >
                      <span>
                        <span
                          style={{
                            display: 'block',
                            fontSize: '40px',
                            lineHeight: '1.1',
                            fontWeight: '700',
                            letterSpacing: '-.04em',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          Guestlist
                        </span>
                        <span
                          style={{
                            display: 'block',
                            fontSize: '17px',
                            fontWeight: '500',
                            marginTop: '5px',
                          }}
                        >
                          {saysG}
                        </span>
                      </span>
                      <span
                        aria-hidden="true"
                        style={{
                          width: '52px',
                          height: '52px',
                          borderRadius: '26px',
                          background: 'rgba(255,255,255,.16)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: '0',
                        }}
                      >
                        <Icon name="next" />
                      </span>
                    </button>
                  ) : null}
                  {hasT ? (
                    <button
                      type="button"
                      className="ty-list"
                      onClick={tables}
                      style={{ ...ui.bare, color: '#fff', padding: `0 ${padEdge} 0 ${padT}` }}
                    >
                      <span>
                        <span
                          style={{
                            display: 'block',
                            fontSize: '40px',
                            lineHeight: '1.1',
                            fontWeight: '700',
                            letterSpacing: '-.04em',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          VIP tables
                        </span>
                        <span
                          style={{
                            display: 'block',
                            fontSize: '17px',
                            fontWeight: '500',
                            marginTop: '5px',
                          }}
                        >
                          {saysT}
                        </span>
                      </span>
                      <span
                        aria-hidden="true"
                        style={{
                          width: '52px',
                          height: '52px',
                          borderRadius: '26px',
                          background: 'rgba(255,255,255,.16)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: '0',
                        }}
                      >
                        <Icon name="next" />
                      </span>
                    </button>
                  ) : null}
                </div>
              ) : null}
              <div className="ty-bar ty-pad" style={{ background: flat }}>
                <div style={{ flex: '1', textAlign: 'right', fontSize: '17px', fontWeight: '500' }}>
                  {none ? <>Add a ticket to continue</> : null}
                </div>
                {some ? (
                  <button
                    type="button"
                    onClick={next}
                    style={{
                      ...ui.cta,
                      width: 'min(46%,520px)',
                      flexShrink: '0',
                      fontSize: '20px',
                      fontWeight: '600',
                    }}
                  >
                    <span>{cta}</span>
                    <span style={{ fontVariantNumeric: 'tabular-nums' }}>{total}</span>
                  </button>
                ) : null}
                {none ? <span style={{ height: '64px' }} /> : null}
              </div>
            </main>
            <main className="m bk-cols">
              <div className="bk-left">
                <div
                  className="m"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingTop: '14px',
                    marginBottom: '8px',
                  }}
                >
                  <button
                    type="button"
                    aria-label="Back to the event"
                    onClick={back}
                    style={ui.round}
                  >
                    <Icon name="back" />
                  </button>
                  <h1 style={{ margin: '0', fontSize: '18px', fontWeight: '600' }}>
                    Choose tickets
                  </h1>
                  <span style={{ width: '44px' }} />
                </div>
                <div aria-hidden="true" className="tk-fan">
                  {fan.map((c, i) => (
                    <div
                      key={i}
                      style={{
                        position: 'absolute',
                        left: '50%',
                        top: '20px',
                        width: '166px',
                        height: '218px',
                        marginLeft: '-83px',
                        transformOrigin: '50% 115%',
                        transform: c.m,
                        opacity: c.o,
                        transition: 'transform .42s cubic-bezier(.2,.8,.2,1),opacity .2s ease-out',
                        filter: 'drop-shadow(0 6px 14px rgba(0,0,0,.55))',
                      }}
                    >
                      <div
                        style={{
                          position: 'absolute',
                          inset: '0',
                          borderRadius: '14px',
                          overflow: 'hidden',
                          background: '#1A0206',
                          ...ui.notch_s,
                        }}
                      >
                        <div
                          style={{
                            position: 'absolute',
                            inset: '0 0 auto',
                            height: '158px',
                            overflow: 'hidden',
                          }}
                        >
                          <Poster ev={e.id} />
                          <div
                            style={{
                              position: 'absolute',
                              inset: '0',
                              background: '#000',
                              opacity: c.d,
                              transition: 'opacity .3s ease-out',
                            }}
                          />
                        </div>
                        <div
                          style={{
                            position: 'absolute',
                            inset: 'auto 0 0',
                            height: '60px',
                            boxSizing: 'border-box',
                            background: c.c,
                            color: '#000',
                            borderTop: '2px dashed rgba(0,0,0,.45)',
                            padding: '0 14px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                          }}
                        >
                          <div style={{ opacity: c.f, transition: 'opacity .25s ease-out' }}>
                            <div
                              style={{
                                fontSize: '17px',
                                lineHeight: '1.1',
                                fontWeight: '700',
                                letterSpacing: '-.008em',
                              }}
                            >
                              {c.t}
                            </div>
                            <div
                              style={{
                                fontSize: '13px',
                                lineHeight: '1.2',
                                fontWeight: '500',
                                marginTop: '3px',
                              }}
                            >
                              {c.a}
                            </div>
                          </div>
                          <Icon name="bars" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '8px',
                    fontSize: '16px',
                    lineHeight: '1.3',
                    fontWeight: '500',
                    textAlign: 'center',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'center', gap: '20px' }}>
                    <span
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '7px',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      <Icon name="cal" />
                      {e.date}
                    </span>
                    <span
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '7px',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      <Icon name="clock" />
                      {e.time}
                    </span>
                  </div>
                  <span
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '7px',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <Icon name="pin" />
                    {e.venue}
                  </span>
                </div>
              </div>
              <div className="bk-right">
                <div
                  className="d"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '16px',
                    marginBottom: '28px',
                  }}
                >
                  <button
                    type="button"
                    aria-label="Back to the event"
                    onClick={back}
                    style={ui.round}
                  >
                    <Icon name="back" />
                  </button>
                  <h1
                    style={{
                      margin: '0',
                      fontSize: '40px',
                      lineHeight: '1.05',
                      fontWeight: '600',
                      letterSpacing: '-.025em',
                    }}
                  >
                    Choose tickets
                  </h1>
                </div>
                <div className="m" style={{ height: '24px' }} />
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {rows.map((r, i) => (
                    <div
                      key={i}
                      style={{
                        borderRadius: '24px',
                        background: r.bg,
                        transition: 'background .2s ease-out',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          minHeight: '74px',
                          boxSizing: 'border-box',
                          padding: '0 14px 0 18px',
                        }}
                      >
                        <button
                          type="button"
                          aria-label={r.about}
                          aria-expanded={r.open}
                          onClick={r.info}
                          style={{
                            ...ui.bare,
                            flex: '1',
                            minWidth: '0',
                            minHeight: '74px',
                            padding: '9px 0',
                            color: r.col,
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'center',
                          }}
                        >
                          <span
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px',
                              fontSize: '18px',
                              fontWeight: '600',
                              letterSpacing: '-.008em',
                            }}
                          >
                            {r.n}
                            <svg
                              aria-hidden="true"
                              width="20"
                              height="20"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="#fff"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              style={{
                                flexShrink: '0',
                                display: 'block',
                                transform: `rotate(${r.turn})`,
                                transition: 'transform .25s cubic-bezier(.2,.8,.2,1)',
                              }}
                            >
                              <path d="M6 9.500l6 6 6-6" />
                            </svg>
                          </span>
                          <span style={{ fontSize: '15px', color: r.sub, marginTop: '3px' }}>
                            {r.p}
                            {r.few ? (
                              <span style={{ color: '#FF6B3F', fontWeight: '600' }}>3 left</span>
                            ) : null}
                          </span>
                        </button>
                        {r.has ? (
                          <div style={{ display: 'flex', alignItems: 'center' }}>
                            <button
                              type="button"
                              aria-label={r.lessL}
                              onClick={r.less}
                              style={{ ...ui.round, background: 'rgba(255,255,255,.14)' }}
                            >
                              <Icon name="minus" />
                            </button>
                            <span
                              aria-live="polite"
                              style={{
                                width: '36px',
                                textAlign: 'center',
                                fontSize: '19px',
                                fontWeight: '600',
                                fontVariantNumeric: 'tabular-nums',
                              }}
                            >
                              {r.q}
                            </span>
                            <button
                              type="button"
                              aria-label={r.moreL}
                              aria-disabled={r.full}
                              onClick={r.more}
                              style={{
                                ...ui.round,
                                background: '#FF6B3F',
                                color: '#fff',
                                opacity: r.hi,
                                boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                              }}
                            >
                              <Icon name="plus" />
                            </button>
                          </div>
                        ) : null}
                        {r.zero ? (
                          <button
                            type="button"
                            aria-label={r.moreL}
                            aria-disabled={r.full}
                            onClick={r.more}
                            style={{
                              ...ui.bare,
                              height: '44px',
                              minWidth: '76px',
                              padding: '0 18px',
                              textAlign: 'center',
                              borderRadius: '22px',
                              fontSize: '16px',
                              fontWeight: '600',
                              background: 'rgba(255,255,255,.14)',
                              opacity: r.hi,
                            }}
                          >
                            Add
                          </button>
                        ) : null}
                        {r.gone ? (
                          <button
                            type="button"
                            aria-pressed={waitA}
                            onClick={wait}
                            style={{
                              ...ui.bare,
                              height: '44px',
                              padding: '0 18px',
                              borderRadius: '22px',
                              fontSize: '16px',
                              fontWeight: '600',
                              whiteSpace: 'nowrap',
                              background: waitB,
                              color: waitC,
                              boxShadow: 'inset 0 0 0 1.5px rgba(255,255,255,.4)',
                            }}
                          >
                            {waitT}
                          </button>
                        ) : null}
                      </div>
                      {r.on ? (
                        <p
                          style={{
                            margin: '0',
                            padding: '0 18px 17px',
                            fontSize: '15px',
                            lineHeight: '1.45',
                            color: '#E6DCD9',
                            animation: 'tkin .25s ease-out',
                          }}
                        >
                          {r.d}
                        </p>
                      ) : null}
                    </div>
                  ))}
                  {lists ? (
                    <div
                      style={{ borderRadius: '24px', background: '#1A1A1A', overflow: 'hidden' }}
                    >
                      {hasG ? (
                        <button
                          className="ty-in"
                          type="button"
                          onClick={guestlist}
                          style={{
                            ...ui.bare,
                            width: '100%',
                            boxSizing: 'border-box',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            minHeight: '88px',
                            padding: '0 18px',
                            borderTop: lineG,
                          }}
                        >
                          <span>
                            <span
                              style={{
                                display: 'block',
                                fontSize: '24px',
                                lineHeight: '1.15',
                                fontWeight: '700',
                                letterSpacing: '-.025em',
                              }}
                            >
                              Guestlist
                            </span>
                            <span
                              style={{
                                display: 'block',
                                fontSize: '16px',
                                color: '#E6DCD9',
                                marginTop: '4px',
                              }}
                            >
                              {saysG}
                            </span>
                          </span>
                          <span
                            aria-hidden="true"
                            style={{
                              width: '44px',
                              height: '44px',
                              borderRadius: '22px',
                              background: 'rgba(255,255,255,.14)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: '0',
                            }}
                          >
                            <Icon name="next" />
                          </span>
                        </button>
                      ) : null}
                      {hasT ? (
                        <button
                          className="ty-in"
                          type="button"
                          onClick={tables}
                          style={{
                            ...ui.bare,
                            width: '100%',
                            boxSizing: 'border-box',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            minHeight: '88px',
                            padding: '0 18px',
                            borderTop: lineT,
                          }}
                        >
                          <span>
                            <span
                              style={{
                                display: 'block',
                                fontSize: '24px',
                                lineHeight: '1.15',
                                fontWeight: '700',
                                letterSpacing: '-.025em',
                              }}
                            >
                              VIP tables
                            </span>
                            <span
                              style={{
                                display: 'block',
                                fontSize: '16px',
                                color: '#E6DCD9',
                                marginTop: '4px',
                              }}
                            >
                              {saysT}
                            </span>
                          </span>
                          <span
                            aria-hidden="true"
                            style={{
                              width: '44px',
                              height: '44px',
                              borderRadius: '22px',
                              background: 'rgba(255,255,255,.14)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: '0',
                            }}
                          >
                            <Icon name="next" />
                          </span>
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
                <div className="bk-bar">
                  {some ? (
                    <button type="button" onClick={next} style={ui.cta}>
                      <span
                        style={{ fontSize: '19px', fontWeight: '600', letterSpacing: '-.008em' }}
                      >
                        {cta}
                      </span>
                      <span
                        aria-live="polite"
                        style={{
                          fontSize: '19px',
                          fontWeight: '600',
                          letterSpacing: '-.008em',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {total}
                      </span>
                    </button>
                  ) : null}
                  {none ? (
                    <div
                      style={{
                        height: '64px',
                        borderRadius: '32px',
                        background: '#1A1A1A',
                        color: '#C8C8C8',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '17px',
                        fontWeight: '500',
                      }}
                    >
                      Add a ticket to continue
                    </div>
                  ) : null}
                </div>
              </div>
            </main>
          </div>
        </div>
      </div>
    );
  }
}
