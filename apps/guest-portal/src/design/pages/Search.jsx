import React from 'react';
import Base from '../ui/Base.jsx';
import { ui } from '../ui/styles.js';
import { Bar, Icon } from '../ui/Icon.jsx';
import { VN, HO, AR, SCN, ALL, nyeOf, inWeekend, many } from '../data/places.js';
import PhoneTabs from '../components/PhoneTabs.jsx';
import PosterCard from '../components/PosterCard.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import SiteHeader from '../components/SiteHeader.jsx';
import '../styles/Search.css';

// Search
export default class Search extends Base {
  state = Object.assign({ q: this.props.q || '', chip: '' }, this.start(this.props.init));
  start(i) {
    return !i
      ? {}
      : i.scene
        ? { chip: SCN[i.scene][0] }
        : i.nye
          ? { chip: 'New Year’s Eve' }
          : i.free
            ? { chip: 'Free' }
            : { q: i.q || '' };
  }
  renderVals() {
    const S = this.state;
    const go = this.props.go || (() => {});
    const all = ALL();
    const k = S.q.trim().toLowerCase().replace('’', "'");
    const put = (p) => this.setState(p);
    const has = (...w) => w.join(' ').toLowerCase().includes(k);
    const sc = (id) => Object.keys(SCN).filter((x) => SCN[x][1].includes(id));
    const F = {
      'This weekend': inWeekend,
      'New Year’s Eve': nyeOf,
      Free: (e) => !e.price,
      Pune: () => true,
    };
    Object.keys(SCN).forEach((x) => {
      F[SCN[x][0]] = (e) => SCN[x][1].includes(e.id);
    });
    const text = (e) =>
      !k ||
      has(
        e.name,
        e.venue,
        e.area,
        'Pune',
        e.host,
        e.long,
        sc(e.id)
          .map((x) => SCN[x][0])
          .join(' '),
        sc(e.id).includes('afro') ? 'afro beats' : '',
        e.price ? '' : 'free guestlist',
        nyeOf(e) ? "new year's eve nye" : '',
      );
    const list = all.filter((e) => text(e) && (!F[S.chip] || F[S.chip](e)));
    const card = (e) => ({ id: e.id, go: () => go('event', { ev: e.id }) });
    const people = !k
      ? []
      : []
          .concat(
            Object.keys(VN)
              .filter((x) => has(VN[x].n, VN[x].a))
              .map((x) => ['venue', x, VN[x], 'Venue, ' + VN[x].a]),
            Object.keys(AR)
              .filter((x) => has(AR[x].n, AR[x].g))
              .map((x) => ['artist', x, AR[x], 'Artist, ' + AR[x].g.toLowerCase()]),
            Object.keys(HO)
              .filter((x) => has(HO[x].n))
              .map((x) => ['host', x, HO[x], 'Host']),
          )
          .map((p) => ({
            n: p[2].n,
            img: p[2].img,
            pos: p[2].pos || '50% 30%',
            s: p[3],
            go: () => go(p[0], p[1]),
          }));
    const chips = [
      'This weekend',
      'Bollywood',
      'Techno',
      'Hip-hop',
      'Afrobeats',
      'Live',
      'New Year’s Eve',
      'Free',
      'Pune',
    ].map((n) => {
      const on = S.chip === n;
      return {
        n,
        on,
        bg: on ? '#fff' : 'rgba(48,46,46,.72)',
        c: on ? '#000' : '#fff',
        go: () => put({ chip: on ? '' : n, q: '' }),
      };
    });
    const hasE = list.length > 0;
    const hasP = people.length > 0;
    return {
      go: this.props.go,
      tell: this.props.tell,
      q: S.q,
      type: (x) => put({ q: x.target.value, chip: '' }),
      typed: !!S.q,
      clear: () => put({ q: '' }),
      chips,
      hasE,
      head: k || S.chip ? many(list.length) : 'Upcoming Events',
      events: list.map(card),
      hasP,
      people,
      gapP: '64px',
      none: !hasE && !hasP,
      noneT: k ? 'No results for “' + S.q.trim() + '”' : 'No events match',
      soon: all.slice(0, 5).map(card),
    };
  }

