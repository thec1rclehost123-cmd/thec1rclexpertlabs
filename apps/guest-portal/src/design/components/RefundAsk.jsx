import React from 'react';
import Base from '../ui/Base.jsx';
import { ui } from '../ui/styles.js';
import { Icon } from '../ui/Icon.jsx';
import { rs } from '../data/events.js';
import '../styles/OrderDesk.css';

// Ask for a refund. Someone on the team reviews it, so nothing is paid back or cancelled here.
export default class RefundAsk extends Base {
  state = { i: null, text: '', bad: '' };
  send = () => {
    const { edit, order: o, to } = this.props;
    const free = o.live.filter((k) => !o.sent[k]);
    const i = this.state.i === null ? free[0] : this.state.i;
    if (!this.state.text.trim()) return this.setState({ bad: 'Tell us why first.' });
    edit(o.id, {
      asked: { i, done: false },
      status: o.status === 'later' ? 'later' : undefined,
    });
    to('asked');
  };

  form(o) {
    const S = this.state;
    const free = o.live.filter((k) => !o.sent[k]);
    const i = S.i === null ? free[0] : S.i;
    return (
      <div style={{ animation: 'odin .3s ease-out' }}>
        <p
          style={{
            margin: '0 0 18px',
            fontSize: '17px',
            lineHeight: '1.5',
            color: '#F0E8E5',
            textWrap: 'pretty',
          }}
        >
          {o.later
            ? 'This night is postponed. Tell us what you need, and our team replies in Help.'
            : 'Our team checks it against this night’s refund rule, then replies in Help. ' +
              o.e.refund}
        </p>
        <div
          role="radiogroup"
          aria-label="Which pass"
          style={{ borderRadius: '24px', background: 'rgba(0,0,0,.36)', overflow: 'hidden' }}
        >
          {o.pass.map((x, k) => {
            const no = !free.includes(k);
            const on = k === i;
            return (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={on}
                aria-disabled={no}
                onClick={() => !no && this.setState({ i: k })}
                style={{
                  ...ui.bare,
                  width: '100%',
                  boxSizing: 'border-box',
                  minHeight: '76px',
                  padding: '0 20px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px',
                  borderTop: k ? '1px solid rgba(255,255,255,.16)' : '0',
                  opacity: no ? 0.55 : 1,
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    width: '28px',
                    height: '28px',
                    boxSizing: 'border-box',
                    borderRadius: '50%',
                    border: on ? '8px solid #FF6B3F' : '2px solid rgba(255,255,255,.7)',
                    background: on ? '#fff' : 'transparent',
                    flexShrink: '0',
                  }}
                />
                <span style={{ flex: '1', minWidth: '0' }}>
                  <span style={{ display: 'block', fontSize: '18px', fontWeight: '600' }}>
                    {o.pass.length > 1 ? 'Pass ' + (k + 1) : 'Your pass'}
                  </span>
                  <span
                    style={{
                      display: 'block',
                      fontSize: '15px',
                      color: '#EDE4E1',
                      marginTop: '2px',
                    }}
                  >
                    {o.off[k] !== undefined
                      ? 'Already refunded'
                      : o.sent[k]
                        ? 'Sent. Take it back first.'
                        : x.name}
                  </span>
                </span>
                <span style={{ fontSize: '18px', fontWeight: '600' }}>{rs(x.back)}</span>
              </button>
            );
          })}
        </div>
        <label
          htmlFor="ra-why"
          style={{ display: 'block', margin: '22px 0 10px', fontSize: '17px', fontWeight: '600' }}
        >
          Why do you need a refund?
        </label>
        <textarea
          id="ra-why"
          className="od-in"
          rows={4}
          maxLength={2000}
          value={S.text}
          aria-invalid={!!S.bad}
          aria-describedby="ra-bad"
          onChange={(x) => this.setState({ text: x.target.value, bad: '' })}
          placeholder="A sentence or two is enough"
          style={{
            display: 'block',
            width: '100%',
            boxSizing: 'border-box',
            border: '0',
            borderRadius: '20px',
            background: 'rgba(0,0,0,.36)',
            boxShadow: S.bad ? 'inset 0 0 0 2px #fff' : 'none',
            color: '#fff',
            padding: '16px 18px',
            fontFamily: 'inherit',
            fontSize: '17px',
            lineHeight: '1.45',
            resize: 'vertical',
          }}
        />
        <p
          id="ra-bad"
          role="alert"
          style={{ margin: '8px 0 0', minHeight: '22px', fontSize: '16px', fontWeight: '600' }}
        >
          {S.bad}
        </p>
        <button
          type="button"
          onClick={this.send}
          style={{
            ...ui.cta,
            marginTop: '8px',
            justifyContent: 'center',
            fontSize: '19px',
            fontWeight: '600',
          }}
        >
          Send request
        </button>
        <p
          style={{
            margin: '14px 0 0',
            textAlign: 'center',
            fontSize: '15px',
            lineHeight: '1.45',
            color: '#F0E8E5',
          }}
        >
          {o.later
            ? 'You keep your pass until a refund is approved.'
            : 'Your pass keeps working until a refund is approved.'}
        </p>
        <button
          type="button"
          onClick={() => this.props.to('send')}
          style={{
            ...ui.bare,
            display: 'block',
            margin: '10px auto 0',
            minHeight: '48px',
            fontSize: '16px',
            fontWeight: '600',
          }}
        >
          Send a pass to a friend instead
        </button>
      </div>
    );
  }

