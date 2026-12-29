import React from 'react';
import Base, { css } from '../ui/Base.jsx';
import '../styles/Scenes.css';

// Scene tiles
export default class Scenes extends Base {
  renderVals() {
    const T = [
      [
        'bollywood',
        'Bollywood',
        'Bollywood',
        '#C4005F',
        '/design-assets/img/disco.webp',
        '50% 12%',
        "font-family:'Yatra One';font-size:18cqw;color:#FFE9B0;text-shadow:0 4px 0 #6B0034",
      ],
      [
        'techno',
        'Techno',
        'TECHNO',
        '#00A63F',
        '/design-assets/img/laser.webp',
        '50% 50%',
        'font-family:Syncopate;font-weight:700;letter-spacing:-.06em;font-size:15cqw;color:#fff',
      ],
      [
        'hiphop',
        'Hip-hop',
        'Hip-hop',
        '#7B2BFF',
        '/design-assets/img/host.webp',
        '50% 30%',
        "font-family:'Sedgwick Ave Display';font-size:29cqw;color:#fff;transform:rotate(-7deg)",
      ],
      [
        'afro',
        'Afrobeats',
        'Afro\nbeats',
        '#FF7A00',
        '/design-assets/img/gold.webp',
        '50% 50%',
        "font-family:'Bagel Fat One';font-size:27cqw;line-height:.85;color:#FFF3C9",
      ],
      [
        'live',
        'Live music',
        'LIVE',
        '#006BFF',
        '/design-assets/img/crowd.webp',
        '50% 60%',
        'font-family:Anton;font-size:46cqw;line-height:1;color:#D9F2FF;transform:scaleY(1.2)',
      ],
    ];
    return {
      tiles: T.map((t, i) => ({
        n: t[1],
        w: t[2],
        c: t[3],
        img: t[4],
        pos: t[5],
        f: t[6],
        dots: !i,
        go: () => this.props.go && this.props.go('search', { scene: t[0] }),
      })),
    };
  }

  render() {
    const { tiles } = { ...this.props, ...this.renderVals() };
    return (
      <div>
        <div style={{ container: 'sc / inline-size' }}>
          <div className="sc-g">
            {tiles.map((t, i) => (
              <button
                key={i}
                type="button"
                className="sc-t"
                aria-label={t.n}
                onClick={t.go}
                style={{
                  border: '0',
                  padding: '0',
                  fontFamily: 'inherit',
                  cursor: 'pointer',
                  position: 'relative',
                  width: '100%',
                  borderRadius: '24px',
                  overflow: 'hidden',
                  background: t.c,
                  isolation: 'isolate',
                }}
              >
                <img
                  src={t.img}
                  alt=""
                  style={{
                    position: 'absolute',
                    inset: '0',
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    objectPosition: t.pos,
                    filter: 'grayscale(1) contrast(1.25)',
                    mixBlendMode: 'luminosity',
                    opacity: '.75',
                  }}
                />
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    inset: '0',
                    background: t.c,
                    mixBlendMode: 'color',
                  }}
                />
                {t.dots ? (
                  <span
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      inset: '10px',
                      borderRadius: '16px',
                      border: '5px dotted #FFE08A',
                      filter: 'drop-shadow(0 0 5px #FFB300)',
                    }}
                  />
                ) : null}
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    inset: '0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    whiteSpace: 'pre-line',
                    textAlign: 'center',
                    ...css(t.f),
                  }}
                >
                  {t.w}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }
}
