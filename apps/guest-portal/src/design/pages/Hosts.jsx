import React from 'react';
import Base from '../ui/Base.jsx';
import { ui } from '../ui/styles.js';
import { Bar, Icon } from '../ui/Icon.jsx';
import { VN, HO, nightsAt, many } from '../data/places.js';
import PhoneTabs from '../components/PhoneTabs.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import SiteHeader from '../components/SiteHeader.jsx';
import '../styles/Hosts.css';

// Hosts and venues
export default class Hosts extends Base {
  state = { tab: this.props.tab || 'venues', q: '' };
  renderVals() {
    const v = this.state.tab === 'venues';
    const M = v ? VN : HO;
    const kind = v ? 'venue' : 'host';
    const fol = this.props.fol || {};
    const go = this.props.go || (() => {});
    const order = v
      ? ['base', 'glass', 'kila', 'sub', 'bunker', 'river', 'dist', 'pool']
      : ['circle', 'dist', 'aqua', 'afro', 'mid'];
    const k = this.state.q.trim().toLowerCase();
    const hit = order.filter(
      (x) =>
        !k ||
        [M[x].n, M[x].a || '', 'Pune']
          .concat(nightsAt(kind, x).map((e) => e.name))
          .join(' ')
          .toLowerCase()
          .includes(k),
    );
    return {
      q: this.state.q,
      typed: !!this.state.q,
      type: (x) => this.setState({ q: x.target.value }),
      clear: () => this.setState({ q: '' }),
      none: !hit.length,
      noneT: 'No ' + (v ? 'venues' : 'hosts') + ' for “' + this.state.q.trim() + '”',
      back: () => go('explore'),
      go: this.props.go,
      tell: this.props.tell,
      what: v ? 'Venues' : 'Hosts',
      gridCls: (v ? 'ho-g v' : 'ho-g') + (k ? ' few' : ''),
      tabs: [
        ['venues', 'Venues'],
        ['hosts', 'Hosts'],
      ].map((t) => {
        const on = t[0] === this.state.tab;
        return {
          n: t[1],
          on,
          bg: on ? '#fff' : 'transparent',
          c: on ? '#000' : '#E0E0E0',
          go: () => this.setState({ tab: t[0] }),
        };
      }),
      tiles: hit.map((k) => {
        const o = M[k];
        const n = nightsAt(kind, k).length;
        const on = !!fol[kind + k];
        const ct = n ? many(n) : 'No events';
        const a = v ? o.a : (o.st.find((s) => s[1] === 'Followers') || [''])[0] + ' followers';
        return {
          n: o.n,
          a,
          img: o.img,
          pos: o.pos,
          ct,
          label: [o.n, a, ct].join(', '),
          go: () => go(kind, k),
          fon: on,
          foff: !on,
          fl: (on ? 'Unfollow ' : 'Follow ') + o.n,
          fb: on ? '#fff' : '#FF6B3F',
          fc: on ? '#000' : '#fff',
          fs: on ? 'none' : '0 6px 20px rgba(255,90,40,.36)',
          follow: () => this.props.flip && this.props.flip(kind + k, o.n),
        };
      }),
    };
  }

