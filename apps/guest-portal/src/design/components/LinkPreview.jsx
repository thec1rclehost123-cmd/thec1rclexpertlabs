import React from 'react';
import Base from '../ui/Base.jsx';
import { eventOf } from '../data/events.js';
import ShareCard from './ShareCard.jsx';
import '../styles/LinkPreview.css';

// What a shared link looks like in a chat
export default class LinkPreview extends Base {
  renderVals() {
    const m = (n, img, ev, t) => {
      const e = eventOf(ev);
      return { n, img, ev, t, h: e.name + ' at ' + e.venue };
    };
    return {
      msgs: [
        m('Kabir', '/design-assets/img/kabir.webp', 'lamp', 'you in?'),
        m('Tara', '/design-assets/img/tara.webp', 'laser', 'or this one'),
      ],
    };
  }

  render() {
    const { msgs } = { ...this.props, ...this.renderVals() };
    return (
      <div>
        <div className="lp">
          <div className="lp-g">
            <div style={{ borderRadius: '28px', overflow: 'hidden' }}>
              <ShareCard ev="lamp" />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '26px' }}>
              {msgs.map((m, i) => (
                <div key={i} style={{ display: 'flex', gap: '10px', alignItems: 'flex-end' }}>
                  <img
                    src={m.img}
                    alt={m.n}
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '50%',
                      objectFit: 'cover',
                      flexShrink: '0',
                    }}
                  />
                  <div style={{ flex: '1', minWidth: '0', maxWidth: '322px' }}>
                    <div
                      style={{
                        display: 'inline-block',
                        padding: '11px 16px',
                        borderRadius: '20px',
                        background: '#262626',
                        fontSize: '17px',
                        lineHeight: '1.35',
                      }}
                    >
                      {m.t}
                    </div>
                    <div className="lp-c">
                      <ShareCard ev={m.ev} />
                      <div style={{ padding: '12px 16px 14px' }}>
                        <div style={{ fontSize: '16px', lineHeight: '1.3', fontWeight: '600' }}>
                          {m.h}
                        </div>
                        <div style={{ fontSize: '14px', color: '#C0C0C0', marginTop: '3px' }}>
                          thec1rcle.com
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }
}
