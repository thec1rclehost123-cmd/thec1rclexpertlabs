import React from 'react';
import Base from '../ui/Base.jsx';
import { ui } from '../ui/styles.js';
import { Icon } from '../ui/Icon.jsx';
import { rs, dk, eventOf } from '../data/events.js';
import '../styles/Waitlist.css';

// Waitlist
export default class Waitlist extends Base {
  state = { n: 1, on: { Email: true }, inn: !!this.props.joined, by: '' };
  renderVals() {
    const s = this.state;
    const p = this.props;
    const e = eventOf(p.ev);
    const early = (p.type || 'Early bird') === 'Early bird';
    const tag = early ? 'Early bird' : 'General entry';
    const any = ['Email', 'WhatsApp', 'SMS'].filter((k) => s.on[k]);
    const by = any.map((k) => (k === 'Email' ? 'email' : k)).join(' and ');
    return {
      e,
      deep: dk(e.col, 0.2),
      tag,
      name: tag + ' waitlist',
      close: p.close,
      asking: !s.inn,
      inLine: s.inn,
      tilt: s.inn ? 'rotate(-4deg) scale(1.08)' : 'rotate(4deg)',
      head: s.inn ? 'You’re 15th in line' : early ? 'Early bird waitlist' : e.name + ' waitlist',
      text: s.inn
        ? 'If a ticket frees up, we’ll tell you by ' +
          (s.by || 'email') +
          '. It’s in your Tickets until then.'
        : 'You’d be 15th in line. When someone gives up a ticket, it goes to the next person.',
      price: rs(early ? e.P[3] : e.P[0]),
      n: String(s.n),
      atMin: s.n > 1 ? 'false' : 'true',
      atMax: s.n < 4 ? 'false' : 'true',
      lo: s.n > 1 ? 1 : 0.4,
      hi: s.n < 4 ? 1 : 0.4,
      less: () => this.setState({ n: Math.max(1, s.n - 1) }),
      more: () => this.setState({ n: Math.min(4, s.n + 1) }),
      ways: ['Email', 'WhatsApp', 'SMS'].map((k) => ({
        n: k,
        on: !!s.on[k],
        bg: s.on[k] ? '#fff' : 'rgba(255,255,255,.1)',
        c: s.on[k] ? '#000' : '#fff',
        go: () => this.setState({ on: Object.assign({}, s.on, { [k]: !s.on[k] }) }),
      })),
      nobody: !any.length,
      jb: any.length ? '#FF6B3F' : 'rgba(255,255,255,.12)',
      jc: any.length ? '#fff' : '#E2D9D6',
      js: any.length ? '0 6px 20px rgba(255,90,40,.36)' : 'none',
      jj: any.length ? 'space-between' : 'center',
      jt: any.length ? 'Join the waitlist' : 'Pick a way to hear from us',
      jr: any.length ? 'Nothing to pay' : '',
      join: () => {
        if (!any.length) return;
        this.setState({ inn: true, by });
        if (p.join) p.join({ type: tag, by, n: s.n });
      },
      leave: () => {
        this.setState({ inn: false });
        if (p.leave) p.leave();
      },
    };
  }

  render() {
    const {
      asking,
      atMax,
      atMin,
      close,
      deep,
      e,
      head,
      hi,
      inLine,
      jb,
      jc,
      jj,
      join,
      jr,
      js,
      jt,
      leave,
      less,
      lo,
      more,
      n,
      name,
      nobody,
      price,
      tag,
      text,
      tilt,
      ways,
    } = { ...this.props, ...this.renderVals() };
    return (
      <div>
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
            aria-label={name}
            style={{ background: deep }}
          >
            <div className="wl-a" style={{ position: 'relative', background: e.col }}>
              <div
                className="wl-i"
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  inset: '-10%',
                  filter: 'blur(16px) brightness(.62)',
                }}
              >
                <img
                  src={e.img}
                  alt=""
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>
              <div
                className="wl-n"
                aria-hidden="true"
                style={{
                  transform: tilt,
                  background: '#fff',
                  color: '#000',
                  borderRadius: '18px',
                  padding: '22px 24px 24px',
                  boxSizing: 'border-box',
                  boxShadow: '0 20px 40px rgba(0,0,0,.5)',
                }}
              >
                <div style={{ fontSize: '17px', fontWeight: '600', textAlign: 'center' }}>
                  {tag}
                </div>
                <div
                  style={{
                    fontSize: '116px',
                    lineHeight: '1.05',
                    fontWeight: '700',
                    letterSpacing: '-.06em',
                    textAlign: 'center',
                  }}
                >
                  15
                </div>
                <Icon name="barw" />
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
                  aria-live="polite"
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
                {text}
              </p>
              {asking ? (
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginTop: '20px',
                      padding: '13px 14px 13px 20px',
                      borderRadius: '22px',
                      background: 'rgba(255,255,255,.08)',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '18px', fontWeight: '600' }}>{tag}</div>
                      <div style={{ fontSize: '15px', color: '#EBE3E0', marginTop: '2px' }}>
                        {price} each
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                      <button
                        type="button"
                        aria-label="One fewer"
                        aria-disabled={atMin}
                        onClick={less}
                        style={{ ...ui.round, background: 'rgba(255,255,255,.16)', opacity: lo }}
                      >
                        <Icon name="minus" />
                      </button>
                      <span
                        aria-live="polite"
                        style={{
                          width: '42px',
                          textAlign: 'center',
                          fontSize: '20px',
                          fontWeight: '600',
                        }}
                      >
                        {n}
                      </span>
                      <button
                        type="button"
                        aria-label="One more"
                        aria-disabled={atMax}
                        onClick={more}
                        style={{ ...ui.round, background: '#fff', color: '#000', opacity: hi }}
                      >
                        <Icon name="plus" />
                      </button>
                    </div>
                  </div>
                  <p style={{ margin: '20px 0 10px', fontSize: '17px', fontWeight: '600' }}>
                    Tell me by
                  </p>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    {ways.map((w, i) => (
                      <button
                        key={i}
                        type="button"
                        role="checkbox"
                        aria-checked={w.on}
                        onClick={w.go}
                        style={{
                          ...ui.pill,
                          flex: '1',
                          justifyContent: 'center',
                          padding: '0 8px',
                          height: '52px',
                          borderRadius: '26px',
                          background: w.bg,
                          color: w.c,
                        }}
                      >
                        {w.n}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={join}
                    aria-disabled={nobody}
                    style={{
                      ...ui.cta,
                      marginTop: '22px',
                      background: jb,
                      color: jc,
                      boxShadow: js,
                      justifyContent: jj,
                      fontSize: '18px',
                      fontWeight: '600',
                    }}
                  >
                    <span>{jt}</span>
                    <span style={{ fontWeight: '500' }}>{jr}</span>
                  </button>
                </div>
              ) : null}
              {inLine ? (
                <div
                  style={{
                    marginTop: '26px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                  }}
                >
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
                    Done
                  </button>
                  <button
                    type="button"
                    onClick={leave}
                    style={{
                      ...ui.cta,
                      justifyContent: 'center',
                      background: 'rgba(255,255,255,.12)',
                      color: '#fff',
                      boxShadow: 'none',
                      fontSize: '18px',
                      fontWeight: '600',
                    }}
                  >
                    Leave the waitlist
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    );
  }
}
