import React from 'react';
import Base from '../ui/Base.jsx';
import { ui } from '../ui/styles.js';
import { Icon, Logo } from '../ui/Icon.jsx';
import '../styles/SiteHeader.css';

// Site header
export default class SiteHeader extends Base {
  state = { open: false };
  componentDidMount() {
    this.k = (e) => {
      if (e.key === 'Escape' && this.state.open) this.setState({ open: false });
    };
    document.addEventListener('keydown', this.k);
  }
  componentWillUnmount() {
    document.removeEventListener('keydown', this.k);
  }
  renderVals() {
    const go = this.props.go;
    const shut = (f) => () => {
      this.setState({ open: false });
      f();
    };
    const to = (p, t) => shut(() => (go ? go(p) : this.props.tell && this.props.tell(t)));
    const on = this.props.active ?? 'explore';
    const find = on === 'search';
    const mine = on === 'profile';
    const centre = on === 'home';
    const T = [
      ['explore', 'Explore'],
      ['hosts', 'Hosts'],
      ['tickets', 'Tickets'],
      ['app', 'App'],
    ];
    return {
      cls: centre ? 'hdr c' : 'hdr',
      centre,
      inner: !centre,
      open: this.state.open,
      shut: !this.state.open,
      toggle: () => this.setState({ open: !this.state.open }),
      menuL: this.state.open ? 'Close menu' : 'Open menu',
      home: to('home', 'Home'),
      search: to('search', 'Search'),
      profile: to('profile', 'Profile'),
      pCur: mine ? 'page' : 'false',
      pB: mine ? '#fff' : 'rgba(8,6,6,.72)',
      pC: mine ? '#111' : '#E8E8E8',
      pS: mine ? '0 0 22px rgba(255,255,255,.34)' : 'inset 0 0 0 1px rgba(255,255,255,.16)',
      sCur: find ? 'page' : 'false',
      sB: find ? '#fff' : 'rgba(8,6,6,.72)',
      sC: find ? '#111' : '#E8E8E8',
      sS: find ? '0 0 22px rgba(255,255,255,.34)' : 'inset 0 0 0 1px rgba(255,255,255,.16)',
      // The live site keeps Explore lit while you search.
      tabs: T.map((t) => {
        const is = t[0] === on || (find && t[0] === 'explore');
        return {
          n: t[1],
          cur: t[0] === on ? 'page' : 'false',
          bg: is ? '#FF6B3F' : 'transparent',
          c: is ? '#fff' : '#D2D2D2',
          sh: is ? '0 6px 20px rgba(255,90,40,.36)' : 'none',
          go: to(t[0], t[1]),
        };
      }),
    };
  }

