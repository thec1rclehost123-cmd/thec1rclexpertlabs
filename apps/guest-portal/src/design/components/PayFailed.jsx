import React from 'react';
import Base from '../ui/Base.jsx';
import { ui } from '../ui/styles.js';
import { Icon } from '../ui/Icon.jsx';
import { rs, eventOf } from '../data/events.js';
import Poster from './Poster.jsx';
import SiteHeader from './SiteHeader.jsx';
import '../styles/PayFailed.css';

// Payment failed
export default class PayFailed extends Base {
  state = { open: false };
  renderVals() {
    const p = this.props;
    const e = eventOf(p.ev);
    const o = this.state.open;
    return {
      goTo: this.props.go,
      e,
      what: p.what || '2 General',
      total: p.total || rs(e.P[0] * 2 + Math.round(e.P[0] * 2 * 0.059)),
      torn: e.name + ' ticket torn in half',
      retry: p.retry,
      other: p.other,
      tell: p.tell,
      open: o,
      openA: o ? 'true' : 'false',
      help: () => this.setState({ open: !o }),
    };
  }

  render() {
    const { e, goTo, help, open, openA, other, retry, tell, torn, total, what } = {
      ...this.props,
      ...this.renderVals(),
    };
    return (
      <div>
        <div
          style={{
            position: 'relative',
            background: '#000',
            color: '#fff',
            fontFamily: '-apple-system,BlinkMacSystemFont,system-ui,sans-serif',
            WebkitFontSmoothing: 'antialiased',
          }}
        >
          <div
            style={{
              container: 'ev / inline-size',
              position: 'relative',
              minHeight: '100vh',
              overflowX: 'clip',
            }}
          >
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                inset: '0 0 auto',
                height: 'min(100%,860px)',
                background: 'linear-gradient(180deg,#3B3B3B 0,#242424 34%,#0E0E0E 70%,#000)',
              }}
            />
            <div
              className="d"
              style={{ position: 'sticky', top: '0', zIndex: '30', pointerEvents: 'none' }}
            >
              <SiteHeader go={goTo} active="explore" tell={tell} bare={true} />
            </div>
            <main className="bk-cols">
              <div className="bk-left">
                <div
                  className="m"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingTop: '14px',
                  }}
                >
                  <button
                    type="button"
                    aria-label="Back to checkout"
                    onClick={other}
                    style={{ ...ui.round, background: 'rgba(0,0,0,.45)' }}
                  >
                    <Icon name="back" />
                  </button>
                  <span style={{ fontSize: '18px', fontWeight: '600' }}>Payment</span>
                  <span style={{ width: '44px' }} />
                </div>
                <div className="pf-tk" role="img" aria-label={torn}>
                  <div
                    style={{
                      position: 'absolute',
                      inset: '0',
                      transform: 'translate(-15px,4px) rotate(-5deg)',
                      animation: 'pfl .5s cubic-bezier(.2,.9,.25,1) .15s backwards',
                      filter: 'drop-shadow(0 12px 18px rgba(0,0,0,.6))',
                    }}
                  >
                    <div
                      style={{
                        position: 'absolute',
                        inset: '0',
                        clipPath:
                          'polygon(0 0,46.0% 0.0%,46.9% 6.2%,49.7% 12.5%,47.5% 18.8%,48.3% 25.0%,49.3% 31.2%,47.5% 37.5%,50.0% 43.8%,51.3% 50.0%,52.8% 56.2%,49.2% 62.5%,51.0% 68.8%,50.3% 75.0%,55.2% 81.2%,55.0% 87.5%,51.7% 93.8%,55.0% 100.0%,0 100%)',
                        filter: 'grayscale(1) contrast(1.05) brightness(.85)',
                      }}
                    >
                      <div
                        style={{
                          position: 'absolute',
                          inset: '0',
                          borderRadius: '16px',
                          overflow: 'hidden',
                          background: '#1A1A1A',
                          ...ui.notch_m,
                        }}
                      >
                        <div
                          style={{
                            position: 'absolute',
                            inset: '0 0 auto',
                            height: '222px',
                            overflow: 'hidden',
                          }}
                        >
                          <Poster ev={e.id} />
                        </div>
                        <div
                          style={{
                            position: 'absolute',
                            inset: 'auto 0 0',
                            height: '94px',
                            boxSizing: 'border-box',
                            background: '#fff',
                            color: '#000',
                            borderTop: '2px dashed rgba(0,0,0,.45)',
                            padding: '0 16px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                          }}
                        >
                          <div>
                            <div
                              style={{
                                fontSize: '20px',
                                lineHeight: '1.1',
                                fontWeight: '700',
                                letterSpacing: '-.008em',
                              }}
                            >
                              {what}
                            </div>
                            <div
                              style={{
                                fontSize: '14px',
                                lineHeight: '1.3',
                                fontWeight: '500',
                                marginTop: '4px',
                              }}
                            >
                              {e.date}
                            </div>
                          </div>
                          <Icon name="barm" />
                        </div>
                      </div>
                    </div>
                  </div>
                  <div
                    style={{
                      position: 'absolute',
                      inset: '0',
                      transform: 'translate(16px,-2px) rotate(6deg)',
                      animation: 'pfr .5s cubic-bezier(.2,.9,.25,1) .15s backwards',
                      filter: 'drop-shadow(0 12px 18px rgba(0,0,0,.6))',
                    }}
                  >
                    <div
                      style={{
                        position: 'absolute',
                        inset: '0',
                        clipPath:
                          'polygon(100% 0,46.0% 0.0%,46.9% 6.2%,49.7% 12.5%,47.5% 18.8%,48.3% 25.0%,49.3% 31.2%,47.5% 37.5%,50.0% 43.8%,51.3% 50.0%,52.8% 56.2%,49.2% 62.5%,51.0% 68.8%,50.3% 75.0%,55.2% 81.2%,55.0% 87.5%,51.7% 93.8%,55.0% 100.0%,100% 100%)',
                        filter: 'grayscale(1) contrast(1.05) brightness(.85)',
                      }}
                    >
                      <div
                        style={{
                          position: 'absolute',
                          inset: '0',
                          borderRadius: '16px',
                          overflow: 'hidden',
                          background: '#1A1A1A',
                          ...ui.notch_m,
                        }}
                      >
                        <div
                          style={{
                            position: 'absolute',
                            inset: '0 0 auto',
                            height: '222px',
                            overflow: 'hidden',
                          }}
                        >
                          <Poster ev={e.id} />
                        </div>
                        <div
                          style={{
                            position: 'absolute',
                            inset: 'auto 0 0',
                            height: '94px',
                            boxSizing: 'border-box',
                            background: '#fff',
                            color: '#000',
                            borderTop: '2px dashed rgba(0,0,0,.45)',
                            padding: '0 16px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                          }}
                        >
                          <div>
                            <div
                              style={{
                                fontSize: '20px',
                                lineHeight: '1.1',
                                fontWeight: '700',
                                letterSpacing: '-.008em',
                              }}
                            >
                              {what}
                            </div>
                            <div
                              style={{
                                fontSize: '14px',
                                lineHeight: '1.3',
                                fontWeight: '500',
                                marginTop: '4px',
                              }}
                            >
                              {e.date}
                            </div>
                          </div>
                          <Icon name="barm" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="bk-right">
                <div className="pf-tx" role="alert">
                  <h1
                    style={{
                      margin: '0',
                      fontSize: 'clamp(32px,8cqw,48px)',
                      lineHeight: '1.06',
                      fontWeight: '600',
                      letterSpacing: '-.022em',
                      textWrap: 'balance',
                    }}
                  >
                    Payment didn't go through
                  </h1>
                  <p
                    style={{
                      margin: '14px 0 0',
                      fontSize: '17px',
                      lineHeight: '1.5',
                      color: '#D6D6D6',
                      textWrap: 'pretty',
                    }}
                  >
                    Nothing is booked yet. If money left your account, your bank will send it back.
                  </p>
                </div>
                <div className="pf-two" style={{ display: 'flex', gap: '8px', marginTop: '28px' }}>
                  <button
                    type="button"
                    onClick={other}
                    style={{
                      ...ui.bare,
                      height: '52px',
                      padding: '0 24px',
                      borderRadius: '26px',
                      background: 'rgba(255,255,255,.12)',
                      fontSize: '16px',
                      fontWeight: '600',
                    }}
                  >
                    Pay another way
                  </button>
                  <button
                    type="button"
                    aria-expanded={openA}
                    onClick={help}
                    style={{
                      ...ui.bare,
                      height: '52px',
                      padding: '0 24px',
                      borderRadius: '26px',
                      background: 'rgba(255,255,255,.12)',
                      fontSize: '16px',
                      fontWeight: '600',
                    }}
                  >
                    What helps?
                  </button>
                </div>
                {open ? (
                  <ul
                    style={{
                      ...ui.card,
                      margin: '16px 0 0',
                      padding: '16px 20px 16px 38px',
                      fontSize: '16px',
                      lineHeight: '1.5',
                      color: '#E6E6E6',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                      animation: 'pfin .25s ease-out',
                    }}
                  >
                    <li>Check the balance and your daily limit.</li>
                    <li>Open your UPI app once, then try again.</li>
                    <li>Switch to a card if UPI is slow tonight.</li>
                  </ul>
                ) : null}
                <div className="bk-bar">
                  <button
                    type="button"
                    onClick={retry}
                    style={{
                      ...ui.cta,
                      fontSize: '19px',
                      fontWeight: '600',
                      letterSpacing: '-.008em',
                    }}
                  >
                    <span>Try again</span>
                    <span style={{ fontVariantNumeric: 'tabular-nums' }}>{total}</span>
                  </button>
                </div>
              </div>
            </main>
          </div>
        </div>
      </div>
    );
  }
}
