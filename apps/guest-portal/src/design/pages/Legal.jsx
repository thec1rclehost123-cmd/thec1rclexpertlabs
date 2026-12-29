import React from 'react';
import Base from '../ui/Base.jsx';
import { ui } from '../ui/styles.js';
import PhoneTabs from '../components/PhoneTabs.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import SiteHeader from '../components/SiteHeader.jsx';
import '../styles/Legal.css';

// Privacy, terms and refunds
export default class Legal extends Base {
  renderVals() {
    const k = this.props.doc || 'refunds';
    const go = this.props.go || (() => {});
    const D = {
      privacy: [
        'Privacy',
        [
          'What we collect',
          'Why we use it',
          'Who we share it with',
          'Contacts and location',
          'How long we keep it',
          'Your choices and rights',
          'Contact us',
        ],
      ],
      terms: [
        'Terms',
        [
          'Who can use THE C1RCLE',
          'Your account',
          'Buying and using tickets',
          'Guestlists and tables',
          'What hosts are responsible for',
          'When we can close an account',
          'Contact us',
        ],
      ],
      refunds: [
        'Refunds',
        [
          'If you ask for a refund',
          'If the host cancels or moves the date',
          'Tables and guestlists',
          'Fees',
          'How refunds are paid',
          'How long it takes',
        ],
      ],
    };
    return {
      go: this.props.go,
      tell: this.props.tell,
      t: D[k][0],
      docs: Object.keys(D).map((x) => ({
        n: D[x][0],
        on: x === k,
        bg: x === k ? '#fff' : 'rgba(255,255,255,.12)',
        c: x === k ? '#000' : '#fff',
        go: () => go(x),
      })),
      parts: D[k][1].map((n, i) => ({
        n,
        id: 'lx-' + k + i,
        x: '[Your wording for “' + n + '” goes here, written or checked by your lawyer.]',
        go: () => {
          const el = document.getElementById('lx-' + k + i);
          if (el) el.scrollIntoView({ block: 'start' });
        },
      })),
      short:
        k === 'refunds'
          ? [
              {
                a: 'You ask in time and we approve it',
                b: 'You get the ticket price back. The booking fee is kept.',
              },
              { a: 'The host cancels', b: 'You get everything back, booking fee included.' },
              { a: 'Where it goes', b: 'Back to the way you paid.' },
            ]
          : null,
    };
  }

  render() {
    const { docs, go, parts, short, t, tell } = { ...this.props, ...this.renderVals() };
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
          <main className="wrap" style={{ paddingTop: '48px' }}>
            <h1
              style={{
                margin: '0',
                fontSize: 'clamp(40px,7cqw,104px)',
                lineHeight: '.88',
                ...ui.live,
              }}
            >
              {t}
            </h1>
            <p style={{ margin: '18px 0 0', fontSize: '16px', color: '#C8C8C8' }}>
              Last updated [DATE]
            </p>
            <div className="lx-sw" role="group" aria-label="Policies">
              {docs.map((d, i) => (
                <button
                  key={i}
                  type="button"
                  aria-pressed={d.on}
                  onClick={d.go}
                  style={{
                    ...ui.pill,
                    height: '46px',
                    borderRadius: '23px',
                    background: d.bg,
                    color: d.c,
                  }}
                >
                  {d.n}
                </button>
              ))}
            </div>
            <div className="lx">
              <nav className="lx-n" aria-label="On this page">
                {parts.map((p, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={p.go}
                    style={{
                      border: '0',
                      background: 'none',
                      fontFamily: 'inherit',
                      textAlign: 'left',
                      cursor: 'pointer',
                    }}
                  >
                    {p.n}
                  </button>
                ))}
              </nav>
              <div>
                {short ? (
                  <section
                    style={{
                      borderRadius: '28px',
                      background: '#FF6B3F',
                      color: '#000',
                      padding: '28px 30px 30px',
                    }}
                  >
                    <h2
                      style={{
                        margin: '0',
                        fontSize: '26px',
                        lineHeight: '1.1',
                        fontWeight: '700',
                        letterSpacing: '-.025em',
                      }}
                    >
                      The short version
                    </h2>
                    {short.map((s, i) => (
                      <div key={i} style={{ marginTop: '16px' }}>
                        <div style={{ fontSize: '18px', fontWeight: '700' }}>{s.a}</div>
                        <div style={{ fontSize: '18px', lineHeight: '1.45' }}>{s.b}</div>
                      </div>
                    ))}
                  </section>
                ) : null}
                {parts.map((p, i) => (
                  <section key={i} id={p.id}>
                    <h2
                      style={{
                        margin: '0',
                        fontSize: '26px',
                        lineHeight: '1.15',
                        fontWeight: '600',
                        letterSpacing: '-.022em',
                      }}
                    >
                      {p.n}
                    </h2>
                    <p
                      style={{
                        margin: '12px 0 0',
                        padding: '16px 18px',
                        borderRadius: '16px',
                        border: '1.5px dashed rgba(255,255,255,.4)',
                        fontSize: '17px',
                        lineHeight: '1.5',
                        color: '#D6D6D6',
                      }}
                    >
                      {p.x}
                    </p>
                  </section>
                ))}
              </div>
            </div>
          </main>
          <div style={{ marginTop: '104px' }}>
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
