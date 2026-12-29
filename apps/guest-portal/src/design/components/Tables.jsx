import React from 'react';
import Base from '../ui/Base.jsx';
import { ui } from '../ui/styles.js';
import { Icon } from '../ui/Icon.jsx';
import { rs, dk, eventOf, wash } from '../data/events.js';
import Poster from './Poster.jsx';
import SiteHeader from './SiteHeader.jsx';
import '../styles/Tables.css';

// VIP tables
const TBL = [
  [1, 104, 92, 60, 34, 10, 4, 'Beside the DJ', 1],
  [2, 236, 92, 60, 34, 10, 4, 'Beside the DJ'],
  [3, 34, 158, 34, 56, 8, 2.667, 'Left wall, near the DJ'],
  [4, 306, 158, 34, 56, 6, 1.667, 'Right of the dance floor'],
  [5, 34, 232, 34, 56, 6, 1.667, 'Left of the dance floor', 1],
  [6, 306, 232, 34, 56, 6, 1.667, 'Right of the dance floor'],
  [7, 34, 306, 34, 48, 4, 1, 'Back left, quieter'],
  [8, 120, 322, 38, 38, 4, 1, 'Behind the dance floor'],
  [9, 220, 322, 38, 38, 4, 1, 'Behind the dance floor', 1],
];
const BASE = { lamp: 15000, room: 15000, midnight: 12000, neon: 25000, disco: 25000, gold: 20000 };
export default class Tables extends Base {
  state = { sel: this.props.pick || 4, size: 0, list: false };
  renderVals() {
    const s = this.state;
    const p = this.props;
    const e = eventOf(p.ev);
    const need = [0, 5, 7][s.size];
    const T = TBL.map((t) => ({
      id: t[0],
      x: t[1],
      y: t[2],
      w: t[3],
      h: t[4],
      seats: t[5],
      min: Math.round(((BASE[e.id] || 15000) * t[6]) / 1000) * 1000,
      at: t[7],
      gone: !!t[8],
    }));
    const fits = (t) => !t.gone && t.seats >= need;
    const cur = T.find((t) => t.id === s.sel);
    const put = (x, y) => {
      const a = (38 * Math.PI) / 180;
      const v = y - 204;
      const k = 900 / (900 - v * Math.sin(a));
      return { x: 195 + (x - 170) * k, y: 200 + v * Math.cos(a) * k };
    };
    const F = ['#C21028', '#FF6B3F', '#4A0510', '#FF6B3F', '#2A0308', '#7A0817'];
    const tiles = [];
    for (let c = 0; c < 8; c++)
      for (let r = 0; r < 9; r++) {
        const n = (c * 7 + r * 5 + c * r) % 11;
        tiles.push({
          x: 91 + c * 20,
          y: 124 + r * 18,
          f: F[n % 6],
          o: [0.8, 0.55, 0.95, 0.35][(c + r * 3) % 4],
        });
      }
    const size = (k) => {
      const min = [0, 5, 7][k];
      const keep = cur.seats >= min ? cur : T.filter((t) => !t.gone && t.seats >= min).pop();
      this.setState({ size: k, sel: keep.id });
    };
    return {
      e,
      tiles,
      flat: dk(e.col, 0.58),
      grad: wash(e.col),
      go: p.go,
      tell: p.tell,
      back: p.back,
      view: s.list ? 'is-list' : 'is-plan',
      isPlan: !s.list,
      isList: s.list,
      tog: () => this.setState({ list: !s.list }),
      togL: s.list ? 'Show the floor plan' : 'Show as a list',
      sizes: ['Any size', '5 or more', '7 or more'].map((n, k) => ({
        n,
        on: s.size === k,
        bg: s.size === k ? '#fff' : 'rgba(0,0,0,.4)',
        c: s.size === k ? '#000' : '#fff',
        go: () => size(k),
      })),
      marks: [
        ['DJ', 170, 14],
        ['Bar', 268, 370],
        ['Entrance', 70, 372],
      ].map((k) => Object.assign({ n: k[0] }, put(k[1], k[2]))),
      tables: T.map((t) => {
        const on = t.id === s.sel;
        const can = fits(t);
        const q = put(t.x, t.y);
        return Object.assign({}, t, {
          sx: q.x,
          sy: q.y,
          lx: t.x - t.w / 2,
          ly: t.y - t.h / 2,
          r: t.w === t.h ? 19 : 10,
          on,
          no: !can,
          cur: can ? 'pointer' : 'default',
          bg: on ? '#FF6B3F' : can ? '#FFD2B8' : '#2A2022',
          bd: on ? '#FF6B3F' : can ? '#FFF1E8' : '#54474A',
          gl: on
            ? '0 0 34px 12px rgba(255,107,63,.7)'
            : can
              ? '0 0 18px 3px rgba(255,170,120,.35)'
              : 'none',
          z: on ? 500 : Math.round(100 + q.y),
          o: can || t.gone ? 1 : 0.6,
          lo: can ? 1 : 0.6,
          sign: on ? 'Table ' + t.id : t.gone ? 'Taken' : String(t.id),
          sb: on ? '#FF6B3F' : can ? '#fff' : '#3A3032',
          sf: on ? '#fff' : can ? '#000' : '#F0E8E5',
          pole: can ? 22 : 0,
          lift: can ? 28 : 4,
          side: t.gone ? 'Taken' : can ? rs(t.min) : 'Too small',
          lbl:
            'Table ' +
            t.id +
            ', ' +
            t.at +
            ', up to ' +
            t.seats +
            ' people, ' +
            (t.gone ? 'taken' : rs(t.min)),
          go: () => can && this.setState({ sel: t.id }),
        });
      }),
      c: {
        id: cur.id,
        at: cur.at,
        seats: cur.seats,
        now: rs(cur.min / 5),
        rest: rs(cur.min * 0.8),
      },
      book: () =>
        p.book &&
        p.book({
          id: cur.id,
          seats: cur.seats,
          min: cur.min,
          now: cur.min / 5,
          rest: cur.min * 0.8,
        }),
    };
  }

