import React from 'react';
import Base from '../ui/Base.jsx';
import { ui } from '../ui/styles.js';
import { Icon } from '../ui/Icon.jsx';
import { rs, dk, eventOf, wash } from '../data/events.js';
import Fan from './Fan.jsx';
import Poster from './Poster.jsx';
import SiteHeader from './SiteHeader.jsx';
import '../styles/Guestlist.css';

// Guestlist
export default class Guestlist extends Base {
  state = {
    p: [
      !this.props.who || this.props.who === 'Aayush' ? ['Aayush', '@aayush'] : [this.props.who, ''],
      ['Tara', '@tara.k'],
    ],
    done: !!this.props.sent,
  };
  renderVals() {
    const s = this.state;
    const P = s.p;
    const e = eventOf(this.props.ev);
    const clean = (x) => {
      const h = x.replace(/[^\w.]/g, '');
      return h ? '@' + h : '';
    };
    const put = (i, k, x) =>
      this.setState({ p: P.map((q, m) => (m === i ? (k ? [q[0], x] : [x, q[1]]) : q)) });
    const miss = P.findIndex((q) => !q[0].trim() || q[1].length < 2);
    const who = (i) => (i ? P[i][0].trim() || 'guest ' + i : 'your');
    const hint =
      miss < 0
        ? ''
        : !P[miss][0].trim()
          ? miss
            ? 'Add guest ' + miss + '’s name'
            : 'Add your name'
          : miss
            ? 'Add ' + who(miss) + '’s Instagram'
            : 'Add your Instagram';
    const ok = miss < 0;
    return {
      e,
      flat: dk(e.col, 0.58),
      grad: wash(e.col),
      go: this.props.go,
      tell: this.props.tell,
      back: this.props.back,
      asking: !s.done,
      done: s.done,
      list: P,
      room: P.length < 4,
      more: () => this.setState({ p: P.concat([['', '']]) }),
      hint,
      bad: !ok,
      people: P.map((q, i) => ({
        n: q[0],
        h: q[1],
        cls: P.length > 1 ? 'gu-r' : 'gu-r one',
        who: i ? 'Guest ' + i : 'Your',
        l: i ? (P.length > 2 ? 'Guest ' + i : 'Your guest') : 'You',
        can: i > 0,
        rl: 'Remove ' + (q[0] || 'guest ' + i),
        rem: () => this.setState({ p: P.filter((_, m) => m !== i) }),
        setN: (x) => put(i, 0, x.target.value),
        setH: (x) => put(i, 1, clean(x.target.value)),
      })),
      cta: ok ? (P.length > 1 ? 'Ask for ' + P.length + ' spots' : 'Ask for a spot') : hint,
      free: ok ? 'Free' : '',
      cb: ok ? '#FF6B3F' : 'rgba(0,0,0,.42)',
      cc: ok ? '#fff' : '#E2D9D6',
      cs: ok ? '0 6px 20px rgba(255,90,40,.36)' : 'none',
      send: () => {
        if (!ok) return;
        this.setState({ done: true });
        if (this.props.send) this.props.send(P);
      },
      see: this.props.see,
      paid: !!e.price,
      price: 'Or get a ticket, from ' + rs(e.price),
      tickets: this.props.tickets,
    };
  }

