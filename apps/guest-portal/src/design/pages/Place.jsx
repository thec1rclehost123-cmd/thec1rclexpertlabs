import React from 'react';
import Base, { css } from '../ui/Base.jsx';
import { ui } from '../ui/styles.js';
import { Bar, Icon } from '../ui/Icon.jsx';
import { dayOf, short } from '../data/events.js';
import { VN, HO, AR, ALL, nightsAt } from '../data/places.js';
import PhoneTabs from '../components/PhoneTabs.jsx';
import Poster from '../components/Poster.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import SiteHeader from '../components/SiteHeader.jsx';
import '../styles/Place.css';

// Venue, host and artist page
export default class Place extends Base {
  renderVals() {
    const p = this.props;
    const kind = p.kind || 'venue';
    const M = { venue: VN, host: HO, artist: AR }[kind];
    const id = M[p.who] ? p.who : Object.keys(M)[0];
    const o = M[id];
    const go = p.go || (() => {});
    const venue = kind === 'venue';
    const artist = kind === 'artist';
    const on = !!(p.fol || {})[kind + id];
    const set = {};
    (o.next || []).forEach((n) => {
      set[n[0]] = n[1];
    });
    const mine = artist ? ALL().filter((e) => set[e.id]) : nightsAt(kind, id);
    const at = mine[0] || o;
    const next = mine.map((e) =>
      Object.assign({}, e, {
        when: e.date + (artist ? ', plays ' + set[e.id] : ' at ' + e.time),
        at: venue ? 'Hosted by ' + e.host : e.venue,
        act: e.price ? 'Get tickets, ' + e.cost : e.cost === 'Free' ? 'Free entry' : 'Guestlist',
        label: [e.name, e.long, e.cost].join(', '),
        go: () => go('event', { ev: e.id }),
      }),
    );
    const old = artist ? ALL().filter((e) => o.past.includes(e.id)) : mine;
    const past = old.slice(0, 6).map((e) => {
      const d = dayOf(e, e.yearly ? -365 : -7);
      const was =
        short(d) + (d.getFullYear() < new Date().getFullYear() ? ' ' + d.getFullYear() : '');
      return Object.assign({}, e, {
        was,
        label: e.name + ', ' + was,
        go: () => go('event', { ev: e.id, status: 'ended' }),
      });
    });
    const q = encodeURIComponent(o.a + ' Pune');
    const F = [
      '/design-assets/img/kabir.webp',
      '/design-assets/img/tara.webp',
      '/design-assets/img/isha.webp',
    ];
    return {
      act: artist ? 'explore' : 'hosts',
      go: p.go,
      tell: p.tell,
      o,
      venue,
      artist,
      pos: o.pos || '50% 30%',
      soft: artist ? 'filter:blur(34px) saturate(1.2);transform:scale(1.2)' : '',
      heroCls: artist ? 'pl-h art' : 'pl-h',
      sub:
        [artist ? o.g + '. ' + o.a + '.' : venue ? o.a + '.' : '', o.line || ''].join(' ').trim() ||
        'Host in Pune.',
      hasSt: !!o.st,
      stats: (o.st || []).map((s) => ({ v: s[0], k: s[1] })),
      fon: on,
      ft: on ? 'Following' : 'Follow',
      fbg: on ? '#fff' : '#FF6B3F',
      fc: on ? '#000' : '#fff',
      fs: on ? 'none' : '0 6px 20px rgba(255,90,40,.36)',
      follow: () => p.flip && p.flip(kind + id, o.n),
      share: () => p.tell && p.tell('Link copied'),
      hasFr: !!o.fr,
      faces: F.map((img, i) => ({ img, ml: i ? '-10px' : '0px' })),
      listen: [
        ['Spotify', 'https://open.spotify.com/'],
        ['SoundCloud', 'https://soundcloud.com/'],
        ['YouTube', 'https://www.youtube.com/'],
      ].map((l) => ({ n: l[0], u: l[1] })),
      next,
      hasN: next.length > 0,
      noN: !next.length,
      nightW: next.length === 1 ? 'night' : 'nights',
      nxCls: next.length === 1 ? 'pl-nx one' : 'pl-nx',
      noT: 'Follow ' + o.n + ' and you’ll hear when a new night is announced.',
      past,
      hasP: past.length > 0,
      loCls: venue && past.length ? 'pl-lo' : 'pl-lo solo',
      maps: 'https://www.google.com/maps/search/?api=1&query=' + q,
      dirs: 'https://www.google.com/maps/dir/?api=1&destination=' + q,
      mapL: 'See ' + o.n + ' on the map',
      mx: 'calc(50% - ' + (at.x || 0) * 2 + 'px)',
      my: 698 - (at.y || 0) * 2 + 'px',
    };
  }

