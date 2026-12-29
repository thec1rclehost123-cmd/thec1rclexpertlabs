import React from 'react';
import Base from '../ui/Base.jsx';
import { ui } from '../ui/styles.js';
import { Icon } from '../ui/Icon.jsx';
import { SCN, ALL, nyeOf, inWeekend, many } from '../data/places.js';
import Pager from '../components/Pager.jsx';
import PhoneTabs from '../components/PhoneTabs.jsx';
import Poster from '../components/Poster.jsx';
import PosterCard from '../components/PosterCard.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import SiteHeader from '../components/SiteHeader.jsx';
import '../styles/Explore.css';

// Explore
const FT = ['lamp', 'laser', 'disco', 'gold', 'eclipse'],
  AC = 'All cities';
export default class Explore extends Base {
  state = {
    at: 0,
    hold: false,
    Type: 'All types',
    Sort: 'Soonest',
    Date: 'Any date',
    City: AC,
    retry: false,
  };
  componentDidMount() {
    this.start(FT.length, 6);
  }
  // Moves on by itself, and waits while a mouse or the keyboard is on it.
  start(n, secs) {
    const calm =
      typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion:reduce)').matches;
    this.ms = 0;
    if (!calm)
      this.t = setInterval(() => {
        const h = document.querySelector('.xp-h');
        if (
          this.state.hold ||
          document.hidden ||
          innerHeight > 1500 ||
          innerWidth > 3000 ||
          !h ||
          h.getBoundingClientRect().bottom < 0
        )
          return;
        this.ms += 500;
        if (this.ms >= secs * 1000) this.show((this.state.at + 1) % n);
      }, 500);
  }
  show = (at) => {
    this.ms = 0;
    this.setState({ at });
  };
  holdOn = (e) => {
    if (
      e.type === 'focus'
        ? e.target.matches && e.target.matches(':focus-visible')
        : e.pointerType === 'mouse'
    )
      this.setState({ hold: true });
  };
  // A sideways swipe on a touch screen changes the poster.
  down = (e) => {
    this.x = e.pointerType === 'mouse' ? null : e.clientX;
  };
  lost = () => {
    this.x = null;
  };
  up = (e) => {
    if (this.x == null) return;
    const d = e.clientX - this.x;
    this.x = null;
    if (Math.abs(d) >= 36) this.show((this.state.at + (d < 0 ? 1 : FT.length - 1)) % FT.length);
  };
  holdOff = () => {
    if (this.state.hold) this.setState({ hold: false });
  };
  componentWillUnmount() {
    clearInterval(this.t);
  }
  renderVals() {
    const S = this.state;
    const go = this.props.go || (() => {});
    const all = ALL();
    const away = S.City !== AC && S.City !== 'Pune';
    const mode = away ? 'empty' : S.retry ? 'on' : this.props.mode || 'on';
    const err = mode === 'error';
    const emptyCity = mode === 'empty';
    const feat = FT.map((k, i) => {
      const e = all.find((x) => x.id === k);
      const is = i === S.at;
      const open = () => go('event', { ev: k });
      return Object.assign({}, e, {
        is,
        off: !is,
        o: is ? 1 : 0,
        v: is ? 'visible' : 'hidden',
        where: e.venue + ', Pune',
        go: open,
        verb: e.price ? 'Get tickets' : 'Join the guestlist',
        who: 'See who’s going to ' + e.name,
        label: [e.name, e.long, e.time, e.venue, e.cost].join(', '),
      });
    });
    const kinds = Object.keys(SCN);
    const kind = kinds.find((k) => SCN[k][0] === S.Type);
    const D = { 'This weekend': inWeekend, 'New Year’s Eve': nyeOf };
    const list = all.filter(
      (e) => (!kind || SCN[kind][1].includes(e.id)) && (!D[S.Date] || D[S.Date](e)),
    );
    if (S.Sort === 'Lowest price') list.sort((a, b) => a.price - b.price || a.t - b.t);
    const none = mode === 'on' && !list.length;
    const set = (k) => (x) => this.setState({ [k]: x.target.value, retry: true });
    return {
      go: this.props.go,
      tell: this.props.tell,
      on: mode === 'on',
      loading: mode === 'loading',
      halt: err || emptyCity || none,
      has: mode === 'on' && list.length > 0,
      glow:
        mode === 'on'
          ? 'radial-gradient(ellipse 46% 420px at 92% 1420px,rgba(150,61,35,.4),rgba(0,0,0,0)),radial-gradient(ellipse 40% 520px at 0 1700px,rgba(120,49,28,.3),rgba(0,0,0,0)),#000'
          : '#000',
      padT: mode === 'on' ? '44px' : mode === 'loading' ? '56px' : '30px',
      haltT: none
        ? 'No events match'
        : err
          ? 'Couldn’t load events'
          : 'Not in ' + (away ? S.City : 'Mumbai') + ' yet',
      haltP: none
        ? 'Try another type or date.'
        : err
          ? 'Check your connection and try again.'
          : 'We’re live in Pune for now. More cities are on the way.',
      haltB: none ? 'Show all events' : err ? 'Try again' : 'See Pune',
      haltGo: () =>
        this.setState(
          none ? { Type: 'All types', Date: 'Any date' } : { City: 'Pune', retry: true },
        ),
      ghosts: [1, 2, 3, 4, 5].map((n) => ({ n })),
      faces: [
        '/design-assets/img/kabir.webp',
        '/design-assets/img/tara.webp',
        '/design-assets/img/arya.webp',
        '/design-assets/img/riya.webp',
        '/design-assets/img/isha.webp',
        '/design-assets/img/meher.webp',
      ].map((img, i) => ({ img, z: 9 - i })),
      feat,
      names: feat.map((e) => e.name),
      at: S.at,
      show: this.show,
      hold: S.hold,
      holdOn: this.holdOn,
      holdOff: this.holdOff,
      down: this.down,
      up: this.up,
      lost: this.lost,
      city: emptyCity ? (away ? S.City : 'Mumbai') : S.City,
      found: many(list.length),
      cards: list.map((e) => ({ id: e.id, go: () => go('event', { ev: e.id }) })),
      Type: S.Type,
      setType: set('Type'),
      oType: ['All types'].concat(kinds.map((k) => SCN[k][0])),
      Sort: S.Sort,
      setSort: set('Sort'),
      oSort: ['Soonest', 'Lowest price'],
      Date: S.Date,
      setDate: set('Date'),
      oDate: ['Any date', 'This weekend', 'New Year’s Eve'],
      City: emptyCity && !away ? 'Mumbai' : S.City,
      setCity: set('City'),
      oCity: [AC, 'Pune', 'Mumbai', 'Bengaluru', 'Goa', 'Nashik'],
    };
  }

  render() {
    const {
      City,
      Date,
      Sort,
      Type,
      at,
      cards,
      city,
      down,
      faces,
      feat,
      found,
      ghosts,
      glow,
      go,
      halt,
      haltB,
      haltGo,
      haltP,
      haltT,
      has,
      holdOff,
      holdOn,
      loading,
      lost,
      names,
      oCity,
      oDate,
      oSort,
      oType,
      on,
      padT,
      setCity,
      setDate,
      setSort,
      setType,
      show,
      tell,
      up,
    } = { ...this.props, ...this.renderVals() };
    return (
      <div>
        <div
          style={{
            container: 'ev / inline-size',
            position: 'relative',
            overflowX: 'clip',
            background: glow,
            color: '#fff',
            fontFamily: '-apple-system,BlinkMacSystemFont,system-ui,sans-serif',
            WebkitFontSmoothing: 'antialiased',
          }}
        >
          <div style={{ position: 'sticky', top: '0', zIndex: '30', pointerEvents: 'none' }}>
            <SiteHeader active="explore" go={go} tell={tell} />
          </div>
          <main>
            {on ? (
              <section
                className="xp-h"
                aria-label="Featured nights"
                onPointerEnter={holdOn}
                onPointerLeave={holdOff}
                onFocus={holdOn}
                onBlur={holdOff}
                onPointerDown={down}
                onPointerUp={up}
                onPointerCancel={lost}
              >
                {feat.map((e, i) => (
                  <div key={i} className="xp-bg" aria-hidden="true" style={{ opacity: e.o }}>
                    <img
                      src={e.img}
                      alt=""
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        objectPosition: '50% 30%',
                      }}
                    />
                  </div>
                ))}
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    inset: '0',
                    background:
                      'linear-gradient(180deg,rgba(0,0,0,.5) 0,rgba(0,0,0,.12) 26%,rgba(0,0,0,.2) 62%,#000)',
                  }}
                />
                {feat.map((e, i) => (
                  <div
                    key={i}
                    className="xp-l"
                    aria-hidden={e.off}
                    style={{ opacity: e.o, visibility: e.v }}
                  >
                    <div className="xp-i">
                      <button
                        type="button"
                        className="xp-po"
                        onClick={e.go}
                        aria-label={e.label}
                        style={{ border: '0', padding: '0', background: e.col }}
                      >
                        <Poster ev={e.id} />
                      </button>
                      <div style={{ position: 'relative', zIndex: '1', minWidth: '0' }}>
                        <h2 className="xp-t" style={ui.live}>
                          {e.name}
                        </h2>
                        <div className="xp-m">
                          <span>
                            <Icon name="cal" />
                            {e.long}
                          </span>
                          <span>
                            <Icon name="clock" />
                            {e.time}
                          </span>
                          <span>
                            <Icon name="pin" />
                            {e.where}
                          </span>
                        </div>
                        <div className="xp-ct">
                          <button
                            type="button"
                            className="xp-b"
                            onClick={e.go}
                            style={{
                              ...ui.pill,
                              height: '56px',
                              borderRadius: '28px',
                              padding: '0 32px',
                              background: '#fff',
                              color: '#000',
                              fontSize: '17px',
                              fontWeight: '700',
                              flexShrink: '0',
                            }}
                          >
                            {e.verb}
                          </button>
                          <button
                            type="button"
                            className="xp-w"
                            onClick={e.go}
                            aria-label={e.who}
                            style={ui.bare}
                          >
                            <span className="xp-fs">
                              {faces.map((f, i) => (
                                <img
                                  key={i}
                                  src={f.img}
                                  alt=""
                                  style={{ zIndex: f.z, boxShadow: `0 0 0 2px ${e.col}` }}
                                />
                              ))}
                            </span>
                            <span className="xp-wt">Kabir, Tara and others going</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
                <div className="xp-pg">
                  <Pager names={names} at={at} pick={show} />
                </div>
              </section>
            ) : null}
            {loading ? (
              <div
                className="wrap"
                role="status"
                aria-label="Loading events"
                style={{ paddingTop: '20px' }}
              >
                <div className="xp-i" style={{ height: '600px', paddingTop: '0' }}>
                  <div data-sk className="xp-po" style={{ boxShadow: 'none' }} />
                  <div style={{ flex: '1' }}>
                    <div data-sk style={{ height: '84px', borderRadius: '18px' }} />
                    <div
                      data-sk
                      style={{
                        height: '24px',
                        width: '60%',
                        borderRadius: '12px',
                        marginTop: '24px',
                      }}
                    />
                    <div
                      data-sk
                      style={{
                        height: '56px',
                        width: '190px',
                        borderRadius: '28px',
                        marginTop: '28px',
                      }}
                    />
                  </div>
                </div>
              </div>
            ) : null}
            <section className="wrap" style={{ paddingTop: padT }}>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '20px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'baseline',
                    gap: '4px 14px',
                  }}
                >
                  <h1
                    style={{
                      margin: '0',
                      fontSize: 'clamp(28px,2.8cqw,38px)',
                      lineHeight: '1.1',
                      fontWeight: '700',
                      letterSpacing: '-.035em',
                    }}
                  >
                    What’s on in <span style={{ color: '#FF6B3F' }}>{city}</span>
                  </h1>
                  {on ? (
                    <span
                      role="status"
                      style={{ fontSize: '16px', fontWeight: '600', color: '#B8B8B8' }}
                    >
                      {found}
                    </span>
                  ) : null}
                </div>
                <div className="xp-bar" role="group" aria-label="Filter events">
                  <div className="xp-f">
                    <select aria-label="Type" value={Type ?? ''} onChange={setType}>
                      {oType.map((o, i) => (
                        <option key={i} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                    <span aria-hidden="true" className="xp-c">
                      <Icon name="down" />
                    </span>
                  </div>
                  <div className="xp-f">
                    <select aria-label="Sort by" value={Sort ?? ''} onChange={setSort}>
                      {oSort.map((o, i) => (
                        <option key={i} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                    <span aria-hidden="true" className="xp-c">
                      <Icon name="down" />
                    </span>
                  </div>
                  <div className="xp-f">
                    <select aria-label="Date" value={Date ?? ''} onChange={setDate}>
                      {oDate.map((o, i) => (
                        <option key={i} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                    <span aria-hidden="true" className="xp-c">
                      <Icon name="down" />
                    </span>
                  </div>
                  <div className="xp-f">
                    <select aria-label="City" value={City ?? ''} onChange={setCity}>
                      {oCity.map((o, i) => (
                        <option key={i} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                    <span aria-hidden="true" className="xp-c">
                      <Icon name="down" />
                    </span>
                  </div>
                </div>
              </div>
              {loading ? (
                <div className="xp-g">
                  {ghosts.map((g, i) => (
                    <div key={i} data-sk style={{ aspectRatio: '3/4' }} />
                  ))}
                </div>
              ) : null}
              {has ? (
                <div className="xp-g">
                  {cards.map((c, i) => (
                    <div key={i} style={{ minWidth: '0' }}>
                      <PosterCard item={c} />
                    </div>
                  ))}
                </div>
              ) : null}
            </section>
            {halt ? (
              <div className="wrap" style={{ paddingTop: '26px' }}>
                <div
                  style={{
                    position: 'relative',
                    minHeight: '470px',
                    display: 'flex',
                    alignItems: 'flex-end',
                    justifyContent: 'center',
                  }}
                >
                  <div
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      inset: '0',
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill,minmax(170px,1fr))',
                      gap: '16px',
                      WebkitMaskImage: 'linear-gradient(180deg,#000,transparent 62%)',
                      maskImage: 'linear-gradient(180deg,#000,transparent 62%)',
                      overflow: 'hidden',
                    }}
                  >
                    {ghosts.map((g, i) => (
                      <div
                        key={i}
                        style={{
                          height: '256px',
                          borderRadius: '24px',
                          boxShadow: 'inset 0 0 0 1.5px rgba(255,255,255,.2)',
                        }}
                      >
                        <div
                          style={{
                            margin: '176px 16px 0',
                            height: '12px',
                            width: '58%',
                            borderRadius: '6px',
                            background: 'rgba(255,255,255,.17)',
                          }}
                        />
                        <div
                          style={{
                            margin: '12px 16px 0',
                            height: '10px',
                            width: '74%',
                            borderRadius: '5px',
                            background: 'rgba(255,255,255,.1)',
                          }}
                        />
                      </div>
                    ))}
                  </div>
                  <div
                    role="status"
                    style={{ position: 'relative', textAlign: 'center', maxWidth: '420px' }}
                  >
                    <h2
                      style={{
                        margin: '0',
                        fontSize: '28px',
                        lineHeight: '1.2',
                        fontWeight: '600',
                        letterSpacing: '-.02em',
                      }}
                    >
                      {haltT}
                    </h2>
                    <p
                      style={{
                        margin: '10px 0 24px',
                        fontSize: '17px',
                        lineHeight: '1.45',
                        color: '#C8C8C8',
                      }}
                    >
                      {haltP}
                    </p>
                    <button
                      type="button"
                      onClick={haltGo}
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
                      {haltB}
                    </button>
                  </div>
                </div>
              </div>
            ) : null}
          </main>
          <div style={{ marginTop: '88px' }}>
            <SiteFooter go={go} tell={tell} />
          </div>
          <div className="m tabs">
            <PhoneTabs active="explore" go={go} tell={tell} />
          </div>
        </div>
      </div>
    );
  }
}