  progress(o) {
    const done = o.asked && o.asked.done;
    const which = o.pass.length > 1 ? 'pass ' + (((o.asked && o.asked.i) || 0) + 1) : 'your pass';
    const steps = [
      ['You asked for a refund', 'For ' + which],
      ['Our team is checking it', done ? 'Done' : 'You keep your pass for now'],
      ['We reply in Help', done ? 'Your answer is there now' : 'You’ll see the answer there'],
    ];
    const at = done ? 3 : 1;
    return (
      <div style={{ animation: 'odin .3s ease-out' }}>
        <p style={{ margin: '0', fontSize: '19px', lineHeight: '1.45' }}>
          {done
            ? 'We’ve looked at your request. Open Help to read the answer.'
            : 'We have your request. No money has been sent back yet.'}
        </p>
        <ol style={{ listStyle: 'none', margin: '30px 0 0', padding: '0' }}>
          {steps.map((k, x) => (
            <li
              key={k[0]}
              aria-current={x === at ? 'step' : 'false'}
              style={{ position: 'relative', padding: '0 0 ' + (x === 2 ? 0 : 24) + 'px 44px' }}
            >
              <span
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '26px',
                  bottom: '0',
                  width: '2px',
                  background:
                    x === 2 ? 'transparent' : x < at - 1 ? '#FF6B3F' : 'rgba(255,255,255,.3)',
                }}
              />
              <span
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: '0',
                  top: '0',
                  width: '26px',
                  height: '26px',
                  boxSizing: 'border-box',
                  borderRadius: '50%',
                  background: x < at ? '#FF6B3F' : 'transparent',
                  border:
                    x < at
                      ? '0'
                      : x === at
                        ? '3px solid #FF6B3F'
                        : '2px solid rgba(255,255,255,.55)',
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {x < at ? <Icon name="tick" /> : null}
              </span>
              <div style={{ fontSize: '18px', lineHeight: '26px', fontWeight: '600' }}>{k[0]}</div>
              <div style={{ fontSize: '16px', color: '#EDE4E1', marginTop: '2px' }}>{k[1]}</div>
            </li>
          ))}
        </ol>
        <button
          type="button"
          onClick={this.props.help}
          style={{
            ...ui.cta,
            marginTop: '32px',
            justifyContent: 'center',
            fontSize: '19px',
            fontWeight: '600',
          }}
        >
          Open Help
        </button>
      </div>
    );
  }

  closed(o) {
    return (
      <div style={{ animation: 'odin .3s ease-out' }}>
        <div style={{ borderRadius: '24px', background: 'rgba(0,0,0,.36)', padding: '22px 24px' }}>
          <p style={{ margin: '0', fontSize: '20px', fontWeight: '600' }}>
            It’s too late to ask for this night
          </p>
          <p style={{ margin: '8px 0 0', fontSize: '16px', lineHeight: '1.5', color: '#F0E8E5' }}>
            {o.e.refund.replace('You can ask', 'You could ask')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => this.props.to('send')}
          style={{
            ...ui.cta,
            marginTop: '24px',
            justifyContent: 'center',
            fontSize: '19px',
            fontWeight: '600',
          }}
        >
          Send your pass to a friend
        </button>
        <button
          type="button"
          onClick={this.props.help}
          style={{
            ...ui.bare,
            display: 'block',
            margin: '10px auto 0',
            minHeight: '48px',
            fontSize: '16px',
            fontWeight: '600',
          }}
        >
          Get help
        </button>
      </div>
    );
  }

  table() {
    return (
      <div style={{ borderRadius: '24px', background: 'rgba(0,0,0,.36)', padding: '24px' }}>
        <p style={{ margin: '0', fontSize: '20px', fontWeight: '600' }}>
          [TABLE DEPOSIT REFUND RULE]
        </p>
        <p style={{ margin: '8px 0 0', fontSize: '16px', lineHeight: '1.5', color: '#F0E8E5' }}>
          Whether a table deposit comes back, and until when, is still to be decided.
        </p>
      </div>
    );
  }

  render() {
    const { mode, order: o, to } = this.props;
    return (
      <div className="od">
        <div className="od-top">
          <button
            type="button"
            aria-label="Back to your order"
            onClick={() => to('')}
            style={{ ...ui.round, background: 'rgba(0,0,0,.42)' }}
          >
            <Icon name="back" />
          </button>
          <h2
            className="od-h"
            style={{
              margin: '0',
              fontSize: '36px',
              lineHeight: '1.08',
              fontWeight: '600',
              letterSpacing: '-.028em',
            }}
          >
            {mode === 'asked' ? 'Your refund request' : 'Ask for a refund'}
          </h2>
        </div>
        {mode === 'asked'
          ? this.progress(o)
          : mode === 'ask-closed'
            ? this.closed(o)
            : o.kind === 'table'
              ? this.table()
              : this.form(o)}
      </div>
    );
  }
}