  render() {
    const {
      chips,
      clear,
      events,
      gapP,
      go,
      hasE,
      hasP,
      head,
      none,
      noneT,
      people,
      q,
      soon,
      tell,
      type,
      typed,
    } = { ...this.props, ...this.renderVals() };
    return (
      <div>
        <div
          style={{
            container: 'ev / inline-size',
            position: 'relative',
            overflowX: 'clip',
            background: '#000',
            color: '#fff',
            fontFamily: '-apple-system,BlinkMacSystemFont,system-ui,sans-serif',
            WebkitFontSmoothing: 'antialiased',
          }}
        >
          <div style={{ position: 'sticky', top: '0', zIndex: '30', pointerEvents: 'none' }}>
            <SiteHeader active="search" go={go} tell={tell} />
          </div>
          <div className="sx-gl" aria-hidden="true" />
          <main
            className="wrap"
            style={{ position: 'relative', paddingTop: '52px', minHeight: '620px' }}
          >
            <h1
              style={{
                margin: '0',
                textWrap: 'balance',
                textAlign: 'center',
                fontSize: 'clamp(32px,3.4cqw,46px)',
                lineHeight: '1.1',
                fontWeight: '700',
                letterSpacing: '-.04em',
              }}
            >
              What are you in the mood for?
            </h1>
            <div className="sx-b">
              <Icon name="search" />
              <label htmlFor="q" style={ui.sr}>
                Search events, venues and cities
              </label>
              <input
                id="q"
                type="text"
                value={q ?? ''}
                onChange={type}
                placeholder="Search events, venues, and cities…"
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
            <div
              className="d"
              role="group"
              aria-label="Quick searches"
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: '10px',
                marginTop: '20px',
              }}
              data-chips
            >
              {chips.map((c, i) => (
                <button
                  key={i}
                  type="button"
                  aria-pressed={c.on}
                  onClick={c.go}
                  style={{
                    ...ui.pill,
                    height: '44px',
                    padding: '0 18px',
                    fontSize: '15px',
                    background: c.bg,
                    color: c.c,
                    boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.2)',
                  }}
                >
                  {c.n}
                </button>
              ))}
            </div>
            {hasE ? (
              <section className="sx-s" style={{ paddingTop: '72px' }}>
                <h2
                  role="status"
                  style={{
                    margin: '0',
                    textAlign: 'center',
                    fontSize: '22px',
                    fontWeight: '600',
                    letterSpacing: '-.015em',
                  }}
                >
                  {head}
                </h2>
                <div className="sx-g">
                  {events.map((c, i) => (
                    <div key={i} style={{ minWidth: '0' }}>
                      <PosterCard item={c} />
                    </div>
                  ))}
                </div>
              </section>
            ) : null}
            {hasP ? (
              <section style={{ marginTop: gapP }}>
                <h2 style={ui.h2x}>
                  <Bar />
                  <span>
                    Venues, artists <span style={{ color: '#FF6B3F' }}>and hosts</span>
                  </span>
                </h2>
                <div className="sx-l">
                  {people.map((p, i) => (
                    <button
                      key={i}
                      type="button"
                      className="sx-r"
                      onClick={p.go}
                      style={{
                        ...ui.bare,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '16px',
                        padding: '10px 8px',
                        margin: '0 -8px',
                        borderRadius: '20px',
                      }}
                    >
                      <img
                        src={p.img}
                        alt=""
                        style={{
                          width: '68px',
                          height: '68px',
                          borderRadius: '50%',
                          objectFit: 'cover',
                          objectPosition: p.pos,
                          flexShrink: '0',
                        }}
                      />
                      <span style={{ flex: '1', minWidth: '0' }}>
                        <span
                          style={{
                            display: 'block',
                            fontSize: '19px',
                            fontWeight: '600',
                            letterSpacing: '-.012em',
                          }}
                        >
                          {p.n}
                        </span>
                        <span
                          style={{
                            display: 'block',
                            fontSize: '15px',
                            color: '#C8C8C8',
                            marginTop: '2px',
                          }}
                        >
                          {p.s}
                        </span>
                      </span>
                      <Icon name="next" />
                    </button>
                  ))}
                </div>
              </section>
            ) : null}
            {none ? (
              <>
                <div role="status" style={{ paddingTop: '84px', textAlign: 'center' }}>
                  <h2
                    style={{
                      margin: '0',
                      fontSize: '28px',
                      lineHeight: '1.2',
                      fontWeight: '600',
                      letterSpacing: '-.02em',
                    }}
                  >
                    {noneT}
                  </h2>
                  <p
                    style={{
                      margin: '10px 0 0',
                      fontSize: '17px',
                      lineHeight: '1.45',
                      color: '#C8C8C8',
                    }}
                  >
                    Check the spelling, or pick one of the nights below.
                  </p>
                </div>
                <section style={{ paddingTop: '64px' }}>
                  <h2
                    style={{
                      margin: '0',
                      textAlign: 'center',
                      fontSize: '22px',
                      fontWeight: '600',
                      letterSpacing: '-.015em',
                    }}
                  >
                    Upcoming Events
                  </h2>
                  <div className="sx-g">
                    {soon.map((c, i) => (
                      <div key={i} style={{ minWidth: '0' }}>
                        <PosterCard item={c} />
                      </div>
                    ))}
                  </div>
                </section>
              </>
            ) : null}
          </main>
          <div style={{ marginTop: '88px' }}>
            <SiteFooter go={go} tell={tell} />
          </div>
          <div className="m tabs">
            <PhoneTabs active="" go={go} tell={tell} />
          </div>
        </div>
      </div>
    );
  }
}