  render() {
    const {
      centre,
      cls,
      home,
      inner,
      menuL,
      open,
      pB,
      pC,
      pCur,
      pS,
      profile,
      sB,
      sC,
      sCur,
      sS,
      search,
      shut,
      tabs,
      toggle,
    } = { ...this.props, ...this.renderVals() };
    return (
      <div>
        <header
          className="hdroot"
          style={{
            container: 'hd / inline-size',
            color: '#fff',
            fontFamily: 'Inter,-apple-system,BlinkMacSystemFont,system-ui,sans-serif',
          }}
        >
          <div
            className="hd-s"
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: '0',
              height: '96px',
              WebkitBackdropFilter: 'blur(16px)',
              backdropFilter: 'blur(16px)',
              WebkitMaskImage: 'linear-gradient(180deg,#000 50%,transparent)',
              maskImage: 'linear-gradient(180deg,#000 50%,transparent)',
              background: 'linear-gradient(180deg,rgba(0,0,0,.42),rgba(0,0,0,0))',
              pointerEvents: 'none',
            }}
          />
          {open ? (
            <div className="hm hd-m" role="dialog" aria-label="Menu">
              <nav
                aria-label="Menu"
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}
              >
                {tabs.map((t, i) => (
                  <button
                    key={i}
                    type="button"
                    className="hd-b"
                    onClick={t.go}
                    aria-current={t.cur}
                    style={{ ...ui.bare, ...ui.live }}
                  >
                    {t.n}
                  </button>
                ))}
              </nav>
              <div
                aria-hidden="true"
                style={{
                  alignSelf: 'stretch',
                  height: '1px',
                  background: 'rgba(255,255,255,.18)',
                  margin: '24px 0 38px',
                }}
              />
              <button
                type="button"
                onClick={profile}
                style={{
                  ...ui.bare,
                  ...ui.caps,
                  alignSelf: 'stretch',
                  height: '50px',
                  borderRadius: '25px',
                  background: '#fff',
                  color: '#000',
                  textAlign: 'center',
                  fontSize: '13px',
                  fontWeight: '800',
                }}
              >
                Profile
              </button>
            </div>
          ) : null}
          <div className={cls}>
            <button
              type="button"
              onClick={home}
              aria-label="THE C1RCLE, home"
              style={{
                ...ui.bare,
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                height: '52px',
              }}
            >
              <Logo />
              <span
                className="hd-w"
                style={{
                  fontFamily: 'Inter,-apple-system,sans-serif',
                  fontSize: '20px',
                  fontWeight: '800',
                  letterSpacing: '-.06em',
                  whiteSpace: 'nowrap',
                }}
              >
                THE C1RCLE
              </span>
            </button>
            {centre ? (
              <>
                <nav className="hw hd-n" aria-label="Main">
                  {tabs.map((t, i) => (
                    <button
                      key={i}
                      type="button"
                      className="hd-t"
                      onClick={t.go}
                      style={{ ...ui.bare, ...ui.caps }}
                    >
                      <span style={{ color: '#D2D2D2' }}>{t.n}</span>
                    </button>
                  ))}
                </nav>
                <button
                  type="button"
                  className="hw hd-p"
                  onClick={profile}
                  style={{
                    ...ui.bare,
                    ...ui.caps,
                    height: '44px',
                    padding: '0 28px',
                    borderRadius: '22px',
                    background: '#fff',
                    color: '#000',
                    fontSize: '13px',
                    fontWeight: '800',
                  }}
                >
                  Profile
                </button>
              </>
            ) : null}
            {inner ? (
              <div className="hw" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <nav className="hd-n" aria-label="Main" style={{ marginRight: '20px' }}>
                  {tabs.map((t, i) => (
                    <button
                      key={i}
                      type="button"
                      className="hd-t"
                      onClick={t.go}
                      aria-current={t.cur}
                      style={{ ...ui.bare, ...ui.caps }}
                    >
                      <span style={{ background: t.bg, color: t.c, boxShadow: t.sh }}>{t.n}</span>
                    </button>
                  ))}
                </nav>
                <button
                  type="button"
                  className="hd-i"
                  onClick={search}
                  aria-label="Search"
                  aria-current={sCur}
                  style={{
                    border: '0',
                    padding: '0',
                    cursor: 'pointer',
                    background: sB,
                    color: sC,
                    boxShadow: sS,
                  }}
                >
                  <Icon name="search" />
                </button>
                <button
                  type="button"
                  className="hd-i"
                  onClick={profile}
                  aria-label="Profile"
                  aria-current={pCur}
                  style={{
                    border: '0',
                    padding: '0',
                    cursor: 'pointer',
                    background: pB,
                    color: pC,
                    boxShadow: pS,
                  }}
                >
                  <svg
                    aria-hidden="true"
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ display: 'block', flexShrink: '0' }}
                  >
                    <path d="M21 12a9 9 0 1 1-18 0a9 9 0 0 1 18 0zM15 10a3 3 0 1 1-6 0a3 3 0 0 1 6 0zM6.500 18.800c.6-2.300 2.300-3.300 5.500-3.300s4.900 1 5.500 3.300" />
                  </svg>
                </button>
              </div>
            ) : null}
            <button
              type="button"
              className="hm hd-i"
              onClick={toggle}
              aria-label={menuL}
              aria-expanded={open}
              style={{
                border: '0',
                padding: '0',
                cursor: 'pointer',
                background: 'rgba(8,6,6,.6)',
                color: '#fff',
                boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.2)',
              }}
            >
              {open ? <Icon name="x" /> : null}
              {shut ? (
                <svg
                  aria-hidden="true"
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{ display: 'block', flexShrink: '0' }}
                >
                  <path d="M3.500 6h17M3.500 12h17M3.500 18h17" />
                </svg>
              ) : null}
            </button>
          </div>
        </header>
      </div>
    );
  }
}