  render() {
    const {
      asking,
      back,
      bad,
      cb,
      cc,
      cs,
      cta,
      done,
      e,
      flat,
      free,
      go,
      grad,
      list,
      more,
      paid,
      people,
      price,
      room,
      see,
      send,
      tell,
      tickets,
    } = { ...this.props, ...this.renderVals() };
    return (
      <div>
        <div
          style={{
            position: 'relative',
            background: flat,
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
            <div
              className="m"
              aria-hidden="true"
              style={{ position: 'absolute', inset: '0', background: grad }}
            />
            <div
              className="d"
              style={{ position: 'sticky', top: '0', zIndex: '30', pointerEvents: 'none' }}
            >
              <SiteHeader go={go} active="explore" tell={tell} bare={true} />
            </div>
            <main className="gu-m">
              <div
                className="d ty-pad"
                style={{ display: 'flex', alignItems: 'center', gap: '18px', height: '104px' }}
              >
                <button type="button" aria-label="Back" onClick={back} style={ui.round}>
                  <Icon name="back" />
                </button>
                <div
                  aria-hidden="true"
                  style={{
                    position: 'relative',
                    width: '60px',
                    height: '80px',
                    borderRadius: '10px',
                    overflow: 'hidden',
                    flexShrink: '0',
                  }}
                >
                  <Poster ev={e.id} />
                </div>
                <div>
                  <h1
                    style={{
                      margin: '0',
                      fontSize: '28px',
                      lineHeight: '1.15',
                      fontWeight: '600',
                      letterSpacing: '-.022em',
                    }}
                  >
                    Guestlist
                  </h1>
                  <p style={{ margin: '5px 0 0', fontSize: '16px', fontWeight: '500' }}>
                    {e.name} at {e.venue}, {e.long}. Free before 11 PM
                  </p>
                </div>
              </div>
              <div
                className="m"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '14px 16px 12px',
                }}
              >
                <button type="button" aria-label="Back" onClick={back} style={ui.round}>
                  <Icon name="back" />
                </button>
                <h1 style={{ margin: '0', fontSize: '18px', fontWeight: '600' }}>Guestlist</h1>
                <span style={{ width: '44px' }} />
              </div>
              {asking ? (
                <>
                  <div
                    className="ty-pad gu-g"
                    style={{ borderTop: '1px solid rgba(255,255,255,.24)' }}
                  >
                    <div className="gu-fan m" style={{ width: '358px' }}>
                      <div style={{ marginLeft: '-16px' }}>
                        <Fan ev={e.id} people={list} />
                      </div>
                    </div>
                    <div>
                      <h2 className="m" style={{ ...ui.h2, marginBottom: '14px' }}>
                        Who’s coming?
                      </h2>
                      <div>
                        {people.map((g, i) => (
                          <div key={i} className={g.cls}>
                            <label>
                              <span className="gu-l">{g.l}</span>
                              <input
                                className="gu-i gu-n"
                                value={g.n ?? ''}
                                onChange={g.setN}
                                aria-label={`${g.who} name`}
                                autoComplete="off"
                                autoCapitalize="words"
                                spellCheck="false"
                                maxLength="30"
                                placeholder="Name"
                              />
                            </label>
                            <label>
                              <span className="gu-l">Instagram</span>
                              <input
                                className="gu-i gu-h"
                                value={g.h ?? ''}
                                onChange={g.setH}
                                aria-label={`${g.who} Instagram`}
                                autoComplete="off"
                                autoCapitalize="none"
                                spellCheck="false"
                                maxLength="30"
                                placeholder="@handle"
                              />
                            </label>
                            {g.can ? (
                              <button
                                type="button"
                                aria-label={g.rl}
                                onClick={g.rem}
                                style={{ ...ui.round, background: 'rgba(0,0,0,.36)' }}
                              >
                                <Icon name="x" />
                              </button>
                            ) : null}
                          </div>
                        ))}
                      </div>
                      {room ? (
                        <button
                          type="button"
                          onClick={more}
                          style={{
                            ...ui.pill,
                            height: '52px',
                            borderRadius: '26px',
                            marginTop: '14px',
                            padding: '0 24px 0 18px',
                            background: 'rgba(0,0,0,.36)',
                            color: '#fff',
                          }}
                        >
                          <Icon name="plus" />
                          Bring someone
                        </button>
                      ) : null}
                      <p
                        style={{
                          margin: '20px 0 0',
                          maxWidth: '520px',
                          fontSize: '16px',
                          lineHeight: '1.5',
                          color: '#F2EAE7',
                        }}
                      >
                        {e.venue} checks everyone’s Instagram. Only they can see it, so ask your
                        friends first.
                      </p>
                    </div>
                    <div className="gu-fan d" style={{ zoom: '1.23' }}>
                      <Fan ev={e.id} people={list} />
                    </div>
                  </div>
                  <div className="gu-bar ty-pad" style={{ background: flat }}>
                    <button
                      type="button"
                      onClick={send}
                      aria-disabled={bad}
                      style={{
                        ...ui.cta,
                        width: 'min(46%,520px)',
                        flexShrink: '0',
                        fontSize: '20px',
                        fontWeight: '600',
                        background: cb,
                        color: cc,
                        boxShadow: cs,
                      }}
                    >
                      <span>{cta}</span>
                      <span>{free}</span>
                    </button>
                  </div>
                </>
              ) : null}
              {done ? (
                <div className="gu-sent" role="status" style={{ animation: 'guin .4s ease-out' }}>
                  <div
                    className="gu-zoom"
                    style={{ zoom: '1.22', width: '390px', margin: '0 auto' }}
                  >
                    <Fan ev={e.id} people={list} />
                  </div>
                  <div>
                    <h2
                      className="gu-st"
                      style={{
                        margin: '0',
                        fontSize: '60px',
                        lineHeight: '1.02',
                        fontWeight: '600',
                        letterSpacing: '-.038em',
                      }}
                    >
                      Request sent
                    </h2>
                    <p
                      style={{
                        margin: '16px 0 0',
                        fontSize: '19px',
                        lineHeight: '1.5',
                        color: '#F2EAE7',
                        textWrap: 'pretty',
                      }}
                    >
                      These aren’t tickets yet. {e.venue} is reading your request and we’ll message
                      you either way.
                    </p>
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px',
                        marginTop: '30px',
                      }}
                    >
                      <button
                        type="button"
                        onClick={see}
                        style={{
                          ...ui.cta,
                          justifyContent: 'center',
                          fontSize: '19px',
                          fontWeight: '600',
                        }}
                      >
                        See it in Tickets
                      </button>
                      {paid ? (
                        <button
                          type="button"
                          onClick={tickets}
                          style={{
                            ...ui.cta,
                            justifyContent: 'center',
                            background: 'rgba(0,0,0,.42)',
                            color: '#fff',
                            boxShadow: 'none',
                            fontSize: '18px',
                            fontWeight: '600',
                          }}
                        >
                          {price}
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>
              ) : null}
            </main>
          </div>
        </div>
      </div>
    );
  }
}
