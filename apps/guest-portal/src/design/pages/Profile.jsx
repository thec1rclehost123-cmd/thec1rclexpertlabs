import React from 'react';
import Base, { css } from '../ui/Base.jsx';
import { ui } from '../ui/styles.js';
import { Bar, Icon } from '../ui/Icon.jsx';
import { ORDER, dayOf, short, eventOf } from '../data/events.js';
import { orderOf, SEED, MINE } from '../data/orders.js';
import PhoneTabs from '../components/PhoneTabs.jsx';
import Poster from '../components/Poster.jsx';
import PosterCard from '../components/PosterCard.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import SiteHeader from '../components/SiteHeader.jsx';
import '../styles/Profile.css';

// Profile
export default class Profile extends Base {
  renderVals() {
    const p = this.props;
    const go = p.go || (() => {});
    const me = p.me || { name: 'Aayush', bio: 'Front left, next to the speaker.' };
    const fresh = !!me.fresh;
    const src = p.orders || SEED.concat(MINE);
    const up = src
      .map(orderOf)
      .filter((o) => !o.past && !o.dead && o.pass.length && o.kind !== 'wait')
      .sort((a, b) => a.t - b.t)[0];
    const ids = (p.saves || ['laser', 'signal', 'afro', 'eclipse'])
      .slice()
      .sort((a, b) => dayOf(eventOf(a)) - dayOf(eventOf(b)));
    // Nights already on past orders, then older ones. Each night comes round again, so a row opens the next one.
    const N = fresh
      ? []
      : [
          ['room', 14],
          ['eclipse', 21],
          ['midnight', 28],
          ['gold', 35],
          ['laser', 42],
        ].map(([id, ago]) => {
          const e = eventOf(id);
          const d = short(dayOf(e, -ago));
          return {
            name: e.name,
            venue: e.venue,
            date: d,
            img: e.img,
            pos: e.pos,
            next: 'Next one ' + e.date,
            label: e.name + ', ' + d + '. See the next one, ' + e.date,
            go: () => go('event', { ev: id }),
          };
        });
    const extra = Object.keys(p.fol || {}).filter((k) => p.fol[k]).length;
    return {
      go: p.go,
      tell: p.tell,
      name: me.name,
      bio: me.bio || '',
      photo: !fresh && !me.noPhoto,
      initial: fresh || me.noPhoto ? me.name.slice(0, 1).toUpperCase() : '',
      stats: [
        { v: fresh ? 0 : 14, k: 'Nights out' },
        { v: fresh ? 0 : 64, k: 'Friends' },
        { v: (fresh ? 0 : 9) + extra, k: 'Following' },
      ],
      edit: () => go('settings', { sec: 'profile' }),
      settings: () => go('settings', { sec: 'account' }),
      browse: () => go('explore'),
      allSaved: () => go('saved'),
      soon: ORDER.length,
      next: up
        ? {
            see: up.pass.length > 1 ? 'Show passes' : 'Show pass',
            ev: up.ev,
            bg: { backgroundImage: 'url(' + up.e.img + ')' },
            name: up.e.name,
            when: up.day + ', ' + up.e.time,
            venue: up.e.venue,
            cta: up.count,
            label: up.e.name + ', ' + up.day + '. Open your ticket',
            go: () => go('tickets', { open: up.id }),
          }
        : null,
      noNext: !up,
      hasSaved: ids.length > 0,
      noSaved: !ids.length,
      saved: ids.slice(0, 4).map((id) => ({ id, go: () => go('event', { ev: id }) })),
      hasNights: N.length > 0,
      nights: N,
    };
  }

