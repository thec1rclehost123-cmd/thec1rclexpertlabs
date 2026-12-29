import React from 'react';
import Base, { css } from '../ui/Base.jsx';
import { dk, eventOf } from '../data/events.js';
import '../styles/Poster.css';

// Poster art
export default class Poster extends Base {
  renderVals() {
    const p = this.props;
    const e = eventOf(p.ev);
    const lamp = e.id === 'lamp';
    const big = !!p.big;
    return {
      e,
      cls: big ? 'po-big' : '',
      imgCls: e.ttl ? '' : 'po-fix',
      alt: big ? e.alt : '',
      art: !p.missing,
      words: !p.missing && !!e.ttl,
      blank: !!p.missing,
      bg: p.missing
        ? 'linear-gradient(180deg,' + dk(e.col, 1.25) + ',' + dk(e.col, 0.55) + ')'
        : e.col,
      filter: p.dim ? 'grayscale(1) brightness(.7)' : 'none',
      anim: big ? 'posettle 1.1s cubic-bezier(.2,.8,.2,1)' : 'none',
      top: lamp ? '27.5%' : '26.5%',
      sy: lamp ? (big ? 1.36 : 1.12) : 1,
      shine:
        lamp && big
          ? 'background:linear-gradient(180deg,#FFFFFF 12%,#FFD9D0 45%,#FF8B82 88%);-webkit-background-clip:text;background-clip:text;color:transparent'
          : '',
    };
  }

  render() {
    const { alt, anim, art, bg, blank, cls, e, filter, imgCls, shine, sy, top, words } = {
      ...this.props,
      ...this.renderVals(),
    };
    return (
      <div>
        <div
          className={cls}
          style={{
            position: 'absolute',
            inset: '0',
            overflow: 'hidden',
            background: bg,
            filter: filter,
          }}
        >
          {art ? (
            <img
              className={imgCls}
              src={e.img}
              alt={alt}
              style={{
                position: 'absolute',
                left: '0',
                top: '0',
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: e.pos,
                animation: anim,
              }}
            />
          ) : null}
          {words ? (
            <div className="po-w" aria-hidden="true" style={{ top: top }}>
              <div
                style={{
                  textAlign: 'center',
                  transform: `scaleY(${sy})`,
                  transformOrigin: '50% 0',
                  ...css(e.tf),
                  ...css(shine),
                }}
              >
                {e.ttl}
              </div>
            </div>
          ) : null}
          {blank ? (
            <div className="po-w" aria-hidden="true" style={{ top: '17%' }}>
              <div
                style={{
                  fontFamily: "'Six Caps'",
                  fontSize: '46cqw',
                  lineHeight: '1.02',
                  textAlign: 'center',
                  textTransform: 'uppercase',
                  padding: '0 6cqw',
                  color: '#fff',
                }}
              >
                {e.name}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    );
  }
}
