import React from 'react';
import Base from '../ui/Base.jsx';
import { ui } from '../ui/styles.js';
import PhoneTabs from '../components/PhoneTabs.jsx';
import SiteHeader from '../components/SiteHeader.jsx';
import '../styles/Oops.css';

// Page not found, offline, something went wrong
export default class Oops extends Base {
  renderVals() {
    const go = this.props.go || (() => {});
    const M = {
      missing: [
        'This page doesn’t exist',
        'The link may be old, or the night may be over.',
        'Browse events',
        () => go('explore'),
        'Search',
        () => go('search'),
      ],
      offline: [
        'You’re offline',
        'Check your connection, then try again.',
        'Try again',
        () => go('home'),
        'My tickets',
        () => go('tickets'),
      ],
      error: [
        'Something went wrong',
        'It’s on our side, not yours. Try again in a moment.',
        'Try again',
        () => go('home'),
        'Get help',
        () => go('help'),
      ],
    }[this.props.kind || 'missing'];
    return {
      go: this.props.go,
      tell: this.props.tell,
      t: M[0],
      p: M[1],
      aT: M[2],
      a: M[3],
      bT: M[4],
      b: M[5],
    };
  }

  render() {
    const { a, aT, b, bT, go, p, t, tell } = { ...this.props, ...this.renderVals() };
    return (
      <div>
        <div
          style={{
            container: 'ev / inline-size',
            position: 'relative',
            background: '#000',
            color: '#fff',
            fontFamily: '-apple-system,BlinkMacSystemFont,system-ui,sans-serif',
            WebkitFontSmoothing: 'antialiased',
          }}
        >
          <div style={{ position: 'sticky', top: '0', zIndex: '30', pointerEvents: 'none' }}>
            <SiteHeader active="" go={go} tell={tell} />
          </div>
          <main className="op">
            <div className="op-o" aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
              <span />
            </div>
            <div
              role="status"
              style={{ position: 'relative', padding: '150px 16px 40px', textAlign: 'center' }}
            >
              <h1
                style={{
                  margin: '0',
                  fontSize: 'clamp(34px,4.6cqw,64px)',
                  lineHeight: '1.02',
                  fontWeight: '600',
                  letterSpacing: '-.036em',
                  textWrap: 'balance',
                }}
              >
                {t}
              </h1>
              <p
                style={{
                  margin: '14px auto 30px',
                  maxWidth: '400px',
                  fontSize: '19px',
                  lineHeight: '1.5',
                  color: '#D0D0D0',
                  textWrap: 'balance',
                }}
              >
                {p}
              </p>
              <div
                style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '10px' }}
              >
                <button
                  type="button"
                  onClick={a}
                  style={{
                    ...ui.pill,
                    height: '60px',
                    borderRadius: '30px',
                    padding: '0 32px',
                    background: '#FF6B3F',
                    color: '#fff',
                    fontSize: '18px',
                    boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                  }}
                >
                  {aT}
                </button>
                <button
                  type="button"
                  onClick={b}
                  style={{
                    ...ui.pill,
                    height: '60px',
                    borderRadius: '30px',
                    padding: '0 28px',
                    background: 'rgba(255,255,255,.14)',
                    color: '#fff',
                    fontSize: '18px',
                  }}
                >
                  {bT}
                </button>
              </div>
            </div>
          </main>
          <div className="m tabs">
            <PhoneTabs active="" go={go} tell={tell} />
          </div>
        </div>
      </div>
    );
  }
}