  render() {
    const {
      allSaved,
      bio,
      browse,
      edit,
      go,
      hasNights,
      hasSaved,
      initial,
      name,
      next,
      nights,
      noNext,
      noSaved,
      photo,
      saved,
      settings,
      soon,
      stats,
      tell,
    } = { ...this.props, ...this.renderVals() };
    return (
      <div>
        <div
          style={{
            container: 'ev / inline-size',
            position: 'relative',
            overflowX: 'clip',
            background:
              'radial-gradient(ellipse 60% 760px at 22% 0,#5C2617,#2C120B 46%,rgba(0,0,0,0) 78%),#000',
            color: '#fff',
            fontFamily: '-apple-system,BlinkMacSystemFont,system-ui,sans-serif',
            WebkitFontSmoothing: 'antialiased',
          }}
        >
          <div style={{ position: 'sticky', top: '0', zIndex: '30', pointerEvents: 'none' }}>
            <SiteHeader active="profile" go={go} tell={tell} />
          </div>
          <main className="wrap">
            <div className="pf">
              <section className="pf-l" aria-label="You">
                {photo ? (
                  <img
                    className="pf-im"
                    src="/design-assets/img/me.webp"
                    alt=""
                    style={{
                      display: 'block',
                      boxSizing: 'border-box',
                      borderRadius: '50%',
                      objectFit: 'cover',
                      border: '5px solid #FF6B3F',
                    }}
                  />
                ) : null}
                {initial ? (
                  <div
                    className="pf-im"
                    aria-hidden="true"
                    style={{
                      boxSizing: 'border-box',
                      borderRadius: '50%',
                      background: '#FF6B3F',
                      color: '#fff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '72px',
                      fontWeight: '700',
                    }}
                  >
                    {initial}
                  </div>
                ) : null}
                <h1 className="pf-n">{name}</h1>
                {bio ? (
                  <p
                    style={{
                      margin: '12px 0 0',
                      fontSize: '18px',
                      lineHeight: '1.45',
                      color: '#EDE6E3',
                    }}
                  >
                    {bio}
                  </p>
                ) : null}
                <div className="pf-st">
                  {stats.map((s, i) => (
                    <div key={i}>
                      <div
                        style={{
                          fontSize: '28px',
                          lineHeight: '1.1',
                          fontWeight: '700',
                          letterSpacing: '-.02em',
                        }}
                      >
                        {s.v}
                      </div>
                      <div style={{ fontSize: '15px', color: '#D8CCC7', marginTop: '3px' }}>
                        {s.k}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="pf-bt" style={{ display: 'flex', gap: '10px', marginTop: '30px' }}>
                  <button
                    type="button"
                    onClick={edit}
                    style={{
                      ...ui.pill,
                      height: '52px',
                      borderRadius: '26px',
                      padding: '0 26px',
                      background: '#fff',
                      color: '#000',
                    }}
                  >
                    Edit profile
                  </button>
                  <button
                    type="button"
                    onClick={settings}
                    style={{
                      ...ui.pill,
                      height: '52px',
                      borderRadius: '26px',
                      padding: '0 26px',
                      background: 'rgba(255,255,255,.14)',
                      color: '#fff',
                    }}
                  >
                    Settings
                  </button>
                </div>
              </section>
              <div style={{ minWidth: '0' }}>
                <section className="pf-r">
                  <h2 style={ui.h2x}>
                    <Bar />
                    <span>
                      Your next <span style={{ color: '#FF6B3F' }}>night</span>
                    </span>
                  </h2>
                  {next ? (
                    <button
                      type="button"
                      onClick={next.go}
                      aria-label={next.label}
                      style={{
                        ...ui.bare,
                        display: 'block',
                        width: '100%',
                        marginTop: '24px',
                        borderRadius: '26px',
                      }}
                    >
                      <span className="pf-nx">
                        <span className="pf-nb" aria-hidden="true" style={css(next.bg)} />
                        <span className="pf-ns" aria-hidden="true" />
                        <span className="pf-np">
                          <Poster ev={next.ev} />
                        </span>
                        <span className="pf-nt">
                          <span className="pf-nn" style={ui.live}>
                            {next.name}
                          </span>
                          <span className="pf-nw">
                            <span>
                              <Icon name="cal" />
                              {next.when}
                            </span>
                            <span>
                              <Icon name="pin" />
                              {next.venue}
                            </span>
                          </span>
                          <span className="pf-nc">
                            <b>
                              <Icon name="qr" />
                              {next.see}
                            </b>
                            <span>{next.cta}</span>
                          </span>
                        </span>
                      </span>
                    </button>
                  ) : null}
                  {noNext ? (
                    <div>
                      <p
                        style={{
                          margin: '18px 0 20px',
                          fontSize: '18px',
                          lineHeight: '1.5',
                          color: '#D8CCC7',
                        }}
                      >
                        Nothing booked yet. Pune has {soon} nights coming up.
                      </p>
                      <button
                        type="button"
                        onClick={browse}
                        style={{
                          ...ui.pill,
                          height: '56px',
                          borderRadius: '28px',
                          padding: '0 28px',
                          background: '#FF6B3F',
                          color: '#fff',
                          fontSize: '17px',
                          boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                        }}
                      >
                        Browse events
                      </button>
                    </div>
                  ) : null}
                </section>
                <section className="pf-r">
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                    }}
                  >
                    <h2 style={ui.h2x}>
                      <Bar />
                      <span>
                        Saved <span style={{ color: '#FF6B3F' }}>events</span>
                      </span>
                    </h2>
                    <button
                      type="button"
                      onClick={allSaved}
                      style={{
                        ...ui.bare,
                        minHeight: '44px',
                        fontSize: '16px',
                        fontWeight: '600',
                        color: '#FF6B3F',
                      }}
                    >
                      See all
                    </button>
                  </div>
                  {hasSaved ? (
                    <div className="pf-sv">
                      {saved.map((c, i) => (
                        <div key={i} style={{ minWidth: '0' }}>
                          <PosterCard item={c} />
                        </div>
                      ))}
                    </div>
                  ) : null}
                  {noSaved ? (
                    <p
                      style={{
                        margin: '18px 0 0',
                        fontSize: '18px',
                        lineHeight: '1.5',
                        color: '#D8CCC7',
                      }}
                    >
                      Tap the heart on any event to keep it here.
                    </p>
                  ) : null}
                </section>
                {hasNights ? (
                  <section className="pf-r">
                    <h2 style={ui.h2x}>
                      <Bar />
                      <span>
                        Your <span style={{ color: '#FF6B3F' }}>nights</span>
                      </span>
                    </h2>
                    <div
                      style={{ marginTop: '22px', borderBottom: '1px solid rgba(255,255,255,.2)' }}
                    >
                      {nights.map((n, i) => (
                        <button
                          key={i}
                          type="button"
                          className="pf-w"
                          onClick={n.go}
                          aria-label={n.label}
                          style={{
                            borderLeft: '0',
                            borderRight: '0',
                            borderBottom: '0',
                            background: 'none',
                            color: '#fff',
                            fontFamily: 'inherit',
                            textAlign: 'left',
                            cursor: 'pointer',
                          }}
                        >
                          <span className="dt" style={{ fontSize: '16px', color: '#D6D6D6' }}>
                            {n.date}
                          </span>
                          <span className="t" style={{ minWidth: '0' }}>
                            <span
                              className="pf-wn"
                              style={{
                                display: 'block',
                                fontSize: '36px',
                                lineHeight: '1.06',
                                fontWeight: '700',
                                letterSpacing: '-.035em',
                              }}
                            >
                              {n.name}
                            </span>
                            <span
                              style={{
                                display: 'block',
                                marginTop: '4px',
                                fontSize: '16px',
                                color: '#C8C8C8',
                              }}
                            >
                              {n.venue}
                            </span>
                          </span>
                          <span
                            className="x"
                            style={{
                              fontSize: '16px',
                              fontWeight: '600',
                              color: '#FF6B3F',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {n.next}
                          </span>
                          <span
                            className="ph"
                            style={{
                              position: 'relative',
                              height: '80px',
                              borderRadius: '12px',
                              overflow: 'hidden',
                              background: '#222',
                            }}
                          >
                            <img
                              src={n.img}
                              alt=""
                              style={{
                                position: 'absolute',
                                inset: '0',
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover',
                                objectPosition: n.pos,
                              }}
                            />
                          </span>
                        </button>
                      ))}
                    </div>
                  </section>
                ) : null}
              </div>
            </div>
          </main>
          <div style={{ marginTop: '96px' }}>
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
