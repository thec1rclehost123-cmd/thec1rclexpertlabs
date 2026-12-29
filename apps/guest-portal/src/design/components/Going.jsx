import React from 'react';
import Base, { css } from '../ui/Base.jsx';
import { ui } from '../ui/styles.js';
import { Icon } from '../ui/Icon.jsx';
import { eventOf } from '../data/events.js';
import Poster from './Poster.jsx';
import SiteHeader from './SiteHeader.jsx';
import '../styles/Going.css';

// You're going
export default class Going extends Base {
  renderVals() {
    const p = this.props;
    const e = eventOf((p.order || {}).ev);
    return {
      goTo: this.props.go,
      e,
      rec: e.ttl ? 'gg-rec' : 'gg-rec gg-solo',
      lineup: e.id === 'lamp',
      acts: [
        '/design-assets/img/kaveh.webp',
        '/design-assets/img/subrosa.webp',
        '/design-assets/img/ishaan.webp',
      ].map((img, i) => ({ img, ml: i ? '-12px' : '0px', z: 9 - i })),
      band: Array(28)
        .fill(0)
        .map((x, i) => ({ i })),
      sy: e.id === 'lamp' ? 1.12 : 1,
      nt: e.id === 'lamp' ? '4px' : '34px',
      barBg: 'linear-gradient(180deg,' + e.col + '00,' + e.col + ' 40%)',
      share: p.share,
      back: p.back,
      tell: p.tell,
      view: p.view || (() => p.tell && p.tell('Opens your ticket')),
    };
  }

  render() {
    const { acts, back, band, barBg, e, goTo, lineup, nt, rec, share, sy, tell, view } = {
      ...this.props,
      ...this.renderVals(),
    };
    return (
      <div>
        <div
          style={{
            position: 'relative',
            background: e.col,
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
            <div className="d" style={{ pointerEvents: 'none' }}>
              <SiteHeader go={goTo} active="tickets" tell={tell} bare={true} />
            </div>
            <div aria-hidden="true" style={{ overflow: 'hidden', padding: '18px 0 10px' }}>
              <div
                style={{
                  display: 'flex',
                  width: 'max-content',
                  whiteSpace: 'nowrap',
                  fontSize: '17px',
                  fontWeight: '700',
                  animation: 'ggmq 26s linear infinite',
                }}
              >
                {band.map((b, i) => (
                  <span key={i} style={{ paddingRight: '28px' }}>
                    You're going
                  </span>
                ))}
              </div>
            </div>
            <main className="gg-in">
              {e.ttl ? (
                <div aria-hidden="true" className="gg-nm">
                  <div
                    style={{
                      containerType: 'inline-size',
                      position: 'absolute',
                      left: '0',
                      right: '0',
                      top: nt,
                      textAlign: 'center',
                    }}
                  >
                    <div
                      style={{
                        ...css(e.tf),
                        transform: `scaleY(${sy})`,
                        transformOrigin: '50% 0',
                        color: '#fff',
                      }}
                    >
                      {e.ttl}
                    </div>
                  </div>
                </div>
              ) : null}
              <div className={rec}>
                <div
                  className="gg-ds"
                  style={{ animation: 'ggout 1.1s cubic-bezier(.22,.8,.24,1) .3s both' }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      inset: '0',
                      borderRadius: '50%',
                      background: 'repeating-radial-gradient(circle,#0A0A0A 0 2px,#1F1F1F 2px 4px)',
                      animation: 'ggspin 6s linear infinite',
                    }}
                  >
                    <span
                      style={{
                        position: 'absolute',
                        left: '30%',
                        top: '30%',
                        width: '40%',
                        height: '40%',
                        borderRadius: '50%',
                        overflow: 'hidden',
                      }}
                    >
                      <img
                        src="/design-assets/img/vinyl.webp"
                        alt=""
                        style={{
                          position: 'absolute',
                          left: '-7%',
                          top: '-6%',
                          width: '114%',
                          height: '114%',
                          maxWidth: 'none',
                        }}
                      />
                    </span>
                  </div>
                </div>
                <div
                  className="gg-sl"
                  style={{
                    borderRadius: '14px',
                    overflow: 'hidden',
                    transform: 'rotate(-3deg)',
                    animation: 'ggtip .9s cubic-bezier(.22,.8,.24,1) .3s both',
                    boxShadow: '10px 4px 30px rgba(0,0,0,.45)',
                  }}
                >
                  <Poster ev={e.id} />
                </div>
              </div>
              <div className="gg-tx">
                <h1
                  className="gg-big"
                  style={{
                    margin: '0',
                    fontSize: '64px',
                    lineHeight: '1',
                    fontWeight: '600',
                    letterSpacing: '-.032em',
                  }}
                >
                  You're going
                </h1>
                <p
                  style={{
                    margin: '16px 0 0',
                    fontSize: '20px',
                    lineHeight: '1.35',
                    fontWeight: '600',
                  }}
                >
                  {e.name}
                </p>
                <div className="gg-row">
                  <p
                    style={{
                      margin: '4px 0 0',
                      fontSize: '17px',
                      lineHeight: '1.5',
                      color: 'rgba(255,255,255,.92)',
                    }}
                  >
                    {e.long}, {e.time}
                    <br />
                    {e.venue}, {e.area}
                  </p>
                  {lineup ? (
                    <div
                      role="img"
                      aria-label="Playing: Kaveh, Sub Rosa and Ishaan V"
                      className="gg-fc"
                    >
                      {acts.map((f, i) => (
                        <img
                          key={i}
                          src={f.img}
                          alt=""
                          style={{
                            width: '52px',
                            height: '52px',
                            borderRadius: '50%',
                            objectFit: 'cover',
                            objectPosition: '50% 30%',
                            marginLeft: f.ml,
                            boxShadow: `0 0 0 2px ${e.col}`,
                            position: 'relative',
                            zIndex: f.z,
                          }}
                        />
                      ))}
                    </div>
                  ) : null}
                </div>
                <div
                  className="gg-bar"
                  style={{ background: barBg, display: 'flex', gap: '8px', padding: '26px 0 0' }}
                >
                  <button
                    type="button"
                    aria-label="Share"
                    onClick={share}
                    style={{
                      ...ui.round,
                      width: '58px',
                      height: '58px',
                      borderRadius: '29px',
                      background: 'rgba(0,0,0,.6)',
                    }}
                  >
                    <Icon name="share" />
                  </button>
                  <button
                    type="button"
                    onClick={view}
                    style={{
                      ...ui.bare,
                      flex: '1',
                      height: '58px',
                      borderRadius: '29px',
                      background: '#000',
                      textAlign: 'center',
                      fontSize: '18px',
                      fontWeight: '600',
                    }}
                  >
                    View ticket
                  </button>
                  <button
                    type="button"
                    aria-label="Back to the event"
                    onClick={back}
                    style={{
                      ...ui.round,
                      width: '58px',
                      height: '58px',
                      borderRadius: '29px',
                      background: 'rgba(0,0,0,.6)',
                    }}
                  >
                    <Icon name="x" />
                  </button>
                </div>
              </div>
            </main>
          </div>
        </div>
      </div>
    );
  }
}
