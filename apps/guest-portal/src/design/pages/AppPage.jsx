import React from 'react';
import Base, { css } from '../ui/Base.jsx';
import { ui } from '../ui/styles.js';
import PhoneTabs from '../components/PhoneTabs.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import SiteHeader from '../components/SiteHeader.jsx';
import '../styles/AppPage.css';

// The app
// Same tour as the live /app page: the phone stays put while the page scrolls, and its screen slides on.
// One scroll listener writes three numbers on the stage (--a hero gone, --s which screen, --p whole tour); CSS does the rest.
// `at` holds the page on one screen (0 to 5, or "end") for the canvas boards.
const HERO = 0.8,
  STEP = 0.7;
export default class AppPage extends Base {
  state = { on: this.props.at > 0 ? +this.props.at : 0 };
  track = (el) => {
    this.el = el;
  };
  componentDidMount() {
    if (this.props.at != null) return;
    this.mq =
      typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion:reduce)') : null;
    this.tick = () => {
      if (!this.raf)
        this.raf = requestAnimationFrame(() => {
          this.raf = 0;
          this.draw();
        });
    };
    document.addEventListener('scroll', this.tick, { capture: true, passive: true });
    addEventListener('resize', this.tick);
    this.draw();
  }
  componentWillUnmount() {
    cancelAnimationFrame(this.raf);
    this.el = null;
    if (this.tick) {
      document.removeEventListener('scroll', this.tick, true);
      removeEventListener('resize', this.tick);
    }
  }
  // How many screens of the tour have been scrolled. Measured against the stage itself, so it holds at any canvas zoom.
  seen() {
    const st = this.el.querySelector('.ap-st');
    const b = st.getBoundingClientRect();
    return b.height ? (b.top - this.el.getBoundingClientRect().top) / b.height : 0;
  }
  draw() {
    if (!this.el) return;
    const st = this.el.querySelector('.ap-st');
    const t = this.seen();
    const still = this.mq && this.mq.matches;
    const cl = (x) => Math.max(0, Math.min(1, x));
    const ease = (x) => x * x * (3 - 2 * x);
    const a = ease(cl(t / HERO));
    const x = Math.max(0, Math.min(5, (t - HERO) / STEP));
    const k = Math.floor(x);
    const s = still ? Math.round(x) : Math.min(5, k + ease(cl((x - k - 0.45) / 0.55)));
    const on = Math.round(s);
    st.style.setProperty('--a', a.toFixed(4));
    st.style.setProperty('--s', s.toFixed(4));
    st.style.setProperty('--p', cl((t - HERO * 0.5) / (HERO * 0.5 + STEP * 5)).toFixed(4));
    if (on !== this.state.on) this.setState({ on });
  }
  jump(i) {
    if (!this.el || !this.tick) return this.setState({ on: i });
    const st = this.el.querySelector('.ap-st');
    const by = (HERO + STEP * (i + 0.1) - this.seen()) * st.offsetHeight;
    let p = this.el.parentElement;
    while (
      p &&
      !(/auto|scroll/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight + 1)
    )
      p = p.parentElement;
    (p || window).scrollBy({ top: by, behavior: this.mq && this.mq.matches ? 'auto' : 'smooth' });
  }
  renderVals() {
    const at = this.props.at;
    const held = at != null && at !== 'end';
    const n = this.state.on;
    const L = [
      [
        'Explore',
        'Find live events',
        'This weekend in Pune, starting with your scene.',
        '/design-assets/img/ap-explore.webp',
      ],
      [
        'Event',
        'See every detail',
        'Who’s playing, who’s going, what to wear.',
        '/design-assets/img/ap-event.webp',
      ],
      [
        'Map',
        'Discover your city',
        'Every night, pinned to the street it’s on.',
        '/design-assets/img/ap-map.webp',
      ],
      [
        'Tickets',
        'Choose your entry',
        'Come alone, as a couple, or take a table.',
        '/design-assets/img/ap-tiers.webp',
      ],
      [
        'People',
        'Meet your people',
        'Know who you’ll find on the floor.',
        '/design-assets/img/ap-people.webp',
      ],
      [
        'Wallet',
        'Keep tickets private',
        'Yours until you send one to a friend.',
        '/design-assets/img/ap-wallet.webp',
      ],
    ];
    return {
      go: this.props.go,
      tell: this.props.tell,
      track: this.track,
      tour: at !== 'end',
      held: held ? '' + at : null,
      hold: held ? { '--a': 1, '--s': n, '--p': (n + 0.5) / 5.5 } : {},
      steps: L.map((x, i) => ({
        k: x[0],
        t: x[1],
        p: x[2],
        img: x[3],
        jump: 'Jump to ' + x[1],
        cur: i === n ? 'true' : 'false',
        go: () => this.jump(i),
      })),
    };
  }

  render() {
    const { go, held, hold, steps, tell, tour, track } = { ...this.props, ...this.renderVals() };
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
            <SiteHeader active="app" go={go} tell={tell} />
          </div>
          <main>
            {tour ? (
              <section className="ap-tr" ref={track} data-at={held} aria-label="The C1RCLE app">
                <div className="ap-st" style={css(hold)}>
                  <div className="ap-gl" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                    <i />
                    <i />
                    <i />
                  </div>
                  <svg className="ap-ring" aria-hidden="true" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="50" />
                    <circle className="on" cx="50" cy="50" r="50" pathLength="1" />
                  </svg>
                  <div
                    className="ap-wd"
                    aria-hidden="true"
                    style={{ ...ui.live, fontWeight: '900' }}
                  >
                    <span>VIBE</span>
                    <span>CONNECT</span>
                    <span>EXPERIENCE</span>
                  </div>
                  <div className="ap-hd">
                    <div className="ap-lb">Discover life offline</div>
                    <h1 style={ui.live}>
                      The C1RCLE <span style={{ color: '#FF6B3F' }}>app</span>
                    </h1>
                    <p
                      style={{
                        margin: '20px auto 0',
                        maxWidth: '560px',
                        fontSize: '19px',
                        lineHeight: '1.45',
                        color: '#EDE6E3',
                        textWrap: 'balance',
                      }}
                    >
                      Your direct key to curated nightlife, exclusive rooms, and instant guestlist
                      entry.
                    </p>
                  </div>
                  <div className="ap-ph" aria-hidden="true">
                    <span
                      className="ap-bt"
                      style={{ left: 'calc(var(--u)*-3)', top: '20%', height: '4%' }}
                    />
                    <span
                      className="ap-bt"
                      style={{ left: 'calc(var(--u)*-3)', top: '27%', height: '7%' }}
                    />
                    <span
                      className="ap-bt"
                      style={{ left: 'calc(var(--u)*-3)', top: '36%', height: '7%' }}
                    />
                    <span
                      className="ap-bt"
                      style={{
                        right: 'calc(var(--u)*-3)',
                        top: '29%',
                        height: '11%',
                        transform: 'scaleX(-1)',
                      }}
                    />
                    <div className="ap-sc">
                      <div className="ap-rl">
                        {steps.map((x, i) => (
                          <img key={i} src={x.img} alt="" />
                        ))}
                      </div>
                      <span className="ap-is" />
                      <span className="ap-sb">
                        <span>9:41</span>
                        <svg viewBox="0 0 76 14" fill="#fff">
                          <rect x="0" y="9" width="3" height="5" rx="1" />
                          <rect x="5" y="6.500" width="3" height="7.500" rx="1" />
                          <rect x="10" y="3.500" width="3" height="10.500" rx="1" />
                          <rect x="15" y="0" width="3" height="14" rx="1" />
                          <path d="M34 13.500l-3-3.200a4.300 4.300 0 0 1 6 0zM28.600 7.800a7.700 7.700 0 0 1 10.800 0l-1.500 1.600a5.500 5.500 0 0 0-7.800 0zM25.900 5a11.500 11.500 0 0 1 16.200 0l-1.500 1.600a9.300 9.300 0 0 0-13.200 0z" />
                          <rect
                            x="48.500"
                            y=".5"
                            width="23"
                            height="13"
                            rx="4"
                            fill="none"
                            stroke="#fff"
                            strokeOpacity=".45"
                          />
                          <rect x="50.500" y="2.500" width="19" height="9" rx="2.300" />
                          <rect x="73" y="4.500" width="2" height="5" rx="1" opacity=".5" />
                        </svg>
                      </span>
                    </div>
                  </div>
                  <div>
                    {steps.map((x, i) => (
                      <div key={i} className="ap-sp">
                        <div className="ap-lb">{x.k}</div>
                        <h2 style={ui.live}>{x.t}</h2>
                        <p>{x.p}</p>
                      </div>
                    ))}
                  </div>
                  <div className="ap-dt" role="group" aria-label="Screens">
                    {steps.map((x, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={x.go}
                        aria-label={x.jump}
                        aria-current={x.cur}
                      >
                        <i />
                      </button>
                    ))}
                  </div>
                </div>
              </section>
            ) : null}
            <section className="ap-e wrap">
              <h2>Discover events, book your entry, and keep your tickets together.</h2>
              <div
                className="ap-ss"
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'center',
                  gap: '14px',
                  marginTop: '44px',
                }}
              >
                <span className="ap-s">
                  <svg
                    aria-hidden="true"
                    width="28"
                    height="28"
                    viewBox="0 0 24 24"
                    fill="#fff"
                    style={{ display: 'block', flexShrink: '0' }}
                  >
                    <path d="M16.700 12.700c0-2.300 1.900-3.400 2-3.500-1.100-1.600-2.800-1.800-3.400-1.800-1.400-.1-2.800.9-3.500.9s-1.800-.9-3-.8c-1.500 0-3 .9-3.800 2.300-1.600 2.800-.4 7 1.200 9.300.8 1.100 1.700 2.400 2.900 2.300 1.200 0 1.600-.7 3-.7s1.800.7 3 .7c1.300 0 2.100-1.100 2.800-2.200.9-1.300 1.300-2.500 1.300-2.600-.1 0-2.500-1-2.500-3.900zM14.400 5.900c.6-.8 1.100-1.900 1-2.900-.9 0-2 .6-2.700 1.400-.6.700-1.100 1.800-1 2.800 1 .1 2.100-.5 2.700-1.300z" />
                  </svg>
                  <span>
                    <span
                      style={{
                        display: 'block',
                        fontSize: '13px',
                        lineHeight: '1.25',
                        color: '#D8CCC7',
                      }}
                    >
                      App Store
                    </span>
                    <span
                      style={{
                        display: 'block',
                        fontSize: '19px',
                        lineHeight: '1.2',
                        fontWeight: '600',
                      }}
                    >
                      Coming soon
                    </span>
                  </span>
                </span>
                <span className="ap-s">
                  <svg
                    aria-hidden="true"
                    width="26"
                    height="26"
                    viewBox="0 0 24 24"
                    style={{ display: 'block', flexShrink: '0' }}
                  >
                    <path fill="#34A853" d="M4 2.600v18.800L13.200 12z" />
                    <path
                      fill="#FBBC04"
                      d="M16.500 8.600L13.200 12l3.300 3.400 4-2.300c.9-.5.9-1.700 0-2.200z"
                    />
                    <path fill="#EA4335" d="M4 21.400c.3.300.8.300 1.300 0l11.200-6-3.300-3.400z" />
                    <path fill="#4285F4" d="M4 2.600c.3-.3.8-.3 1.300 0l11.200 6-3.300 3.400z" />
                  </svg>
                  <span>
                    <span
                      style={{
                        display: 'block',
                        fontSize: '13px',
                        lineHeight: '1.25',
                        color: '#D8CCC7',
                      }}
                    >
                      Google Play
                    </span>
                    <span
                      style={{
                        display: 'block',
                        fontSize: '19px',
                        lineHeight: '1.2',
                        fontWeight: '600',
                      }}
                    >
                      Coming soon
                    </span>
                  </span>
                </span>
              </div>
            </section>
            <section className="ap-in" aria-label="Life inside THE C1RCLE">
              <img
                src="/design-assets/img/host.webp"
                alt="A packed floor in front of the DJ booth under red light"
              />
            </section>
          </main>
          <div>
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