  render() {
    const {
      back,
      book,
      c,
      e,
      flat,
      go,
      grad,
      isList,
      isPlan,
      marks,
      sizes,
      tables,
      tell,
      tiles,
      tog,
      togL,
      view,
    } = { ...this.props, ...this.renderVals() };
    return (
      <div>
        <div
          style={{
            position: 'relative',
            background: flat,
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
              className="m"
              aria-hidden="true"
              style={{ position: 'absolute', inset: '0', background: grad }}
            />
            <div
              className="d"
              style={{ position: 'sticky', top: '0', zIndex: '700', pointerEvents: 'none' }}
            >
              <SiteHeader go={go} active="explore" tell={tell} bare={true} />
            </div>
            <main className={`tb-m ${view}`}>
              <div
                className="d ty-pad"
                style={{ display: 'flex', alignItems: 'center', gap: '18px', height: '104px' }}
              >
                <button type="button" aria-label="Back" onClick={back} style={ui.round}>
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
                <div style={{ flex: '1' }}>
                  <h1
                    style={{
                      margin: '0',
                      fontSize: '28px',
                      lineHeight: '1.15',
                      fontWeight: '600',
                      letterSpacing: '-.022em',
                    }}
                  >
                    VIP tables
                  </h1>
                  <p style={{ margin: '5px 0 0', fontSize: '16px', fontWeight: '500' }}>
                    {e.name} at {e.venue}, {e.long}, {e.time}
                  </p>
                </div>
                <div
                  role="group"
                  aria-label="How many people"
                  style={{ display: 'flex', gap: '8px' }}
                >
                  {sizes.map((z, i) => (
                    <button
                      key={i}
                      type="button"
                      aria-pressed={z.on}
                      onClick={z.go}
                      style={{ ...ui.pill, background: z.bg, color: z.c }}
                    >
                      {z.n}
                    </button>
                  ))}
                </div>
              </div>
              <div
                className="m"
                style={{ position: 'relative', zIndex: '2', padding: '14px 16px 0' }}
              >
                <div
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
                >
                  <button type="button" aria-label="Back" onClick={back} style={ui.round}>
                    <Icon name="back" />
                  </button>
                  <h1 style={{ margin: '0', fontSize: '18px', fontWeight: '600' }}>VIP tables</h1>
                  <button type="button" aria-label={togL} onClick={tog} style={ui.round}>
                    {isPlan ? <Icon name="list" /> : null}
                    {isList ? <Icon name="plan" /> : null}
                  </button>
                </div>
                <div
                  className="tb-sz"
                  role="group"
                  aria-label="How many people"
                  style={{ display: 'flex', gap: '8px', marginTop: '14px' }}
                >
                  {sizes.map((z, i) => (
                    <button
                      key={i}
                      type="button"
                      aria-pressed={z.on}
                      onClick={z.go}
                      style={{
                        ...ui.pill,
                        height: '44px',
                        borderRadius: '22px',
                        fontSize: '15px',
                        background: z.bg,
                        color: z.c,
                      }}
                    >
                      {z.n}
                    </button>
                  ))}
                </div>
              </div>
              <div className="ty-pad tb-g">
                <div className="tb-f">
                  <div className="tb-z">
                    <div
                      style={{
                        position: 'absolute',
                        inset: '0',
                        perspective: '900px',
                        perspectiveOrigin: '195px 200px',
                      }}
                    >
                      <div
                        style={{
                          position: 'absolute',
                          left: '0',
                          top: '0',
                          width: '0',
                          height: '0',
                          transformOrigin: '0 0',
                          transform:
                            'translate(195px,200px) rotateX(38deg) translate(-170px,-204px)',
                        }}
                      >
                        <svg
                          aria-hidden="true"
                          width="340"
                          height="400"
                          viewBox="0 0 340 400"
                          fill="none"
                          style={{ position: 'absolute', left: '0', top: '0', overflow: 'visible' }}
                        >
                          <rect
                            x="4"
                            y="22"
                            width="332"
                            height="364"
                            rx="18"
                            fill="#0E0708"
                            stroke="rgba(255,255,255,.3)"
                            strokeWidth="2"
                          />
                          <rect x="86" y="119" width="168" height="170" rx="8" fill="#070304" />
                          {tiles.map((t, i) => (
                            <rect
                              key={i}
                              x={t.x}
                              y={t.y}
                              width="18"
                              height="16"
                              rx="2"
                              fill={t.f}
                              opacity={t.o}
                            />
                          ))}
                          <rect x="132" y="36" width="76" height="26" rx="7" fill="#FF6B3F" />
                          <circle cx="152" cy="49" r="9" fill="#000" />
                          <circle cx="188" cy="49" r="9" fill="#000" />
                          <rect x="165" y="42" width="10" height="14" rx="2" fill="#000" />
                          <rect x="216" y="362" width="104" height="16" rx="8" fill="#3A3032" />
                          <path d="M44 386h52" stroke="#0E0506" strokeWidth="6" />
                          <path
                            d="M44 386h52"
                            stroke="#fff"
                            strokeWidth="2"
                            strokeDasharray="3 5"
                          />
                        </svg>
                        {tables.map((t, i) => (
                          <div
                            key={i}
                            style={{
                              position: 'absolute',
                              left: `${t.lx}px`,
                              top: `${t.ly}px`,
                              width: `${t.w}px`,
                              height: `${t.h}px`,
                              borderRadius: `${t.r}px`,
                              boxSizing: 'border-box',
                              background: t.bg,
                              border: `2px solid ${t.bd}`,
                              boxShadow: t.gl,
                              transition: 'background .2s,box-shadow .2s',
                            }}
                          />
                        ))}
                      </div>
                    </div>
                    {marks.map((k, i) => (
                      <span
                        key={i}
                        aria-hidden="true"
                        style={{
                          position: 'absolute',
                          left: '0',
                          top: '0',
                          transform: `translate(${k.x}px,${k.y}px) translate(-50%,-50%)`,
                          fontSize: '13px',
                          fontWeight: '600',
                          whiteSpace: 'nowrap',
                          textShadow: '0 0 6px #000,0 0 10px #000',
                        }}
                      >
                        {k.n}
                      </span>
                    ))}
                    {tables.map((t, i) => (
                      <button
                        key={i}
                        type="button"
                        aria-label={t.lbl}
                        aria-pressed={t.on}
                        disabled={t.no}
                        onClick={t.go}
                        style={{
                          border: '0',
                          fontFamily: 'inherit',
                          cursor: t.cur,
                          position: 'absolute',
                          left: '0',
                          top: '0',
                          width: '56px',
                          height: '64px',
                          margin: '-54px 0 0 -28px',
                          padding: '0',
                          background: 'none',
                          transform: `translate(${t.sx}px,${t.sy}px)`,
                          zIndex: t.z,
                          opacity: t.o,
                        }}
                      >
                        <span
                          style={{
                            position: 'absolute',
                            left: '50%',
                            bottom: '8px',
                            width: '2px',
                            height: `${t.pole}px`,
                            marginLeft: '-1px',
                            background: t.sb,
                          }}
                        />
                        <span
                          style={{
                            position: 'absolute',
                            left: '50%',
                            bottom: `${t.lift}px`,
                            transform: 'translateX(-50%)',
                            minWidth: '28px',
                            height: '28px',
                            boxSizing: 'border-box',
                            padding: '0 8px',
                            borderRadius: '9px',
                            background: t.sb,
                            color: t.sf,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '14px',
                            fontWeight: '700',
                            whiteSpace: 'nowrap',
                            boxShadow: '0 4px 12px rgba(0,0,0,.6)',
                          }}
                        >
                          {t.sign}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="tb-side">
                  <div className="tb-ls">
                    {tables.map((t, i) => (
                      <button
                        key={i}
                        type="button"
                        className="tb-li"
                        aria-pressed={t.on}
                        disabled={t.no}
                        onClick={t.go}
                        style={{ ...ui.bare, opacity: t.lo, cursor: t.cur }}
                      >
                        <span
                          style={{
                            width: '40px',
                            height: '40px',
                            borderRadius: '12px',
                            background: t.sb,
                            color: t.sf,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '18px',
                            fontWeight: '700',
                            flexShrink: '0',
                          }}
                        >
                          {t.id}
                        </span>
                        <span style={{ flex: '1', minWidth: '0' }}>
                          <span
                            style={{
                              display: 'block',
                              fontSize: '17px',
                              fontWeight: '600',
                              letterSpacing: '-.01em',
                            }}
                          >
                            {t.at}
                          </span>
                          <span style={{ display: 'block', fontSize: '15px', marginTop: '1px' }}>
                            Up to {t.seats} people
                          </span>
                        </span>
                        <span
                          style={{
                            fontSize: '17px',
                            fontWeight: '600',
                            fontVariantNumeric: 'tabular-nums',
                          }}
                        >
                          {t.side}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="tb-bar ty-pad" style={{ background: flat }}>
                <div
                  aria-live="polite"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '28px',
                  }}
                >
                  <div>
                    <h2
                      style={{
                        margin: '0',
                        fontSize: '36px',
                        lineHeight: '1.05',
                        fontWeight: '700',
                        letterSpacing: '-.04em',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      Table {c.id}
                    </h2>
                    <div className="m" style={{ fontSize: '16px', marginTop: '4px' }}>
                      {c.at}
                    </div>
                  </div>
                  <p
                    style={{ margin: '0', fontSize: '16px', lineHeight: '1.45', fontWeight: '500' }}
                  >
                    Up to {c.seats} people, no queue
                    <br />
                    {c.rest} more at the club, on drinks and food
                  </p>
                </div>
                <button
                  type="button"
                  onClick={book}
                  style={{
                    ...ui.cta,
                    width: '440px',
                    flexShrink: '0',
                    fontSize: '20px',
                    fontWeight: '600',
                  }}
                >
                  <span>Book table {c.id}</span>
                  <span style={{ fontVariantNumeric: 'tabular-nums' }}>{c.now} now</span>
                </button>
              </div>
            </main>
          </div>
        </div>
      </div>
    );
  }
}