  render() {
    const {
      act,
      artist,
      dirs,
      faces,
      fbg,
      fc,
      follow,
      fon,
      fs,
      ft,
      go,
      hasFr,
      hasN,
      hasP,
      hasSt,
      heroCls,
      listen,
      loCls,
      mapL,
      maps,
      mx,
      my,
      next,
      nightW,
      noN,
      noT,
      nxCls,
      o,
      past,
      pos,
      share,
      soft,
      stats,
      sub,
      tell,
      venue,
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
            <SiteHeader active={act} go={go} tell={tell} />
          </div>
          <main>
            <section className={heroCls}>
              <div className="pl-ph" aria-hidden="true">
                <img
                  src={o.img}
                  alt=""
                  style={{
                    width: '100%',
                    height: '100%',
                    display: 'block',
                    objectFit: 'cover',
                    objectPosition: pos,
                    ...css(soft),
                  }}
                />
              </div>
              <div className="wrap" style={{ position: 'relative', width: '100%' }}>
                <div className="pl-c">
                  <div>
                    <h1 className="pl-n">{o.n}</h1>
                    <p
                      style={{
                        margin: '16px 0 0',
                        fontSize: '20px',
                        lineHeight: '1.4',
                        fontWeight: '500',
                        maxWidth: '540px',
                        textWrap: 'pretty',
                      }}
                    >
                      {sub}
                    </p>
                    {hasSt ? (
                      <dl style={{ display: 'flex', gap: '36px', margin: '24px 0 0' }}>
                        {stats.map((s, i) => (
                          <div key={i} style={{ display: 'flex', flexDirection: 'column-reverse' }}>
                            <dt style={{ fontSize: '15px', color: '#D0D0D0', marginTop: '2px' }}>
                              {s.k}
                            </dt>
                            <dd
                              style={{
                                margin: '0',
                                fontSize: '26px',
                                fontWeight: '600',
                                letterSpacing: '-.02em',
                              }}
                            >
                              {s.v}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    ) : null}
                    <div
                      style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '28px' }}
                    >
                      <button
                        type="button"
                        aria-pressed={fon}
                        onClick={follow}
                        style={{
                          ...ui.pill,
                          height: '60px',
                          borderRadius: '30px',
                          minWidth: '200px',
                          justifyContent: 'center',
                          fontSize: '18px',
                          background: fbg,
                          color: fc,
                          boxShadow: fs,
                        }}
                      >
                        {ft}
                      </button>
                      {venue ? (
                        <a
                          href={dirs}
                          target="_blank"
                          rel="noopener"
                          aria-label="Directions"
                          style={{
                            ...ui.round,
                            width: '60px',
                            height: '60px',
                            borderRadius: '30px',
                            background: 'rgba(48,48,48,.9)',
                          }}
                        >
                          <Icon name="pin" />
                        </a>
                      ) : null}
                      <button
                        type="button"
                        aria-label="Copy link"
                        onClick={share}
                        style={{
                          ...ui.round,
                          width: '60px',
                          height: '60px',
                          borderRadius: '30px',
                          background: 'rgba(48,48,48,.9)',
                        }}
                      >
                        <Icon name="share" />
                      </button>
                    </div>
                    {hasFr ? (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          marginTop: '22px',
                          fontSize: '16px',
                        }}
                      >
                        <span style={{ display: 'flex' }}>
                          {faces.map((f, i) => (
                            <img
                              key={i}
                              src={f.img}
                              alt=""
                              style={{
                                width: '40px',
                                height: '40px',
                                borderRadius: '50%',
                                objectFit: 'cover',
                                marginLeft: f.ml,
                                boxShadow: '0 0 0 2px #000',
                              }}
                            />
                          ))}
                        </span>
                        {o.fr}
                      </div>
                    ) : null}
                  </div>
                  {artist ? (
                    <img
                      className="pl-face"
                      src={o.img}
                      alt={o.n}
                      style={{
                        borderRadius: '50%',
                        objectFit: 'cover',
                        boxShadow: '0 0 0 5px #FF6B3F,0 24px 60px rgba(0,0,0,.6)',
                      }}
                    />
                  ) : null}
                </div>
              </div>
            </section>
            {artist ? (
              <section className="wrap" style={{ paddingTop: '52px' }}>
                <h2 style={ui.h2x}>
                  <Bar />
                  <span>Listen</span>
                </h2>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '20px' }}>
                  {listen.map((l, i) => (
                    <a
                      key={i}
                      href={l.u}
                      target="_blank"
                      rel="noopener"
                      style={{
                        ...ui.pill,
                        height: '52px',
                        borderRadius: '26px',
                        background: '#262626',
                        color: '#fff',
                        textDecoration: 'none',
                      }}
                    >
                      {l.n}
                    </a>
                  ))}
                </div>
              </section>
            ) : null}
            <section className="wrap" style={{ paddingTop: '64px' }}>
              <h2 style={ui.h2x}>
                <Bar />
                <span>
                  Next <span style={{ color: '#FF6B3F' }}>{nightW}</span>
                </span>
              </h2>
              {hasN ? (
                <div className={nxCls}>
                  {next.map((e, i) => (
                    <button
                      key={i}
                      type="button"
                      className="pl-k"
                      onClick={e.go}
                      aria-label={e.label}
                      style={{
                        ...ui.bare,
                        display: 'flex',
                        alignItems: 'stretch',
                        borderRadius: '26px',
                        overflow: 'hidden',
                        background: '#1A1A1A',
                        width: '100%',
                      }}
                    >
                      <span
                        className="pl-kp"
                        aria-hidden="true"
                        style={{ position: 'relative', flexShrink: '0', overflow: 'hidden' }}
                      >
                        <Poster ev={e.id} />
                      </span>
                      <span
                        style={{
                          flex: '1',
                          minWidth: '0',
                          padding: '20px 22px',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'center',
                        }}
                      >
                        <span
                          style={{
                            fontSize: 'clamp(20px,2cqw,26px)',
                            lineHeight: '1.15',
                            fontWeight: '600',
                            letterSpacing: '-.02em',
                          }}
                        >
                          {e.name}
                        </span>
                        <span
                          style={{
                            fontSize: '16px',
                            lineHeight: '1.4',
                            color: '#DADADA',
                            marginTop: '6px',
                          }}
                        >
                          {e.when}
                        </span>
                        <span style={{ fontSize: '16px', lineHeight: '1.4', color: '#DADADA' }}>
                          {e.at}
                        </span>
                        <span
                          style={{
                            fontSize: '17px',
                            fontWeight: '600',
                            color: '#FF6B3F',
                            marginTop: '10px',
                          }}
                        >
                          {e.act}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              ) : null}
              {noN ? (
                <div
                  style={{
                    marginTop: '24px',
                    borderRadius: '26px',
                    boxShadow: 'inset 0 0 0 1.5px rgba(255,255,255,.2)',
                    padding: '36px 28px',
                  }}
                >
                  <h3
                    style={{
                      margin: '0',
                      fontSize: '22px',
                      fontWeight: '600',
                      letterSpacing: '-.015em',
                    }}
                  >
                    No upcoming nights
                  </h3>
                  <p
                    style={{
                      margin: '8px 0 0',
                      fontSize: '17px',
                      lineHeight: '1.45',
                      color: '#C8C8C8',
                    }}
                  >
                    {noT}
                  </p>
                </div>
              ) : null}
            </section>
            <div className="wrap" style={{ paddingTop: '64px' }}>
              <div className={loCls}>
                {hasP ? (
                  <section style={{ minWidth: '0' }}>
                    <h2 style={ui.h2x}>
                      <Bar />
                      <span>
                        Past <span style={{ color: '#FF6B3F' }}>nights</span>
                      </span>
                    </h2>
                    <div className="pl-ps">
                      {past.map((e, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={e.go}
                          aria-label={e.label}
                          style={{ ...ui.bare, display: 'block', width: '100%' }}
                        >
                          <span
                            aria-hidden="true"
                            style={{
                              display: 'block',
                              position: 'relative',
                              width: '100%',
                              aspectRatio: '.8',
                              borderRadius: '20px',
                              overflow: 'hidden',
                            }}
                          >
                            <Poster ev={e.id} />
                          </span>
                          <span
                            style={{
                              display: 'block',
                              fontSize: '17px',
                              fontWeight: '600',
                              letterSpacing: '-.01em',
                              marginTop: '12px',
                            }}
                          >
                            {e.name}
                          </span>
                          <span
                            style={{
                              display: 'block',
                              fontSize: '15px',
                              color: '#C8C8C8',
                              marginTop: '2px',
                            }}
                          >
                            {e.was}
                          </span>
                        </button>
                      ))}
                    </div>
                  </section>
                ) : null}
                {venue ? (
                  <section style={{ minWidth: '0' }}>
                    <h2 style={ui.h2x}>
                      <Bar />
                      <span>
                        Where <span style={{ color: '#FF6B3F' }}>it is</span>
                      </span>
                    </h2>
                    <a
                      href={maps}
                      target="_blank"
                      rel="noopener"
                      aria-label={mapL}
                      style={{
                        display: 'block',
                        position: 'relative',
                        height: '276px',
                        marginTop: '24px',
                        borderRadius: '26px',
                        overflow: 'hidden',
                        background: '#0D0D0D',
                      }}
                    >
                      <img
                        loading="lazy"
                        decoding="async"
                        src="/design-assets/img/map.webp"
                        alt=""
                        style={{
                          position: 'absolute',
                          left: mx,
                          top: my,
                          width: '2480px',
                          height: '1240px',
                          maxWidth: 'none',
                          filter: 'brightness(1.25)',
                        }}
                      />
                      <span
                        style={{
                          position: 'absolute',
                          left: 'calc(50% - 12px)',
                          top: '126px',
                          width: '24px',
                          height: '24px',
                          borderRadius: '50%',
                          background: '#FF6B3F',
                          boxShadow: '0 0 0 4px #fff,0 0 34px 10px rgba(255,107,63,.6)',
                        }}
                      />
                      <span
                        style={{
                          position: 'absolute',
                          right: '10px',
                          bottom: '10px',
                          fontSize: '12px',
                          color: '#E0E0E0',
                          background: 'rgba(0,0,0,.78)',
                          padding: '4px 9px',
                          borderRadius: '12px',
                        }}
                      >
                        © OpenStreetMap contributors
                      </span>
                    </a>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                        marginTop: '16px',
                      }}
                    >
                      <div style={{ fontSize: '18px', fontWeight: '600' }}>{o.a}, Pune</div>
                      <a
                        href={dirs}
                        target="_blank"
                        rel="noopener"
                        style={{
                          ...ui.pill,
                          background: '#fff',
                          color: '#000',
                          textDecoration: 'none',
                        }}
                      >
                        Directions
                      </a>
                    </div>
                  </section>
                ) : null}
              </div>
            </div>
          </main>
          <div style={{ marginTop: '88px' }}>
            <SiteFooter go={go} tell={tell} />
          </div>
          <div className="m tabs">
            <PhoneTabs active={act} go={go} tell={tell} />
          </div>
        </div>
      </div>
    );
  }
}
