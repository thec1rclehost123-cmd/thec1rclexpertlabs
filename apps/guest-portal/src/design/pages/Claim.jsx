import React from 'react';
import Base from '../ui/Base.jsx';
import { ui } from '../ui/styles.js';
import { Icon } from '../ui/Icon.jsx';
import { eventOf } from '../data/events.js';
import Poster from '../components/Poster.jsx';
import SiteHeader from '../components/SiteHeader.jsx';
import '../styles/Claim.css';

// Claim a pass
export default class Claim extends Base {
  state = { k: '' };
  renderVals() {
    const k = this.state.k || this.props.about || 'offer';
    const e = eventOf('laser');
    const go = this.props.go || (() => {});
    const set = (x) => () => this.setState({ k: x });
    const T = {
      offer: [
        'Kabir sent you a pass',
        'Claim it and the QR code moves to your tickets.',
        'For you',
        'Claim pass',
        () => {
          if (this.props.take) this.props.take();
          this.setState({ k: 'claimed' });
        },
        'No thanks',
        set('declined'),
      ],
      claimed: [
        'It’s yours',
        'Your QR code is in Tickets. Kabir’s code for this pass has stopped working.',
        this.props.who || 'Aayush',
        'Go to my tickets',
        () => go('tickets', { open: 'claimed' }),
      ],
      declined: [
        'Sent back to Kabir',
        'We’ll let Kabir know the pass is free again.',
        'Back with Kabir',
        'Find another event',
        () => go('explore'),
        'Undo',
        set('offer'),
      ],
      gone: [
        'Someone already claimed this',
        'Each pass works once. Ask Kabir if there’s another.',
        'Claimed',
        'Find another event',
        () => go('explore'),
      ],
      pulled: [
        'Kabir took this pass back',
        'Ask Kabir to send it again if that was a mistake.',
        'Taken back',
        'Find another event',
        () => go('explore'),
      ],
      own: [
        'This one is already yours',
        'You made this link. Send it to the person it’s for.',
        this.props.who || 'Aayush',
        'Go to my tickets',
        () => go('tickets'),
      ],
    }[k];
    const lit = k === 'offer' || k === 'claimed' || k === 'own';
    const white = lit;
    return {
      go: this.props.go,
      tell: this.props.tell,
      e,
      t: T[0],
      p: T[1],
      stub: T[2],
      mainT: T[3],
      main: T[4],
      second: T[5] || '',
      other: T[6],
      offer: k === 'offer',
      facts: k === 'offer' || k === 'claimed',
      event: () => go('event', { ev: 'laser' }),
      mb: lit ? '#FF6B3F' : '#fff',
      mc: lit ? '#fff' : '#000',
      ms: lit ? '0 6px 20px rgba(255,90,40,.36)' : 'none',
      bg: lit
        ? 'linear-gradient(180deg,#0A6B2C,#074A20 45%,#042611)'
        : 'linear-gradient(180deg,#2C2C2C,#0A0A0A)',
      art: lit ? 'none' : 'grayscale(1) brightness(.55)',
      sb: white ? '#fff' : '#3A3A3A',
      sc: white ? '#000' : '#fff',
      cut: white ? 'rgba(0,0,0,.45)' : 'rgba(255,255,255,.4)',
    };
  }

  render() {
    const {
      art,
      bg,
      cut,
      e,
      event,
      facts,
      go,
      main,
      mainT,
      mb,
      mc,
      ms,
      offer,
      other,
      p,
      sb,
      sc,
      second,
      stub,
      t,
      tell,
    } = { ...this.props, ...this.renderVals() };
    return (
      <div>
        <div
          style={{
            position: 'relative',
            background: bg,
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
              style={{
                position: 'absolute',
                left: '0',
                right: '0',
                top: '0',
                zIndex: '30',
                pointerEvents: 'none',
              }}
            >
              <SiteHeader active="tickets" go={go} tell={tell} bare={true} />
            </div>
            <main className="cl-m">
              <div
                style={{
                  filter: 'drop-shadow(0 30px 50px rgba(0,0,0,.5))',
                  animation: 'clin .6s cubic-bezier(.2,.8,.2,1)',
                }}
              >
                <div className="cl-t">
                  <div className="cl-p" style={{ filter: art }}>
                    <Poster ev={e.id} />
                  </div>
                  <div
                    className="cl-s"
                    style={{
                      background: sb,
                      color: sc,
                      borderTop: `2px dashed ${cut}`,
                      boxSizing: 'border-box',
                    }}
                  >
                    <div
                      className="cl-w"
                      style={{
                        fontSize: '32px',
                        lineHeight: '1.08',
                        fontWeight: '700',
                        letterSpacing: '-.03em',
                      }}
                    >
                      {stub}
                    </div>
                    <div style={{ fontSize: '17px', fontWeight: '500', marginTop: '5px' }}>
                      General entry
                    </div>
                  </div>
                </div>
              </div>
              <div className="cl-x" role="status" style={{ position: 'relative', zIndex: '1' }}>
                {offer ? (
                  <img
                    className="cl-f"
                    src="/design-assets/img/kabir.webp"
                    alt=""
                    style={{
                      display: 'block',
                      width: '72px',
                      height: '72px',
                      borderRadius: '50%',
                      objectFit: 'cover',
                      marginBottom: '22px',
                    }}
                  />
                ) : null}
                <h1
                  className="cl-h"
                  style={{
                    margin: '0',
                    fontSize: '60px',
                    lineHeight: '1.02',
                    fontWeight: '600',
                    letterSpacing: '-.038em',
                    textWrap: 'balance',
                  }}
                >
                  {t}
                </h1>
                <p
                  style={{
                    margin: '16px 0 0',
                    fontSize: '19px',
                    lineHeight: '1.5',
                    color: '#F2F2F2',
                    textWrap: 'pretty',
                  }}
                >
                  {p}
                </p>
                {facts ? (
                  <p
                    style={{
                      margin: '18px 0 0',
                      fontSize: '19px',
                      lineHeight: '1.5',
                      fontWeight: '600',
                    }}
                  >
                    {e.name}
                    <br />
                    {e.long}, {e.time}
                    <br />
                    {e.venue}, {e.area}
                  </p>
                ) : null}
                <div
                  style={{
                    marginTop: '32px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                    maxWidth: '440px',
                  }}
                >
                  <button
                    type="button"
                    onClick={main}
                    style={{
                      ...ui.cta,
                      justifyContent: 'center',
                      background: mb,
                      color: mc,
                      boxShadow: ms,
                      fontSize: '20px',
                      fontWeight: '600',
                    }}
                  >
                    {mainT}
                  </button>
                  {second ? (
                    <button
                      type="button"
                      onClick={other}
                      style={{
                        ...ui.cta,
                        justifyContent: 'center',
                        background: 'rgba(0,0,0,.42)',
                        color: '#fff',
                        boxShadow: 'none',
                        fontSize: '18px',
                        fontWeight: '600',
                      }}
                    >
                      {second}
                    </button>
                  ) : null}
                </div>
                {offer ? (
                  <button
                    type="button"
                    className="cl-l"
                    onClick={event}
                    style={{
                      ...ui.bare,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      minHeight: '48px',
                      marginTop: '10px',
                      fontSize: '16px',
                      fontWeight: '600',
                    }}
                  >
                    What’s the night like?
                    <Icon name="next" />
                  </button>
                ) : null}
              </div>
            </main>
          </div>
        </div>
      </div>
    );
  }
}
