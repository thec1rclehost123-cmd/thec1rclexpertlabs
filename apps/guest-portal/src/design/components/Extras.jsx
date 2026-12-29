import React from 'react';
import Base from '../ui/Base.jsx';
import { ui } from '../ui/styles.js';
import { Icon } from '../ui/Icon.jsx';
import { rs, eventOf, count, picksOf, wash } from '../data/events.js';
import { EXTRAS, linesOf } from '../data/extras.js';
import SiteHeader from './SiteHeader.jsx';
import Stub from './Stub.jsx';
import '../styles/PayFailed.css';

// Ticket extras: parking, cloakroom and merchandise, between the tickets and the checkout
export default class Extras extends Base {
  renderVals() {
    const p = this.props;
    const e = eventOf(p.ev);
    const cart = p.cart && count(p.cart) ? p.cart : { ga: 2, cp: 0, vip: 0 };
    const picks = picksOf(e, cart);
    const people = cart.ga + cart.cp * 2 + cart.vip;
    const on = p.on || {};
    const set = (k, q) => p.change && p.change(Object.assign({}, on, { [k]: q }));
    const lines = linesOf(e.id, on);
    const sum = picks.concat(lines).reduce((a, l) => a + l.v, 0);
    return {
      e,
      grad: wash(e.col),
      what: picks.length === 1 ? picks[0].n : count(cart) + ' tickets',
      when: e.date + ', ' + e.time,
      rows: (EXTRAS[e.id] || []).map((x, i) => {
        const q = on[x.k] || 0;
        const max = x.each ? people : x.max;
        return {
          n: x.n,
          d: x.d,
          p: rs(x.v),
          q,
          line: i ? '1px solid rgba(255,255,255,.1)' : '0',
          full: q >= max,
          lessL: 'Remove one ' + x.n,
          moreL: 'Add one ' + x.n,
          less: () => set(x.k, Math.max(0, q - 1)),
          more: () =>
            q < max
              ? set(x.k, q + 1)
              : p.tell && p.tell(x.each ? 'One for each person' : 'You can add up to ' + max),
        };
      }),
      cta: lines.length ? 'Checkout' : 'Continue without extras',
      total: rs(sum),
    };
  }

  render() {
    const { back, cta, e, go, grad, next, rows, tell, total, what, when } = {
      ...this.props,
      ...this.renderVals(),
    };
    return (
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
              background: grad,
            }}
          />
          <div
            className="d"
            style={{ position: 'sticky', top: '0', zIndex: '30', pointerEvents: 'none' }}
          >
            <SiteHeader go={go} active="explore" tell={tell} bare={true} />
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
                <button type="button" aria-label="Back to tickets" onClick={back} style={ui.round}>
                  <Icon name="back" />
                </button>
                <span style={{ fontSize: '18px', fontWeight: '600' }}>Extras</span>
                <span style={{ width: '44px' }} />
              </div>
              <div className="pf-tk xt-tk">
                <Stub ev={e.id} name={what} sub={when} style={{ transform: 'rotate(-3deg)' }} />
              </div>
            </div>
            <div className="bk-right">
              <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
                <button
                  type="button"
                  className="d"
                  aria-label="Back to tickets"
                  onClick={back}
                  style={ui.round}
                >
                  <Icon name="back" />
                </button>
                <h1
                  className="xt-h"
                  style={{
                    margin: '0',
                    lineHeight: '1.08',
                    fontWeight: '600',
                    letterSpacing: '-.028em',
                  }}
                >
                  Add anything else?
                </h1>
              </div>
              <p
                style={{
                  margin: '12px 0 22px',
                  fontSize: '17px',
                  lineHeight: '1.5',
                  color: '#F0E8E5',
                }}
              >
                These go on your order and are kept for you at the club.
              </p>
              <div style={{ ...ui.card, overflow: 'hidden' }}>
                {rows.map((r) => (
                  <div
                    key={r.n}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      minHeight: '88px',
                      padding: '12px 16px 12px 20px',
                      boxSizing: 'border-box',
                      borderTop: r.line,
                    }}
                  >
                    <div style={{ flex: '1', minWidth: '0' }}>
                      <div style={{ fontSize: '18px', lineHeight: '1.25', fontWeight: '600' }}>
                        {r.n}
                      </div>
                      <div
                        style={{
                          fontSize: '15px',
                          lineHeight: '1.35',
                          color: '#F0E8E5',
                          marginTop: '3px',
                        }}
                      >
                        {r.d}
                      </div>
                      <div style={{ fontSize: '16px', fontWeight: '600', marginTop: '4px' }}>
                        {r.p}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', flexShrink: '0' }}>
                      {r.q ? (
                        <>
                          <button
                            type="button"
                            aria-label={r.lessL}
                            onClick={r.less}
                            style={{ ...ui.round, background: 'rgba(0,0,0,.42)' }}
                          >
                            <Icon name="minus" />
                          </button>
                          <span
                            aria-live="polite"
                            style={{
                              width: '38px',
                              textAlign: 'center',
                              fontSize: '20px',
                              fontWeight: '600',
                            }}
                          >
                            {r.q}
                          </span>
                        </>
                      ) : null}
                      <button
                        type="button"
                        aria-label={r.moreL}
                        aria-disabled={r.full}
                        onClick={r.more}
                        style={{
                          ...ui.round,
                          background: '#fff',
                          color: '#000',
                          opacity: r.full ? 0.4 : 1,
                        }}
                      >
                        <Icon name="plus" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="bk-bar">
                <button
                  type="button"
                  onClick={next}
                  style={{
                    ...ui.cta,
                    fontSize: '19px',
                    fontWeight: '600',
                    letterSpacing: '-.008em',
                  }}
                >
                  <span>{cta}</span>
                  <span style={{ fontVariantNumeric: 'tabular-nums' }}>{total}</span>
                </button>
              </div>
            </div>
          </main>
        </div>
      </div>
    );
  }
}
