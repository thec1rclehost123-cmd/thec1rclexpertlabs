import React from 'react';
import Base, { css } from '../ui/Base.jsx';
import { ui } from '../ui/styles.js';
import { Bar } from '../ui/Icon.jsx';
import { EV, long } from '../data/events.js';
import { VN, ALL } from '../data/places.js';
import EventCard from '../components/EventCard.jsx';
import PhoneTabs from '../components/PhoneTabs.jsx';
import Poster from '../components/Poster.jsx';
import Scenes from '../components/Scenes.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import SiteHeader from '../components/SiteHeader.jsx';
import '../styles/Home.css';

// Home
const FE = ['lamp', 'signal', 'laser', 'eclipse', 'disco', 'neon', 'room'],
  FN = FE.length;
export default class Home extends Base {
  // The live site's ring: posters 27.47 degrees apart (33.7 on phones), turning about 3.45 degrees a second. The seven nights go round twice so the ring has no gap.
  pos = 0;
  goal = null;
  key = false;
  drag = null;
  slid = false;
  // Nothing on this page moves unless someone can see it. Each moving section is watched and carries data-on while it is on screen;
  // on the flat canvas (a screen as tall as the whole page, or the long strip of phones) nothing switches on at all.
  componentDidMount() {
    let root = this.el && this.el.closest('main');
    while (root && root.parentElement && !root.querySelector('.hm-app')) root = root.parentElement;
    if (!root) return;
    this.mq =
      typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion:reduce)') : null;
    this.parts = [...root.querySelectorAll('.hm-live,.hm-fan,.hm-rope,.hm-app')];
    this.seen = new Set(typeof IntersectionObserver === 'function' ? [] : this.parts);
    this.sync = () => {
      const still = innerHeight > 2400 || innerWidth > 3000 || !!(this.mq && this.mq.matches);
      this.parts.forEach((p) => p.toggleAttribute('data-on', !still && this.seen.has(p)));
      this.film();
      this.turn();
      this.wake();
    };
    if (typeof IntersectionObserver === 'function') {
      this.io = new IntersectionObserver((l) => {
        l.forEach((e) => {
          if (e.isIntersecting) this.seen.add(e.target);
          else this.seen.delete(e.target);
        });
        this.sync();
      });
      this.parts.forEach((p) => this.io.observe(p));
    }
    // The bar changes colour when the cream section reaches the strip at the top where it sits.
    const app = root.querySelector('.hm-app');
    if (app && typeof IntersectionObserver === 'function') {
      this.lite = new IntersectionObserver(
        (l) =>
          app
            .closest('main')
            .parentElement.toggleAttribute('data-lite', l[l.length - 1].isIntersecting),
        { rootMargin: '0px 0px -96% 0px' },
      );
      this.lite.observe(app);
    }
    addEventListener('resize', this.sync);
    if (this.mq && this.mq.addEventListener) this.mq.addEventListener('change', this.sync);
    this.sync();
  }
  componentWillUnmount() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.el = null;
    if (this.io) this.io.disconnect();
    if (this.lite) this.lite.disconnect();
    if (this.sync) {
      removeEventListener('resize', this.sync);
      if (this.mq && this.mq.removeEventListener) this.mq.removeEventListener('change', this.sync);
    }
  }
  runs = () => !!this.el && this.el.hasAttribute('data-on');
  wake() {
    if (this.raf || !this.el || !(this.runs() || this.goal != null)) return;
    let last = 0;
    const step = (t) => {
      this.raf = 0;
      if (!this.el || !(this.runs() || this.goal != null)) return;
      if (last && t - last < 13) {
        this.raf = requestAnimationFrame(step);
        return;
      }
      const dt = Math.min(0.1, last ? (t - last) / 1000 : 0);
      last = t;
      if (!this.drag) {
        if (this.goal != null) {
          this.pos =
            this.mq && this.mq.matches
              ? this.goal
              : this.pos + (this.goal - this.pos) * (1 - Math.exp(-dt * 6));
          if (Math.abs(this.goal - this.pos) < 0.004) {
            this.pos = this.goal;
            this.goal = null;
          }
        } else if (!this.key) this.pos += (dt * 3.45) / 27.47;
        this.turn();
        const dot = this.el.querySelector('[data-front] .hm-fd i');
        if (dot) dot.style.opacity = (0.725 + 0.275 * Math.cos(t / 318.3)).toFixed(2);
      }
      // By itself the ring turns slowly, so 30 steps a second is enough; a drag or a jump gets every frame.
      if (this.goal == null && !this.drag) {
        this.raf = -1;
        setTimeout(() => {
          if (this.raf === -1) this.raf = requestAnimationFrame(step);
        }, 22);
      } else this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }
  ring = (el) => {
    this.el = el;
    if (el) this.turn();
  };
  turn() {
    const el = this.el;
    if (!el) return;
    const cards = el.querySelectorAll('.hm-fc');
    const n = cards.length;
    const w = el.clientWidth;
    if (!n || !w) return;
    const small = w < 860;
    const r = (this.r = small ? cards[0].offsetWidth * 1.7 : Math.min(w * 0.48, 684));
    const drop = small ? 0.2677 : 0.218;
    const gap = (this.gap = small ? 33.7 : 27.47);
    for (let i = 0; i < n; i++) {
      let o = (((i - this.pos) % n) + n) % n;
      if (o > n / 2) o -= n;
      const s = cards[i].style;
      const a = Math.max(-104.4, Math.min(104.4, o * gap));
      const q = (a * Math.PI) / 180;
      const c = 1 - Math.cos(q);
      const op = Math.max(0.2, 1 - Math.abs(a) * 0.00798);
      const far = Math.abs(o) * gap > 118;
      s.visibility = far ? 'hidden' : 'visible';
      if (far) continue;
      s.transform =
        'translateX(' +
        (r * Math.sin(q)).toFixed(2) +
        'px) translateY(' +
        (r * drop * c).toFixed(2) +
        'px) rotateY(' +
        (-a).toFixed(3) +
        'deg) rotateZ(' +
        Math.max(-4.5, Math.min(4.5, a * 0.08)).toFixed(3) +
        'deg)';
      s.opacity = op.toFixed(2);
      const z = Math.round(75 + 225 * op);
      const f = Math.abs(o) < 0.5;
      if (cards[i].z !== z) s.zIndex = cards[i].z = z;
      if (cards[i].f !== f) {
        cards[i].f = f;
        cards[i].toggleAttribute('data-front', f);
      }
    }
  }
  near = (i, n) => {
    let d = (((i - this.pos) % n) + n) % n;
    if (d > n / 2) d -= n;
    this.goal = this.pos + d;
    this.wake();
  };
  keyIn = (e) => {
    if (!e.target.matches || !e.target.matches(':focus-visible')) return;
    this.key = true;
    const c = e.target.closest('[data-i]');
    if (c) this.near(+c.getAttribute('data-i'), FN * 2);
  };
  keyOut = () => {
    this.key = false;
  };
  down = (e) => {
    this.drag = { x: e.clientX, p: this.pos };
    this.slid = false;
  };
  move = (e) => {
    const d = this.drag;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 8) this.slid = true;
    if (this.slid) {
      this.pos = d.p - dx / (this.r * Math.sin((this.gap * Math.PI) / 180));
      this.turn();
    }
  };
  up = () => {
    if (!this.drag) return;
    this.drag = null;
    if (this.slid) {
      this.goal = Math.round(this.pos);
      this.wake();
      setTimeout(() => {
        this.slid = false;
      }, 60);
    }
  };
  // The video loads and plays only while the opening screen is in view; until then the still photo behind it shows. Browsers only start video that is muted in script.
  vid = (v) => {
    this.v = v;
    if (v) {
      v.muted = true;
      v.loop = true;
      v.playsInline = true;
      this.film();
    }
  };
  film() {
    const v = this.v;
    if (!v) return;
    const on = !!v.closest('[data-on]');
    const top = v.closest('main');
    if (top && top.parentElement) top.parentElement.toggleAttribute('data-film', on);
    if (on && v.paused) {
      const p = v.play();
      if (p && p.catch) p.catch(() => {});
    } else if (!on && !v.paused) v.pause();
  }
  renderVals() {
    const go = this.props.go || (() => {});
    const all = ALL();
    const open = (e) =>
      Object.assign({}, e, {
        go: () => go('event', { ev: e.id }),
        label: [e.name, e.long, e.time, e.venue, e.cost].join(', '),
      });
    const fan = FE.concat(FE).map((id, i) => {
      const e = all.find((x) => x.id === id);
      const twin = i >= FN;
      return Object.assign(open(e), {
        i,
        twin,
        tab: twin ? -1 : 0,
        pick: () => {
          if (!this.slid) go('event', { ev: id });
        },
      });
    });
    // Three ropes of photos; each row is listed twice so the loop has no seam.
    const MO = [
      '/design-assets/img/mo1.webp',
      '/design-assets/img/mo2.webp',
      '/design-assets/img/mo3.webp',
      '/design-assets/img/mo4.webp',
      '/design-assets/img/mo5.webp',
      '/design-assets/img/mo6.webp',
      '/design-assets/img/mo7.webp',
      '/design-assets/img/mo8.webp',
      '/design-assets/img/mo9.webp',
      '/design-assets/img/mo10.webp',
    ];
    const R = ['1.5deg', '-1.4deg', '2.2deg', '-1.8deg', '-3deg'];
    const rope = (k, b) => {
      const r = Array.from({ length: 10 }, (x, i) => ({
        img: MO[(i * [1, 3, 7][k] + [0, 5, 4][k]) % 10],
        r: R[(i + k) % 5],
        n: '0' + ((i % 5) + 1),
      }));
      return { cls: b ? 'hm-tr b' : 'hm-tr', pics: r.concat(r) };
    };
    // Posters spiral out clockwise: 24 to a turn, each turn 1.56 times wider.
    const SQ = ['eclipse', 'afro', 'midnight', 'signal', 'aqua', 'neon', 'room'];
    const spiral = Array.from({ length: 88 }, (x, i) => {
      const a = -58 + 90 + i * 15;
      const r = 195 * Math.pow(1.56, i / 24);
      const w = Math.round(r * 0.14 + 4);
      return {
        img: EV[SQ[i % 7]].img,
        st:
          'position:absolute;width:' +
          w +
          'px;height:' +
          w +
          'px;left:' +
          -w / 2 +
          'px;top:' +
          -w / 2 +
          'px;object-fit:cover;object-position:50% 12%;transform:rotate(' +
          a +
          'deg) translateY(-' +
          Math.round(r) +
          'px)',
      };
    });
    return {
      go: this.props.go,
      tell: this.props.tell,
      fan,
      ring: this.ring,
      keyIn: this.keyIn,
      keyOut: this.keyOut,
      down: this.down,
      move: this.move,
      up: this.up,
      explore: () => go('explore'),
      vid: this.vid,
      app: () => go('app'),
      hosts: () => go('hosts'),
      forYou: ['disco', 'neon', 'lamp', 'afro', 'aqua'].map((id) => ({
        id,
        h: 300,
        go: () => go('event', { ev: id }),
      })),
      venues: ['base', 'kila', 'glass', 'sub'].map((v) =>
        Object.assign({}, VN[v], { go: () => go('venue', v) }),
      ),
      ropes: [rope(0), rope(1, true), rope(2)],
      spiral,
    };
  }

  render() {
    const {
      app,
      down,
      explore,
      fan,
      forYou,
      go,
      hosts,
      keyIn,
      keyOut,
      move,
      ring,
      ropes,
      spiral,
      tell,
      up,
      venues,
      vid,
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
          <div>
            <div style={{ position: 'sticky', top: '0', zIndex: '30', pointerEvents: 'none' }}>
              <SiteHeader active="home" go={go} tell={tell} />
            </div>
            <main>
              <section className="hm-live" aria-label="THE C1RCLE">
                <img className="hm-still" src="/design-assets/img/herostill.webp" alt="" />
                <video
                  ref={vid}
                  src="/design-assets/img/hero.mp4"
                  muted
                  loop
                  playsInline
                  preload="none"
                  aria-hidden="true"
                  tabIndex="-1"
                />
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    inset: '0',
                    background:
                      'linear-gradient(180deg,rgba(0,0,0,.52) 0,rgba(0,0,0,.5) 62%,rgba(0,0,0,.86) 78%,#000 90%)',
                  }}
                />
                <div className="hm-lt">
                  <h1 className="hm-w" style={ui.live}>
                    THE C1RCLE
                  </h1>
                  <p
                    style={{
                      margin: '26px 0 0',
                      maxWidth: '600px',
                      fontSize: '17px',
                      lineHeight: '1.55',
                      color: '#E4E4E4',
                    }}
                  >
                    Discover the right nights, book entry, run guestlists, track promoters, and move
                    people from online hype to real doors.
                  </p>
                  <div className="hm-lb">
                    <button
                      type="button"
                      onClick={explore}
                      style={{ background: '#fff', color: '#000' }}
                    >
                      ENTER THE C1RCLE
                    </button>
                    <button
                      type="button"
                      onClick={app}
                      style={{
                        background: 'rgba(255,255,255,.1)',
                        color: '#fff',
                        WebkitBackdropFilter: 'blur(12px)',
                        backdropFilter: 'blur(12px)',
                        boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.26)',
                      }}
                    >
                      SEE THE APP
                    </button>
                  </div>
                </div>
              </section>
              <section
                className="hm-ft"
                aria-label="Featured events"
                onFocus={keyIn}
                onBlur={keyOut}
              >
                <p className="hm-ey">Upcoming events</p>
                <h2 className="hm-fh">
                  Featured <span style={{ color: '#FF6B3F' }}>Events</span>
                </h2>
                <div
                  className="hm-fan"
                  ref={ring}
                  onPointerDown={down}
                  onPointerMove={move}
                  onPointerUp={up}
                  onPointerCancel={up}
                  onPointerLeave={up}
                >
                  {fan.map((e, i) => (
                    <button
                      key={i}
                      type="button"
                      className="hm-fc"
                      data-i={e.i}
                      onClick={e.pick}
                      aria-label={e.label}
                      aria-hidden={e.twin}
                      tabIndex={e.tab}
                    >
                      <span className="hm-fi">
                        <Poster ev={e.id} />
                      </span>
                      <span className="hm-fd">
                        <i />
                        {e.date}
                      </span>
                      <span className="hm-fx">
                        <span className="hm-fv">{e.venue}</span>
                        <span className="hm-fn">{e.name}</span>
                        <span className="hm-fb">
                          <span>
                            Featured
                            <span className="hm-dk"> event</span>
                          </span>
                          <span style={{ color: '#FF6B3F' }}>Enter</span>
                        </span>
                      </span>
                    </button>
                  ))}
                  <span
                    aria-hidden="true"
                    className="hm-sd"
                    style={{
                      left: '0',
                      background: 'linear-gradient(90deg,#000,rgba(0,0,0,.8) 34%,rgba(0,0,0,0))',
                    }}
                  />
                  <span
                    aria-hidden="true"
                    className="hm-sd"
                    style={{
                      right: '0',
                      background: 'linear-gradient(270deg,#000,rgba(0,0,0,.8) 34%,rgba(0,0,0,0))',
                    }}
                  />
                </div>
              </section>
              <div className="hm-gl">
                <section className="wrap hm-s">
                  <h2 style={{ ...ui.h2x, marginBottom: '24px' }}>
                    <Bar />
                    <span>
                      Choose your <span style={{ color: '#FF6B3F' }}>scene</span>
                    </span>
                  </h2>
                  <Scenes go={go} />
                </section>
                <section className="wrap hm-s">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <h2 style={ui.h2x}>
                      <Bar />
                      <span>
                        For <span style={{ color: '#FF6B3F' }}>you</span>
                      </span>
                    </h2>
                    <button
                      type="button"
                      onClick={explore}
                      aria-label="See all events"
                      style={{
                        ...ui.bare,
                        color: '#FF6B3F',
                        fontSize: '16px',
                        fontWeight: '600',
                        height: '44px',
                        minWidth: '44px',
                      }}
                    >
                      See all
                    </button>
                  </div>
                  <div className="hm-fy">
                    {forYou.map((c, i) => (
                      <div key={i} style={{ minWidth: '0' }}>
                        <EventCard item={c} />
                      </div>
                    ))}
                  </div>
                </section>
                <section className="wrap hm-s">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <h2 style={ui.h2x}>
                      <Bar />
                      <span>
                        Top <span style={{ color: '#FF6B3F' }}>venues</span>
                      </span>
                    </h2>
                    <button
                      type="button"
                      onClick={hosts}
                      aria-label="See all venues"
                      style={{
                        ...ui.bare,
                        color: '#FF6B3F',
                        fontSize: '16px',
                        fontWeight: '600',
                        height: '44px',
                        minWidth: '44px',
                      }}
                    >
                      See all
                    </button>
                  </div>
                  <div className="hm-v">
                    {venues.map((v, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={v.go}
                        style={{
                          ...ui.bare,
                          position: 'relative',
                          height: '210px',
                          borderRadius: '24px',
                          overflow: 'hidden',
                        }}
                      >
                        <img
                          src={v.img}
                          alt=""
                          style={{
                            position: 'absolute',
                            inset: '0',
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            objectPosition: v.pos,
                          }}
                        />
                        <span
                          style={{
                            position: 'absolute',
                            inset: '0',
                            background: 'linear-gradient(0deg,rgba(0,0,0,.88),rgba(0,0,0,0) 64%)',
                          }}
                        />
                        <span
                          style={{
                            position: 'absolute',
                            left: '18px',
                            right: '12px',
                            bottom: '16px',
                          }}
                        >
                          <span
                            style={{
                              display: 'block',
                              fontSize: '20px',
                              lineHeight: '1.15',
                              fontWeight: '600',
                              letterSpacing: '-.015em',
                            }}
                          >
                            {v.n}
                          </span>
                          <span
                            style={{
                              display: 'block',
                              fontSize: '15px',
                              color: '#DADADA',
                              marginTop: '3px',
                            }}
                          >
                            {v.a}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                </section>
              </div>
              <section className="hm-mo" aria-label="Moments we live for">
                <p
                  style={{
                    margin: '0 16px 14px',
                    textAlign: 'center',
                    fontSize: '13px',
                    fontWeight: '700',
                    letterSpacing: '.24em',
                    color: '#FF6B3F',
                  }}
                >
                  MEMORIES
                </p>
                <h2
                  style={{
                    ...ui.live,
                    margin: '0 16px 58px',
                    textAlign: 'center',
                    textWrap: 'balance',
                    fontSize: 'clamp(34px,3.6cqw,54px)',
                    lineHeight: '1.02',
                  }}
                >
                  Moments we live for
                </h2>
                {ropes.map((r, i) => (
                  <div key={i} className="hm-rope" aria-hidden="true">
                    <div
                      style={{
                        position: 'absolute',
                        left: '0',
                        right: '0',
                        top: '0',
                        height: '2px',
                        background:
                          'repeating-linear-gradient(90deg,#F2DFA8 0 3px,rgba(255,255,255,.34) 3px 58px)',
                        boxShadow: '0 0 10px rgba(255,255,255,.4)',
                      }}
                    />
                    <div className={r.cls}>
                      {r.pics.map((p, i) => (
                        <div key={i} className="hm-p">
                          <span
                            style={{
                              position: 'absolute',
                              left: '96px',
                              top: '1px',
                              width: '2px',
                              height: '24px',
                              background: '#4A403A',
                            }}
                          />
                          <span
                            style={{
                              position: 'absolute',
                              left: '92px',
                              top: '-4px',
                              width: '10px',
                              height: '10px',
                              borderRadius: '5px',
                              background: '#D9C3A5',
                            }}
                          />
                          <div
                            style={{
                              background: '#F5EFE6',
                              padding: '10px 10px 0',
                              borderRadius: '3px',
                              transform: `rotate(${p.r})`,
                              transformOrigin: '50% 0',
                              boxShadow: '0 14px 30px rgba(0,0,0,.55)',
                            }}
                          >
                            <img
                              src={p.img}
                              alt=""
                              style={{
                                display: 'block',
                                width: '174px',
                                height: '220px',
                                objectFit: 'cover',
                              }}
                            />
                            <span
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                padding: '8px 8px 9px',
                                fontSize: '12px',
                                letterSpacing: '.12em',
                                color: '#B08A5C',
                              }}
                            >
                              <span>’25</span>
                              <span>{p.n}</span>
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </section>
              <section className="hm-app" aria-label="Get the app">
                <div className="hm-sp" aria-hidden="true">
                  <div className="hm-spin">
                    {spiral.map((s, i) => (
                      <img
                        key={i}
                        loading="lazy"
                        decoding="async"
                        src={s.img}
                        alt=""
                        style={css(s.st)}
                      />
                    ))}
                  </div>
                </div>
                <div className="hm-get">
                  <button type="button" onClick={app}>
                    GET THE APP
                  </button>
                  <p
                    style={{
                      margin: '22px 0 0',
                      fontSize: '18px',
                      lineHeight: '1.4',
                      color: '#4A4A4A',
                    }}
                  >
                    Your next great night
                    <br />
                    starts with THE C1RCLE.
                  </p>
                </div>
              </section>
            </main>
          </div>
          <div>
            <SiteFooter go={go} tell={tell} />
          </div>
          <div className="m tabs">
            <PhoneTabs active="home" go={go} tell={tell} />
          </div>
        </div>
      </div>
    );
  }
}
