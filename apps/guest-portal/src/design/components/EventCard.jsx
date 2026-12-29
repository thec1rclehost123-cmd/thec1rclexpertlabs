import React from 'react';
import Base from '../ui/Base.jsx';
import { ui } from '../ui/styles.js';
import { rs, eventOf } from '../data/events.js';
import Poster from './Poster.jsx';

// Event card
export default class EventCard extends Base {
  renderVals() {
    const p = this.props.item || { id: 'room' };
    const e = eventOf(p.id);
    const price = e.price ? rs(e.price) : e.right === 'Guestlist' ? 'Guestlist' : 'Free';
    const h = p.h || 256;
    return {
      h: h + 'px',
      ph: h - 70 + 'px',
      e,
      price,
      go: p.go,
      label: [e.name, e.date, e.venue, price].join(', '),
    };
  }

  render() {
    const { e, go, h, label, ph, price } = { ...this.props, ...this.renderVals() };
    return (
      <div>
        <button
          type="button"
          onClick={go}
          aria-label={label}
          style={{
            ...ui.bare,
            display: 'block',
            position: 'relative',
            width: '100%',
            height: h,
            borderRadius: '24px',
            overflow: 'hidden',
            background: '#0B0B0B',
            fontFamily: '-apple-system,BlinkMacSystemFont,system-ui,sans-serif',
          }}
        >
          <span
            aria-hidden="true"
            style={{ position: 'absolute', left: '0', right: '0', top: '0', height: ph }}
          >
            <Poster ev={e.id} />
          </span>
          <span
            style={{
              position: 'absolute',
              inset: '0',
              background:
                'linear-gradient(0deg,#0B0B0B 82px,rgba(11,11,11,.9) 97px,rgba(11,11,11,0) 148px)',
            }}
          />
          <span
            style={{
              position: 'absolute',
              left: '11px',
              top: '12px',
              height: '34px',
              boxSizing: 'border-box',
              padding: '0 13px',
              borderRadius: '17px',
              background: '#0B0B0B',
              fontSize: '14px',
              fontWeight: '600',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            {e.date}
          </span>
          <span
            style={{
              position: 'absolute',
              left: '14px',
              right: '10px',
              bottom: '15px',
              display: 'block',
            }}
          >
            <span
              style={{
                display: 'block',
                fontSize: '18px',
                lineHeight: '1.15',
                fontWeight: '600',
                letterSpacing: '-.01em',
                whiteSpace: 'nowrap',
              }}
            >
              {e.name}
            </span>
            <span
              style={{
                display: 'block',
                fontSize: '14px',
                lineHeight: '1.3',
                color: '#D6D6D6',
                marginTop: '3px',
                whiteSpace: 'nowrap',
              }}
            >
              {e.venue}, Pune
            </span>
            <span
              style={{
                display: 'block',
                fontSize: '16px',
                fontWeight: '600',
                color: '#FF6B3F',
                marginTop: '6px',
              }}
            >
              {price}
            </span>
          </span>
        </button>
      </div>
    );
  }
}
