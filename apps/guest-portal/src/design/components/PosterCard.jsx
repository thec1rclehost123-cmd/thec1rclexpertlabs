import React from 'react';
import Base from '../ui/Base.jsx';
import { ui } from '../ui/styles.js';
import { eventOf } from '../data/events.js';
import { cost } from '../data/places.js';
import Poster from './Poster.jsx';
import '../styles/PosterCard.css';

// Event card, Explore and Search
export default class PosterCard extends Base {
  renderVals() {
    const p = this.props.item || { id: 'room' };
    const e = eventOf(p.id);
    const price = cost(e);
    return { e, price, go: p.go, label: [e.name, e.long, e.time, e.venue, price].join(', ') };
  }

  render() {
    const { e, go, label, price } = { ...this.props, ...this.renderVals() };
    return (
      <div>
        <div className="pcw">
          <button
            type="button"
            className="pc"
            onClick={go}
            aria-label={label}
            style={{
              ...ui.bare,
              display: 'block',
              position: 'relative',
              width: '100%',
              aspectRatio: '3/4',
              borderRadius: '22px',
              overflow: 'hidden',
              background: e.col,
              fontFamily: '-apple-system,BlinkMacSystemFont,system-ui,sans-serif',
            }}
          >
            <Poster ev={e.id} />
            <span
              style={{
                position: 'absolute',
                inset: '0',
                background:
                  'linear-gradient(0deg,rgba(0,0,0,.96) 0,rgba(0,0,0,.86) 72px,rgba(0,0,0,0) 172px)',
              }}
            />
            <span
              style={{
                position: 'absolute',
                left: '10px',
                right: '10px',
                top: '10px',
                display: 'flex',
                justifyContent: 'space-between',
                gap: '4px',
                fontSize: '13px',
                fontWeight: '700',
                whiteSpace: 'nowrap',
              }}
            >
              <span
                style={{
                  height: '30px',
                  padding: '0 11px',
                  borderRadius: '15px',
                  background: '#0B0B0B',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                {e.date}
              </span>
              <span
                className="pc-t"
                style={{
                  height: '30px',
                  padding: '0 11px',
                  borderRadius: '15px',
                  background: '#0B0B0B',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                {price}
              </span>
            </span>
            <span style={{ position: 'absolute', left: '15px', right: '12px', bottom: '15px' }}>
              <span
                style={{
                  display: 'block',
                  fontSize: '19px',
                  lineHeight: '1.15',
                  fontWeight: '700',
                  letterSpacing: '-.02em',
                }}
              >
                {e.name}
              </span>
              <span
                style={{
                  display: 'block',
                  fontSize: '14px',
                  lineHeight: '1.35',
                  color: '#D6D6D6',
                  marginTop: '4px',
                }}
              >
                {e.time}, {e.venue}
              </span>
              <span
                className="pc-l"
                style={{
                  display: 'block',
                  fontSize: '15px',
                  fontWeight: '600',
                  color: '#FF6B3F',
                  marginTop: '4px',
                }}
              >
                {price}
              </span>
            </span>
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                inset: '0',
                borderRadius: '22px',
                boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.16)',
              }}
            />
          </button>
        </div>
      </div>
    );
  }
}
