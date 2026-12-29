import React from 'react';
import Base from '../ui/Base.jsx';
import { ui } from '../ui/styles.js';
import { Icon } from '../ui/Icon.jsx';
import { rs, dk, eventOf } from '../data/events.js';
import Stub from './Stub.jsx';
import '../styles/Waitlist.css';

// A waitlist ticket came free, or the offer has run out
export default class WaitOffer extends Base {
  render() {
    const { close, ev, gone, leave, take } = this.props;
    const e = eventOf(ev);
    const head = gone ? 'This ticket has gone' : 'A ticket is free for you';
    const plain = {
      ...ui.cta,
      justifyContent: 'center',
      background: 'rgba(255,255,255,.12)',
      boxShadow: 'none',
      fontSize: '18px',
      fontWeight: '600',
    };
    return (
      <div
        className="wl"
        style={{
          position: 'fixed',
          inset: '0',
          zIndex: '750',
          color: '#fff',
          fontFamily: '-apple-system,BlinkMacSystemFont,system-ui,sans-serif',
        }}
      >
        <button
          type="button"
          aria-label="Close"
          onClick={close}
          style={{
            border: '0',
            padding: '0',
            cursor: 'pointer',
            position: 'absolute',
            inset: '0',
            width: '100%',
            background: 'rgba(6,0,2,.78)',
            animation: 'wlfade .2s ease-out',
          }}
        />
        <div
          className="wl-p"
          role="dialog"
          aria-modal="true"
          aria-label={head}
          style={{ background: gone ? '#1C1C1C' : dk(e.col, 0.2) }}
        >
          <div
            className="wl-a"
            style={{ position: 'relative', background: gone ? '#2E2E2E' : e.col }}
          >
            <div
              className="wl-i"
              aria-hidden="true"
              style={{
                position: 'absolute',
                inset: '-10%',
                filter: 'blur(16px) brightness(.62)' + (gone ? ' grayscale(1)' : ''),
              }}
            >
              <img
                src={e.img}
                alt=""
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </div>
            <div className="wl-o" style={{ filter: gone ? 'grayscale(1) brightness(.7)' : 'none' }}>
              <Stub
                ev={e.id}
                name="1 General"
                sub={e.date + ', ' + e.time}
                style={{ transform: 'rotate(-4deg)' }}
              />
            </div>
          </div>
          <div className="wl-b">
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: '12px',
              }}
            >
              <h2
                style={{
                  margin: '5px 0 0',
                  fontSize: '30px',
                  lineHeight: '1.12',
                  fontWeight: '600',
                  letterSpacing: '-.025em',
                }}
              >
                {head}
              </h2>
              <button
                type="button"
                aria-label="Close"
                onClick={close}
                style={{ ...ui.round, background: 'rgba(255,255,255,.14)' }}
              >
                <Icon name="x" />
              </button>
            </div>
            <p
              style={{
                margin: '12px 0 0',
                fontSize: '17px',
                lineHeight: '1.5',
                color: '#EBE3E0',
                textWrap: 'pretty',
              }}
            >
              {gone
                ? 'The offer ended, so it went to the next person in line. You haven’t paid anything.'
                : 'It’s kept for you until 9 PM today. After that it goes to the next person in line.'}
            </p>
            {gone ? null : (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  marginTop: '20px',
                  padding: '16px 20px',
                  borderRadius: '22px',
                  background: 'rgba(255,255,255,.08)',
                }}
              >
                <div>
                  <div style={{ fontSize: '18px', fontWeight: '600' }}>1 General entry</div>
                  <div style={{ fontSize: '15px', color: '#EBE3E0', marginTop: '2px' }}>
                    {e.name}, {e.date}
                  </div>
                </div>
                <div style={{ fontSize: '18px', fontWeight: '600' }}>{rs(e.P[0])}</div>
              </div>
            )}
            <div
              style={{ marginTop: '22px', display: 'flex', flexDirection: 'column', gap: '8px' }}
            >
              {gone ? (
                <button
                  type="button"
                  onClick={close}
                  style={{
                    ...ui.cta,
                    justifyContent: 'center',
                    fontSize: '18px',
                    fontWeight: '600',
                  }}
                >
                  See the event
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={take}
                    style={{
                      ...ui.cta,
                      justifyContent: 'center',
                      fontSize: '18px',
                      fontWeight: '600',
                    }}
                  >
                    Get the ticket
                  </button>
                  <button type="button" onClick={leave} style={plain}>
                    Leave the waitlist
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }
}
