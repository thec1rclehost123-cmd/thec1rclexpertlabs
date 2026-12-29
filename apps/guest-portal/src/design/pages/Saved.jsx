import React from 'react';
import Base from '../ui/Base.jsx';
import { ui } from '../ui/styles.js';
import { Bar, Icon } from '../ui/Icon.jsx';
import { ALL, inWeekend } from '../data/places.js';
import PhoneTabs from '../components/PhoneTabs.jsx';
import PosterCard from '../components/PosterCard.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import SiteHeader from '../components/SiteHeader.jsx';
import '../styles/Saved.css';

// Saved events
export default class Saved extends Base {
  // The page keeps showing what was saved when it opened, so a removed event can be put back.
  state = {
    open: (this.props.saves || ['laser', 'signal', 'afro', 'eclipse', 'aqua', 'neon']).slice(),
    own: null,
  };
  renderVals() {
    const S = this.state;
    const p = this.props;
    const go = p.go || (() => {});
    const now = p.saves || S.own || S.open;
    const save =
      p.save ||
      ((id) =>
        this.setState({ own: now.includes(id) ? now.filter((x) => x !== id) : now.concat(id) }));
    const all = ALL()
      .filter((e) => S.open.includes(e.id))
      .map((e) => {
        const on = now.includes(e.id);
        return {
          id: e.id,
          w: inWeekend(e),
          on,
          off: !on,
          op: on ? 1 : 0.22,
          rm: 'Remove ' + e.name + ' from saved',
          flip: () => save(e.id),
          go: () => go('event', { ev: e.id }),
        };
      });
    return {
      go: p.go,
      tell: p.tell,
      back: () => go('profile'),
      browse: () => go('explore'),
      none: !all.length,
      ghosts: [1, 2, 3, 4],
      groups: [
        { a: 'This', b: 'weekend', list: all.filter((c) => c.w) },
        { a: 'Coming', b: 'up', list: all.filter((c) => !c.w) },
      ].filter((g) => g.list.length),
    };
  }

  render() {
    const { back, browse, ghosts, go, groups, none, tell } = {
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
              'radial-gradient(ellipse 52% 620px at 26% 0,#5C2617,#2C120B 46%,rgba(0,0,0,0) 78%),#000',
            color: '#fff',
            fontFamily: '-apple-system,BlinkMacSystemFont,system-ui,sans-serif',
            WebkitFontSmoothing: 'antialiased',
          }}
        >
          <div style={{ position: 'sticky', top: '0', zIndex: '30', pointerEvents: 'none' }}>
            <SiteHeader active="profile" go={go} tell={tell} />
          </div>
          <main className="wrap" style={{ paddingTop: '36px', minHeight: '640px' }}>
            <button
              type="button"
              onClick={back}
              style={{
                ...ui.bare,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                minHeight: '44px',
                fontSize: '16px',
                fontWeight: '600',
                color: '#EADFDB',
              }}
            >
              <Icon name="back" />
              Profile
            </button>
            <h1
              className="sv-h"
              style={{
                margin: '10px 0 0',
                fontSize: 'clamp(40px,5.2cqw,76px)',
                lineHeight: '.92',
                ...ui.live,
              }}
            >
              Saved events
            </h1>
            {groups.map((g, i) => (
              <section key={i} className="sv-s">
                <h2 style={ui.h2x}>
                  <Bar />
                  <span>
                    {g.a} <span style={{ color: '#FF6B3F' }}>{g.b}</span>
                  </span>
                </h2>
                <div className="sv-g">
                  {g.list.map((c, i) => (
                    <div key={i} style={{ position: 'relative', minWidth: '0' }}>
                      <div style={{ opacity: c.op, transition: 'opacity .2s' }}>
                        <PosterCard item={c} />
                      </div>
                      {c.on ? (
                        <button
                          type="button"
                          aria-label={c.rm}
                          onClick={c.flip}
                          className="sv-x"
                          style={{
                            ...ui.round,
                            position: 'absolute',
                            right: '10px',
                            background: '#0B0B0B',
                            color: '#FF6B3F',
                          }}
                        >
                          <svg
                            aria-hidden="true"
                            width="22"
                            height="22"
                            viewBox="0 0 24 24"
                            fill="#FF6B3F"
                            stroke="#FF6B3F"
                            strokeWidth="1.8"
                            strokeLinejoin="round"
                            style={{ display: 'block' }}
                          >
                            <path d="M12 20S4 15 4 9a4 4 0 0 1 8-1.500A4 4 0 0 1 20 9c0 6-8 11-8 11z" />
                          </svg>
                        </button>
                      ) : null}
                      {c.off ? (
                        <div
                          role="status"
                          style={{
                            position: 'absolute',
                            inset: '0',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '12px',
                            fontSize: '18px',
                            fontWeight: '600',
                          }}
                        >
                          <span>Removed</span>
                          <button
                            type="button"
                            onClick={c.flip}
                            style={{ ...ui.pill, background: '#fff', color: '#000' }}
                          >
                            Undo
                          </button>
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              </section>
            ))}
            {none ? (
              <div style={{ position: 'relative', marginTop: '44px' }}>
                <div className="sv-o" aria-hidden="true">
                  {ghosts.map((x, i) => (
                    <span
                      key={i}
                      style={{
                        display: 'block',
                        aspectRatio: '3/4',
                        borderRadius: '22px',
                        boxShadow: 'inset 0 0 0 1.5px rgba(255,255,255,.22)',
                      }}
                    />
                  ))}
                </div>
                <div
                  role="status"
                  style={{
                    position: 'absolute',
                    left: '0',
                    right: '0',
                    top: '46%',
                    textAlign: 'center',
                  }}
                >
                  <p
                    style={{
                      margin: '0',
                      fontSize: '28px',
                      lineHeight: '1.15',
                      fontWeight: '600',
                      letterSpacing: '-.022em',
                    }}
                  >
                    No saved events
                  </p>
                  <p
                    style={{
                      margin: '10px auto 24px',
                      maxWidth: '320px',
                      fontSize: '17px',
                      lineHeight: '1.45',
                      color: '#D0D0D0',
                    }}
                  >
                    Tap the heart on any event to keep it here.
                  </p>
                  <button
                    type="button"
                    onClick={browse}
                    style={{
                      ...ui.pill,
                      height: '56px',
                      borderRadius: '28px',
                      padding: '0 30px',
                      background: '#FF6B3F',
                      color: '#fff',
                      fontSize: '17px',
                      boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                    }}
                  >
                    Browse events
                  </button>
                </div>
              </div>
            ) : null}
          </main>
          <div style={{ marginTop: '88px' }}>
            <SiteFooter go={go} tell={tell} />
          </div>
          <div className="m tabs">
            <PhoneTabs active="profile" go={go} tell={tell} />
          </div>
        </div>
      </div>
    );
  }
}
