import React from 'react';
import Base from '../ui/Base.jsx';
import { eventOf } from '../data/events.js';
import Poster from './Poster.jsx';
import '../styles/ShareCard.css';

// Shared link preview picture
export default class ShareCard extends Base {
  renderVals() {
    return { e: eventOf(this.props.ev || 'lamp') };
  }

  render() {
    const { e } = { ...this.props, ...this.renderVals() };
    return (
      <div>
        <div
          className="sc"
          style={{
            background: e.col,
            color: '#fff',
            fontFamily: '-apple-system,BlinkMacSystemFont,system-ui,sans-serif',
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: '0',
              top: '0',
              bottom: '0',
              width: '39.5cqw',
              overflow: 'hidden',
            }}
          >
            <Poster ev={e.id} />
          </div>
          <div
            style={{
              position: 'absolute',
              left: '39.5cqw',
              right: '0',
              top: '0',
              bottom: '0',
              boxSizing: 'border-box',
              borderLeft: '.3cqw dashed rgba(255,255,255,.6)',
              padding: '5cqw 4.6cqw 4.4cqw 5cqw',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div
                style={{
                  fontSize: '8.6cqw',
                  lineHeight: '.96',
                  fontWeight: '700',
                  letterSpacing: '-.045em',
                }}
              >
                {e.name}
              </div>
              <div
                style={{
                  marginTop: '2.8cqw',
                  fontSize: '3.5cqw',
                  lineHeight: '1.3',
                  fontWeight: '500',
                }}
              >
                {e.date}, {e.time}
                <br />
                {e.venue}, Pune
              </div>
            </div>
            <div
              style={{
                fontSize: '3.4cqw',
                fontWeight: '800',
                letterSpacing: '-.05em',
                fontFamily: 'Inter,-apple-system,sans-serif',
              }}
            >
              THE C1RCLE
            </div>
          </div>
        </div>
      </div>
    );
  }
}
