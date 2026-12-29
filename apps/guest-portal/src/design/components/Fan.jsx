import React from 'react';
import Base from '../ui/Base.jsx';
import { ui } from '../ui/styles.js';
import Poster from './Poster.jsx';
import '../styles/Fan.css';

// Guestlist tickets, one per person
export default class Fan extends Base {
  renderVals() {
    const P =
      Array.isArray(this.props.people) && this.props.people.length
        ? this.props.people
        : [
            ['Aayush', '@aayush'],
            ['Tara', '@tara.k'],
          ];
    const c = P.length;
    const L = [
      null,
      { s: 1, x: [0], r: [-2], y: [0], w: 138, fs: 21, hs: 15, h: 238 },
      { s: 1, x: [-58, 58], r: [-4, 4], y: [6, 6], w: 88, fs: 21, hs: 15, h: 238 },
      { s: 0.9, x: [-92, 0, 92], r: [-5, 0, 5], y: [8, 0, 8], w: 82, fs: 22, hs: 16, h: 220 },
      {
        s: 0.78,
        x: [-111, -37, 37, 111],
        r: [-6, -2, 2, 6],
        y: [14, 3, 3, 14],
        w: 78,
        fs: 20,
        hs: 16,
        h: 200,
      },
    ][Math.min(c, 4)];
    return {
      ev: this.props.ev || 'lamp',
      h: L.h + 'px',
      rows: P.slice(0, 4).map((q, i) => {
        const full = q[0].trim() && q[1].length > 1;
        return {
          n: q[0] || 'Guest ' + i,
          h: q[1] || 'Instagram',
          at:
            'translate(' +
            L.x[i] +
            'px,' +
            (L.y[i] - 218 * (1 - L.s) + 0) +
            'px) rotate(' +
            L.r[i] +
            'deg) scale(' +
            L.s +
            ')',
          w: i === c - 1 ? 138 : L.w,
          fs: L.fs,
          hs: L.hs,
          wait: i * 70 + 'ms',
          art: full ? 'none' : 'grayscale(1) brightness(.5)',
          bg: full ? '#fff' : '#3A3A3A',
          fg: full ? '#000' : '#fff',
          cut: full ? 'rgba(0,0,0,.45)' : 'rgba(255,255,255,.4)',
        };
      }),
    };
  }

  render() {
    const { ev, h, rows } = { ...this.props, ...this.renderVals() };
    return (
      <div>
        <div
          aria-hidden="true"
          style={{
            position: 'relative',
            width: '390px',
            height: h,
            textAlign: 'left',
            fontFamily: '-apple-system,BlinkMacSystemFont,system-ui,sans-serif',
          }}
        >
          {rows.map((r, i) => (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: '50%',
                top: '0',
                width: '166px',
                height: '218px',
                marginLeft: '-83px',
                transformOrigin: '50% 100%',
                transform: r.at,
                transition: 'transform .4s cubic-bezier(.2,.8,.2,1)',
                filter: 'drop-shadow(0 8px 16px rgba(0,0,0,.5))',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  inset: '0',
                  borderRadius: '14px',
                  overflow: 'hidden',
                  background: '#1A1A1A',
                  ...ui.notch_s,
                  animation: `fndeal .45s cubic-bezier(.2,.8,.2,1) ${r.wait} both`,
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    inset: '0 0 auto',
                    height: '158px',
                    overflow: 'hidden',
                    filter: r.art,
                  }}
                >
                  <Poster ev={ev} />
                </div>
                <div
                  style={{
                    position: 'absolute',
                    inset: 'auto 0 0',
                    height: '60px',
                    boxSizing: 'border-box',
                    background: r.bg,
                    color: r.fg,
                    borderTop: `2px dashed ${r.cut}`,
                    padding: '9px 0 0 14px',
                  }}
                >
                  <div
                    style={{
                      width: `${r.w}px`,
                      fontSize: `${r.fs}px`,
                      lineHeight: '1.1',
                      fontWeight: '700',
                      letterSpacing: '-.012em',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {r.n}
                  </div>
                  <div
                    style={{
                      width: `${r.w}px`,
                      fontSize: `${r.hs}px`,
                      lineHeight: '1.2',
                      fontWeight: '500',
                      marginTop: '2px',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {r.h}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }
}
