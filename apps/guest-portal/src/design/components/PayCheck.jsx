import React from 'react';
import Base from '../ui/Base.jsx';
import { ui } from '../ui/styles.js';
import { Icon } from '../ui/Icon.jsx';
import { eventOf, wash } from '../data/events.js';
import SiteHeader from './SiteHeader.jsx';
import Stub from './Stub.jsx';
import '../styles/PayFailed.css';

// Still checking your payment: the bank has not said yes or no yet
export default class PayCheck extends Base {
  state = { busy: false, tries: 0, open: false };
  componentWillUnmount() {
    clearTimeout(this.t);
  }
  again = () => {
    if (this.state.busy) return;
    this.setState({ busy: true });
    // In the sample, the first check has no answer and the second finds the payment.
    this.t = setTimeout(() => {
      if (this.state.tries) return this.props.found && this.props.found();
      this.setState({ busy: false, tries: 1 });
    }, 1400);
  };

  render() {
    const { ev, go, tell, tickets, what } = this.props;
    const { busy, open, tries } = this.state;
    const e = eventOf(ev);
    const grey = {
      ...ui.bare,
      height: '52px',
      padding: '0 24px',
      borderRadius: '26px',
      background: 'rgba(255,255,255,.14)',
      fontSize: '16px',
      fontWeight: '600',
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
              background: wash(e.col),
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
                  justifyContent: 'center',
                  minHeight: '44px',
                  paddingTop: '14px',
                }}
              >
                <span style={{ fontSize: '18px', fontWeight: '600' }}>Payment</span>
              </div>
              <div className="pf-tk">
                <Stub ev={e.id} name={what} sub={e.date} style={{ transform: 'rotate(-3deg)' }} />
                <span className="pc-ring" aria-hidden="true">
                  <Icon name="clock" />
                </span>
              </div>
            </div>
            <div className="bk-right">
              <div className="pf-tx">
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
                  Still checking your payment
                </h1>
                <p
                  style={{
                    margin: '14px 0 0',
                    fontSize: '17px',
                    lineHeight: '1.5',
                    color: '#F0E8E5',
                    textWrap: 'pretty',
                  }}
                >
                  Your bank hasn’t confirmed it yet. Please don’t pay again. If it went through,
                  your ticket will be in Tickets.
                </p>
                <p
                  role="status"
                  style={{
                    margin: '12px 0 0',
                    minHeight: '24px',
                    fontSize: '16px',
                    lineHeight: '1.5',
                    fontWeight: '600',
                  }}
                >
                  {busy
                    ? 'Checking with your bank…'
                    : tries
                      ? 'No answer yet. Try again in a minute.'
                      : ''}
                </p>
              </div>
              <div className="pf-two" style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                <button type="button" onClick={tickets} style={grey}>
                  Go to Tickets
                </button>
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => this.setState({ open: !open })}
                  style={grey}
                >
                  What if it failed?
                </button>
              </div>
              {open ? (
                <p
                  style={{
                    ...ui.card,
                    margin: '16px 0 0',
                    padding: '16px 20px',
                    fontSize: '16px',
                    lineHeight: '1.5',
                    color: '#F0E8E5',
                    animation: 'pfin .25s ease-out',
                  }}
                >
                  Then nothing is booked, and your bank sends back any money that left your account.
                  You can book again after that.
                </p>
              ) : null}
              <div className="bk-bar">
                <button
                  type="button"
                  onClick={this.again}
                  aria-disabled={busy}
                  style={{
                    ...ui.cta,
                    justifyContent: 'center',
                    fontSize: '19px',
                    fontWeight: '600',
                    letterSpacing: '-.008em',
                    opacity: busy ? 0.7 : 1,
                  }}
                >
                  {busy ? 'Checking' : 'Check again'}
                </button>
              </div>
            </div>
          </main>
        </div>
      </div>
    );
  }
}
