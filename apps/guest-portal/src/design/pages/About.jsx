import React from 'react';
import Base from '../ui/Base.jsx';
import { ui } from '../ui/styles.js';
import { Icon } from '../ui/Icon.jsx';
import PhoneTabs from '../components/PhoneTabs.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import SiteHeader from '../components/SiteHeader.jsx';
import '../styles/About.css';

// About
export default class About extends Base {
  renderVals() {
    const go = this.props.go || (() => {});
    return {
      go: this.props.go,
      tell: this.props.tell,
      rows: [
        ['Going out', 'See what’s on this week.', 'explore'],
        ['Hosts and venues', 'Meet the people and rooms behind the nights.', 'hosts'],
        ['Talk to us', 'Questions, press, or a night you want to host.', 'help'],
      ].map((r) => ({
        n: r[0],
        p: r[1],
        go: () => (r[2] === 'help' ? go('help', { ask: 'Something else' }) : go(r[2])),
      })),
    };
  }

  render() {
    const { go, rows, tell } = { ...this.props, ...this.renderVals() };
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
            <SiteHeader active="" go={go} tell={tell} />
          </div>
          <main>
            <section className="ab-t">
              <img
                src="/design-assets/img/crowd.webp"
                alt="A packed dance floor under stage lights"
              />
              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  inset: '0',
                  background: 'linear-gradient(0deg,#000 0,rgba(0,0,0,.35) 46%,rgba(0,0,0,.25))',
                }}
              />
              <h1
                className="wrap"
                style={{
                  position: 'absolute',
                  left: '0',
                  right: '0',
                  bottom: '24px',
                  margin: '0 auto',
                  fontSize: 'clamp(58px,11.4cqw,172px)',
                  lineHeight: '.82',
                  ...ui.live,
                }}
              >
                Discover
                <br />
                life offline
              </h1>
            </section>
            <div className="wrap">
              <section className="ab-g">
                <h2
                  style={{
                    gridColumn: '1/8',
                    margin: '0',
                    fontSize: 'clamp(28px,3.4cqw,48px)',
                    lineHeight: '1.12',
                    fontWeight: '600',
                    letterSpacing: '-.034em',
                    textWrap: 'balance',
                  }}
                >
                  THE C1RCLE is where Pune finds its nights out, books them and gets through the
                  door.
                </h2>
                <p
                  style={{
                    gridColumn: '8/13',
                    margin: '8px 0 0',
                    fontSize: '19px',
                    lineHeight: '1.6',
                    color: '#DADADA',
                  }}
                >
                  Hosts and venues put their nights here. You pick one, bring your people and show a
                  code when you arrive. After that, put your phone away.
                </p>
              </section>
              <div className="ab-ph">
                <img
                  src="/design-assets/img/disco.webp"
                  alt="Dancers under a disco ball"
                  style={{ objectPosition: '40% 20%' }}
                />
                <img src="/design-assets/img/basement.webp" alt="The red room at The Basement" />
                <img src="/design-assets/img/gold.webp" alt="A gold-lit club with a DJ on stage" />
              </div>
              <section
                style={{ marginTop: '88px', borderBottom: '1px solid rgba(255,255,255,.24)' }}
              >
                <h2 style={ui.sr}>Where to go next</h2>
                {rows.map((r, i) => (
                  <button
                    key={i}
                    type="button"
                    className="ab-r"
                    onClick={r.go}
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
                    <span
                      className="n"
                      style={{
                        fontSize: '44px',
                        lineHeight: '1.04',
                        fontWeight: '700',
                        letterSpacing: '-.04em',
                      }}
                    >
                      {r.n}
                    </span>
                    <span
                      className="p"
                      style={{ fontSize: '18px', lineHeight: '1.45', color: '#D0D0D0' }}
                    >
                      {r.p}
                    </span>
                    <Icon name="next" />
                  </button>
                ))}
              </section>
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