  render() {
    const { clear, go, gridCls, none, noneT, q, tabs, tell, tiles, type, typed, what } = {
      ...this.props,
      ...this.renderVals(),
    };
    return (
      <div>
        <div
          style={{
            container: 'ev / inline-size',
            position: 'relative',
            overflowX: 'clip',
            background:
              'radial-gradient(ellipse 52% 760px at 50% 0,#5C2617,#2C120B 46%,rgba(0,0,0,0) 78%),#000',
            color: '#fff',
            fontFamily: '-apple-system,BlinkMacSystemFont,system-ui,sans-serif',
            WebkitFontSmoothing: 'antialiased',
          }}
        >
          <div style={{ position: 'sticky', top: '0', zIndex: '30', pointerEvents: 'none' }}>
            <SiteHeader active="hosts" go={go} tell={tell} />
          </div>
          <main className="wrap" style={{ paddingTop: '20px' }}>
            <h1 className="ho-h" style={ui.live}>
              Discover
              <br />
              hosts &amp; venues
            </h1>
            <p
              className="ho-p"
              style={{
                margin: '22px auto 28px',
                maxWidth: '640px',
                textAlign: 'center',
                fontSize: '17px',
                lineHeight: '1.45',
                fontWeight: '500',
                color: '#D8CCC7',
              }}
            >
              Explore public venues and spaces hosting C1RCLE events.
            </p>
            <div className="ho-sw" style={{ display: 'flex', justifyContent: 'center' }}>
              <div
                role="group"
                aria-label="Show"
                style={{
                  display: 'flex',
                  padding: '4px',
                  borderRadius: '32px',
                  background: 'rgba(255,255,255,.1)',
                  boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.14)',
                }}
              >
                {tabs.map((t, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-pressed={t.on}
                    onClick={t.go}
                    style={{
                      ...ui.pill,
                      height: '56px',
                      borderRadius: '28px',
                      minWidth: '136px',
                      justifyContent: 'center',
                      fontSize: '18px',
                      background: t.bg,
                      color: t.c,
                    }}
                  >
                    {t.n}
                  </button>
                ))}
              </div>
            </div>
            <div className="ho-b">
              <Icon name="search" />
              <label htmlFor="hq" style={ui.sr}>
                Search venues, cities or events
              </label>
              <input
                id="hq"
                type="text"
                value={q ?? ''}
                onChange={type}
                placeholder="Search venues, cities, or events…"
                autoComplete="off"
              />
              {typed ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={clear}
                  style={{ ...ui.round, background: '#141414' }}
                >
                  <Icon name="x" />
                </button>
              ) : null}
            </div>
            <h2 className="ho-hd" style={{ ...ui.h2x, marginTop: '56px' }}>
              <Bar />
              <span>
                {what} <span style={{ color: '#FF6B3F' }}>in Pune</span>
              </span>
            </h2>
            {none ? (
              <div role="status" style={{ padding: '72px 0 40px', textAlign: 'center' }}>
                <p
                  style={{
                    margin: '0',
                    fontSize: '26px',
                    fontWeight: '600',
                    letterSpacing: '-.02em',
                  }}
                >
                  {noneT}
                </p>
                <p style={{ margin: '8px 0 0', fontSize: '17px', color: '#C8C8C8' }}>
                  Try another name, area or event.
                </p>
              </div>
            ) : null}
            <div className={gridCls}>
              {tiles.map((t, i) => (
                <div
                  key={i}
                  className="ho-t"
                  style={{
                    position: 'relative',
                    borderRadius: '26px',
                    overflow: 'hidden',
                    background: '#111',
                    boxShadow: 'inset 0 0 0 1px rgba(255,107,63,.34)',
                  }}
                >
                  <button
                    type="button"
                    onClick={t.go}
                    aria-label={t.label}
                    style={{
                      ...ui.bare,
                      position: 'absolute',
                      inset: '0',
                      width: '100%',
                      overflow: 'hidden',
                      borderRadius: '26px',
                    }}
                  >
                    <img
                      src={t.img}
                      alt=""
                      style={{
                        position: 'absolute',
                        inset: '0',
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        objectPosition: t.pos,
                      }}
                    />
                    <span
                      style={{
                        position: 'absolute',
                        inset: '0',
                        background:
                          'linear-gradient(0deg,rgba(0,0,0,.92),rgba(0,0,0,.5) 34%,rgba(0,0,0,0) 66%)',
                      }}
                    />
                    <span
                      style={{
                        position: 'absolute',
                        left: '14px',
                        top: '14px',
                        height: '34px',
                        padding: '0 13px',
                        borderRadius: '17px',
                        background: '#0B0B0B',
                        fontSize: '14px',
                        fontWeight: '600',
                        display: 'flex',
                        alignItems: 'center',
                      }}
                    >
                      {t.ct}
                    </span>
                    <span
                      className="ho-tx"
                      style={{ position: 'absolute', left: '20px', right: '76px', bottom: '20px' }}
                    >
                      <span
                        className="ho-n"
                        style={{ display: 'block', lineHeight: '1.05', fontWeight: '600' }}
                      >
                        {t.n}
                      </span>
                      <span
                        style={{
                          display: 'block',
                          fontSize: '15px',
                          color: '#DADADA',
                          marginTop: '5px',
                        }}
                      >
                        {t.a}
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    className="ho-f"
                    aria-label={t.fl}
                    aria-pressed={t.fon}
                    onClick={t.follow}
                    style={{
                      ...ui.round,
                      position: 'absolute',
                      right: '14px',
                      bottom: '14px',
                      width: '48px',
                      height: '48px',
                      borderRadius: '24px',
                      background: t.fb,
                      color: t.fc,
                      boxShadow: t.fs,
                    }}
                  >
                    {t.fon ? <Icon name="tick" /> : null}
                    {t.foff ? <Icon name="plus" /> : null}
                  </button>
                </div>
              ))}
            </div>
          </main>
          <div style={{ marginTop: '88px' }}>
            <SiteFooter go={go} tell={tell} />
          </div>
          <div className="m tabs">
            <PhoneTabs active="hosts" go={go} tell={tell} />
          </div>
        </div>
      </div>
    );
  }
}
