import React from 'react';
import Base from '../ui/Base.jsx';
import { ui } from '../ui/styles.js';
import { Icon } from '../ui/Icon.jsx';
import { rs, dk, eventOf, count, picksOf, wash, topEl } from '../data/events.js';
import PayCheck from './PayCheck.jsx';
import PayFailed from './PayFailed.jsx';
import Poster from './Poster.jsx';
import SiteHeader from './SiteHeader.jsx';
import '../styles/Checkout.css';

// Checkout
const CODES = {
  KABIR: { who: 'Kabir', off: () => 0 },
  REDLAMP10: { ev: 'lamp', off: (x) => Math.round(x * 0.1) },
};
export default class Checkout extends Base {
  constructor(p) {
    super(p);
    this.state = Object.assign(
      {
        pay: 'gp',
        offer: false,
        used: '',
        upi: 'aayush@okaxis',
        num: '4111 1111 1111 1111',
        exp: '08/29',
        cvv: '123',
        holder: this.props.who || 'Aayush',
        bank: 'HDFC Bank',
      },
      p.kept || {},
      {
        step: p.fail ? 'failed' : p.check ? 'checking' : 'idle',
        sheet: false,
        code: '',
        bad: '',
        wrong: '',
        feeOpen: false,
        seen: false,
      },
    );
  }
  componentWillUnmount() {
    clearTimeout(this.t);
    clearTimeout(this.t2);
  }
  up = () =>
    setTimeout(() => {
      let el = topEl();
      while (el) {
        el.scrollTop = 0;
        el = el.parentElement;
      }
      if (typeof scrollTo === 'function') scrollTo(0, 0);
    }, 0);
  send = () => {
    clearTimeout(this.t);
    clearTimeout(this.t2);
    this.setState({ step: 'wait', seen: false, wrong: '' });
    this.up();
    this.t2 = setTimeout(() => this.setState({ seen: true }), 1700);
    this.t = setTimeout(() => {
      this.setState({ step: 'paid' });
      if (this.props.done) this.props.done(this.order);
    }, 3200);
  };
  renderVals() {
    const s = this.state;
    const p = this.props;
    const e = eventOf(p.ev);
    const cart = p.cart && count(p.cart) ? p.cart : { ga: 2, cp: 0, vip: 0 };
    const tb = p.table && p.table.id ? p.table : null;
    const picks = tb ? [{ n: 'Table ' + tb.id + ' deposit', v: tb.now }] : picksOf(e, cart);
    const offer = s.offer && !tb;
    const add = tb ? [] : p.extras || [];
    const sub = picks.concat(add).reduce((a, l) => a + l.v, 0);
    const tell = (t) => p.tell && p.tell(t);
    const fees = Math.round(sub * 0.059);
    const f1 = Math.round(fees / 1.18);
    const CK = CODES[s.used];
    const cut = CK && !tb ? CK.off(picks.reduce((a, l) => a + l.v, 0)) : 0;
    const total = sub + fees - (offer ? 100 : 0) - cut;
    const app = { gp: 'Google Pay', pp: 'PhonePe', pt: 'Paytm' }[s.pay];
    const via = app || { upi: 'your UPI app', card: 'your bank', bank: s.bank }[s.pay];
    const keep = () =>
      p.keep &&
      p.keep({
        pay: s.pay,
        offer: s.offer,
        used: s.used,
        upi: s.upi,
        num: s.num,
        exp: s.exp,
        cvv: '',
        holder: s.holder,
        bank: s.bank,
      });
    const dig = (x) => x.replace(/\D/g, '');
    const set = (k, f) => (x) => this.setState({ [k]: f(x.target.value), wrong: '' });
    const cuts = [].concat(
      offer ? { n: 'First night offer', p: '−₹100', c: '#FF6B3F' } : [],
      CK
        ? {
            n: 'Code ' + s.used,
            p: cut ? '−' + rs(cut) : 'Applied',
            c: cut ? '#FF6B3F' : 'inherit',
          }
        : [],
    );
    const check = () =>
      s.pay === 'upi'
        ? /^[\w.-]{2,}@[a-z]{2,}$/i.test(s.upi)
          ? ''
          : 'Check your UPI ID. It looks like name@bank.'
        : s.pay === 'card'
          ? dig(s.num).length !== 16
            ? 'The card number has 16 digits.'
            : !/^(0[1-9]|1[0-2])\/\d\d$/.test(s.exp)
              ? 'Check the expiry date.'
              : s.cvv.length !== 3
                ? 'Add the 3-digit CVV.'
                : !s.holder.trim()
                  ? 'Add the name on the card.'
                  : ''
          : '';
    const apply = () => {
      const c = s.code.trim().toUpperCase();
      if (!c) return this.setState({ bad: 'Enter a code first.' });
      if (tb && (c === 'FIRSTNIGHT' || (CODES[c] && !CODES[c].who)))
        return this.setState({ bad: 'This code is for tickets only.' });
      if (c === 'FIRSTNIGHT') {
        this.setState({ offer: true, code: '', bad: '' });
        return tell('First night offer applied. ₹100 off.');
      }
      const K = CODES[c];
      if (!K || (K.ev && K.ev !== e.id))
        return this.setState({ bad: 'That code isn’t right for this night. Check the spelling.' });
      this.setState({ used: c, code: '', bad: '' });
      const o = K.off(picks.reduce((a, l) => a + l.v, 0));
      tell(o ? 'Code applied. ' + rs(o) + ' off.' : 'Code applied. ' + K.who + ' gets the credit.');
    };
    const W = [
      ['gp', 'GPay', 'G', '#1A73E8', '#fff', 'Last used'],
      ['pp', 'PhonePe', 'पे', '#5F259F', '#fff'],
      ['pt', 'Paytm', 'P', '#00B9F1', '#002E6E'],
    ];
    const oth = !app;
    const ring = (on) => ({
      on,
      a: on ? 'true' : 'false',
      rb: on ? '#FF6B3F' : 'transparent',
      rl: on ? '0' : '2px solid #8A8A8A',
    });
    const idle = s.step === 'idle';
    const paid = s.step === 'paid';
    const st = s.seen ? 2 : 1;
    this.order = Object.assign(
      { ev: e.id, total, code: s.used, via },
      tb ? { kind: 'table', table: tb } : { cart, extras: add },
    );
    return {
      goTo: this.props.go,
      e,
      grad: wash(e.col),
      slot: dk(e.col, 0.28),
      open: s.step !== 'failed' && s.step !== 'checking',
      checking: s.step === 'checking',
      found: () => {
        if (p.done) p.done(this.order);
        if (p.next) p.next(this.order);
      },
      failed: s.step === 'failed',
      idle,
      busy: s.step === 'wait' || paid,
      waiting: s.step === 'wait',
      paid,
      tell: p.tell,
      back: () => {
        keep();
        p.back && p.back();
      },
      picks: picks.concat(add).map((l) => ({ n: l.n, p: rs(l.v) })),
      names: tb ? [{ n: 'Table ' + tb.id }] : picks.map((l) => ({ n: l.n })),
      sub2: tb ? 'Up to ' + tb.seats + ' people' : e.date + ', ' + e.time,
      tix: !tb,
      tbl: !!tb,
      rest: tb ? rs(tb.rest) : '',
      backL: tb ? 'Back to tables' : 'Back to tickets',
      shown: (paid ? 268 : 46) + 58 + picks.length * 28 + 42,
      fees: rs(fees),
      fee1: rs(f1),
      fee2: rs(fees - f1),
      feeOpen: s.feeOpen,
      feeA: s.feeOpen ? 'true' : 'false',
      feeR: s.feeOpen ? '180deg' : '0deg',
      toggleFee: () => this.setState({ feeOpen: !s.feeOpen }),
      cuts,
      total: rs(total),
      what: tb ? 'Table ' + tb.id : picks.length === 1 ? picks[0].n : count(cart) + ' tickets',
      offN: s.offer ? 'First night, ₹100 off' : '₹100 off your first night',
      offT: s.offer ? 'Remove' : 'Apply',
      offL: s.offer ? 'Remove the first night offer' : 'Apply the first night offer',
      offer: () => {
        this.setState({ offer: !s.offer });
        tell(s.offer ? 'First night offer removed' : 'First night offer applied. ₹100 off.');
      },
      code: s.code,
      typeCode: (x) => this.setState({ code: x.target.value.toUpperCase(), bad: '' }),
      enterCode: (x) => {
        if (x.key === 'Enter') apply();
      },
      applyCode: apply,
      bad: s.bad,
      noCode: !s.used,
      okCode: !!s.used,
      used: s.used,
      usedSays: cut ? rs(cut) + ' off' : CK && CK.who ? CK.who + ' gets the credit' : 'Applied',
      dropCode: () => this.setState({ used: '' }),
      ways: W.map((w, i) =>
        Object.assign(
          {
            n: w[1],
            i: w[2],
            bg: w[3],
            c: w[4],
            s: w[5] || '',
            line: i ? '1px solid rgba(255,255,255,.1)' : '0',
            go: () => this.setState({ pay: w[0], wrong: '' }),
          },
          ring(s.pay === w[0]),
        ),
      ).concat(
        Object.assign(
          {
            n: { upi: 'UPI ID', card: 'Card', bank: 'Net banking' }[s.pay] || 'Other UPI or card',
            i: '+',
            bg: '#3A3A3A',
            c: '#fff',
            s: oth ? 'Tap to change' : '',
            line: '1px solid rgba(255,255,255,.1)',
            go: () => this.setState({ sheet: true }),
          },
          ring(oth),
        ),
      ),
      sheet: s.sheet,
      shutSheet: () => this.setState({ sheet: false }),
      others: [
        ['upi', 'UPI ID', 'Any UPI app, like name@okaxis'],
        ['card', 'Card', 'Debit or credit card'],
        ['bank', 'Net banking', 'Log in on your bank’s own page'],
      ].map((o, i) => ({
        n: o[1],
        s: o[2],
        line: i ? '1px solid rgba(255,255,255,.1)' : '0',
        go: () => this.setState({ pay: o[0], sheet: false, wrong: '' }),
      })),
      isUpi: s.pay === 'upi',
      isCard: s.pay === 'card',
      isBank: s.pay === 'bank',
      upi: s.upi,
      num: s.num,
      exp: s.exp,
      cvv: s.cvv,
      holder: s.holder,
      bank: s.bank,
      wrong: s.wrong,
      setUpi: set('upi', (x) => x.trim()),
      setNum: set('num', (x) =>
        dig(x)
          .slice(0, 16)
          .replace(/(.{4})(?=.)/g, '$1 '),
      ),
      setExp: set('exp', (x) => {
        const d = dig(x).slice(0, 4);
        return d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2) : d;
      }),
      setCvv: set('cvv', (x) => dig(x).slice(0, 3)),
      setHolder: set('holder', (x) => x),
      setBank: set('bank', (x) => x),
      payWith: app
        ? 'Pay with ' + app
        : { upi: 'Send request', card: 'Pay by card', bank: 'Go to ' + s.bank }[s.pay],
      payNow: () => {
        const w = check();
        if (w) return this.setState({ wrong: w });
        this.send();
      },
      cancel: () => {
        clearTimeout(this.t);
        clearTimeout(this.t2);
        this.setState({ step: 'failed' });
        this.up();
      },
      retry: this.send,
      reset: () => {
        this.setState({ step: 'idle' });
        this.up();
      },
      head: paid ? 'Paid. You’re in.' : 'Approve ' + rs(total) + ' in ' + via,
      note: paid
        ? 'The receipt is on its way to your email.'
        : (app || s.pay === 'upi' ? 'Open ' + via + ' on your phone. ' : '') +
          'Money only leaves your account when you approve it.',
      steps: [
        'Request sent to ' + via,
        'Waiting for you to approve',
        tb ? 'Booking your table' : 'Booking your tickets',
      ].map((n, k) => ({
        n,
        done: k < st,
        now: k === st,
        later: k > st,
        c: k > st ? '#B8B8B8' : '#fff',
      })),
      finish: () => p.next && p.next(this.order),
    };
  }

  render() {
    const {
      applyCode,
      back,
      backL,
      bad,
      bank,
      busy,
      cancel,
      checking,
      found,
      tickets,
      code,
      cuts,
      cvv,
      dropCode,
      e,
      enterCode,
      exp,
      failed,
      fee1,
      fee2,
      feeA,
      feeOpen,
      feeR,
      fees,
      finish,
      goTo,
      grad,
      head,
      holder,
      idle,
      isBank,
      isCard,
      isUpi,
      names,
      noCode,
      note,
      num,
      offL,
      offN,
      offT,
      offer,
      okCode,
      open,
      others,
      paid,
      payNow,
      payWith,
      picks,
      reset,
      rest,
      retry,
      setBank,
      setCvv,
      setExp,
      setHolder,
      setNum,
      setUpi,
      sheet,
      shown,
      shutSheet,
      slot,
      steps,
      sub2,
      tbl,
      tell,
      tix,
      toggleFee,
      total,
      typeCode,
      upi,
      used,
      usedSays,
      waiting,
      ways,
      what,
      wrong,
    } = { ...this.props, ...this.renderVals() };
    return (
      <div>
        <div
          style={{
            position: 'relative',
            background: '#000',
            color: '#fff',
            fontFamily: '-apple-system,BlinkMacSystemFont,system-ui,sans-serif',
            WebkitFontSmoothing: 'antialiased',
          }}
        >
          {open ? (
            <div
              style={{
                container: 'ev / inline-size',
                position: 'relative',
                minHeight: '100vh',
                overflowX: 'clip',
              }}
            >
              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  inset: '0 0 auto',
                  height: 'min(100%,860px)',
                  background: grad,
                }}
              />
              <div
                className="d"
                style={{ position: 'sticky', top: '0', zIndex: '30', pointerEvents: 'none' }}
              >
                <SiteHeader go={goTo} active="explore" tell={tell} bare={true} />
              </div>
              <main className="bk-cols">
                <div className="bk-left">
                  <div
                    className="m"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingTop: '14px',
                      minHeight: '44px',
                    }}
                  >
                    <span style={{ width: '44px', height: '44px' }}>
                      {idle ? (
                        <button type="button" aria-label={backL} onClick={back} style={ui.round}>
                          <Icon name="back" />
                        </button>
                      ) : null}
                    </span>
                    <h1 style={{ margin: '0', fontSize: '18px', fontWeight: '600' }}>Checkout</h1>
                    <span style={{ width: '44px' }} />
                  </div>
                  <div
                    aria-hidden="true"
                    style={{
                      margin: '16px 6px 0',
                      height: '22px',
                      borderRadius: '11px',
                      background: '#000',
                      boxShadow: `inset 0 2px 5px rgba(0,0,0,.9),0 0 0 5px ${slot},0 0 0 6px rgba(255,255,255,.14)`,
                    }}
                  />
                  <div
                    style={{
                      position: 'relative',
                      margin: '-11px 0 0',
                      height: `${shown}px`,
                      overflow: 'hidden',
                      transition: 'height 1.4s cubic-bezier(.35,.1,.25,1)',
                    }}
                  >
                    <div
                      className="ck-ticket"
                      style={{
                        position: 'absolute',
                        left: '0',
                        right: '0',
                        bottom: '30px',
                        margin: '0 49px',
                        filter: 'drop-shadow(0 12px 16px rgba(0,0,0,.6))',
                        animation: 'ckfeed .9s cubic-bezier(.3,.7,.3,1)',
                      }}
                    >
                      <div
                        style={{
                          borderRadius: '16px',
                          overflow: 'hidden',
                          background: '#1A0206',
                          ...ui.notch_l,
                        }}
                      >
                        <div style={{ position: 'relative', height: '268px', overflow: 'hidden' }}>
                          <Poster ev={e.id} />
                        </div>
                        <div
                          style={{
                            background: '#fff',
                            color: '#000',
                            borderTop: '2px dashed rgba(0,0,0,.45)',
                            padding: '15px 18px 17px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '14px',
                          }}
                        >
                          <div style={{ minWidth: '0' }}>
                            {names.map((l, i) => (
                              <div
                                key={i}
                                style={{
                                  fontSize: '23px',
                                  lineHeight: '28px',
                                  fontWeight: '700',
                                  letterSpacing: '-.012em',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {l.n}
                              </div>
                            ))}
                            <div
                              style={{
                                fontSize: '15px',
                                lineHeight: '20px',
                                fontWeight: '500',
                                marginTop: '3px',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {sub2}
                            </div>
                          </div>
                          <span className="ck-bar">
                            <Icon name="barl" />
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                  {idle ? (
                    <>
                      <section
                        aria-label="Your bill"
                        style={{
                          ...ui.card,
                          padding: '16px 18px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '9px',
                          color: '#E6E6E6',
                          fontSize: '16px',
                          lineHeight: '1.3',
                          fontWeight: '500',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {picks.map((l, i) => (
                          <div
                            key={i}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              gap: '12px',
                            }}
                          >
                            <span>{l.n}</span>
                            <span>{l.p}</span>
                          </div>
                        ))}
                        <button
                          type="button"
                          aria-expanded={feeA}
                          onClick={toggleFee}
                          style={{
                            ...ui.bare,
                            margin: '-11px 0',
                            minHeight: '44px',
                            color: 'inherit',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            font: 'inherit',
                          }}
                        >
                          <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            Fees and GST
                            <svg
                              aria-hidden="true"
                              width="16"
                              height="16"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.4"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              style={{
                                display: 'block',
                                transform: `rotate(${feeR})`,
                                transition: 'transform .2s ease-out',
                              }}
                            >
                              <path d="M6 9l6 6 6-6" />
                            </svg>
                          </span>
                          <span>{fees}</span>
                        </button>
                        {feeOpen ? (
                          <div
                            style={{
                              padding: '0 0 2px 14px',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '6px',
                              fontSize: '15px',
                              color: '#C8C8C8',
                              animation: 'ckrise .25s ease-out',
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                              <span>Booking fee</span>
                              <span>{fee1}</span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                              <span>GST on the booking fee (18%)</span>
                              <span>{fee2}</span>
                            </div>
                          </div>
                        ) : null}
                        {cuts.map((l, i) => (
                          <div
                            key={i}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              gap: '12px',
                              color: l.c,
                              animation: 'ckrise .3s ease-out',
                            }}
                          >
                            <span>{l.n}</span>
                            <span>{l.p}</span>
                          </div>
                        ))}
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            marginTop: '3px',
                            paddingTop: '12px',
                            borderTop: '1px solid rgba(255,255,255,.16)',
                            fontSize: '19px',
                            fontWeight: '600',
                            color: '#fff',
                          }}
                        >
                          <span>Total</span>
                          <span aria-live="polite">{total}</span>
                        </div>
                        {tbl ? (
                          <p
                            style={{
                              margin: '0',
                              fontSize: '15px',
                              lineHeight: '1.45',
                              fontWeight: '400',
                              color: '#D6D0CE',
                            }}
                          >
                            {rest} more at the club, spent on your drinks and food.
                          </p>
                        ) : null}
                      </section>
                      <div className="d" style={{ marginTop: '16px' }}>
                        <button
                          type="button"
                          onClick={payNow}
                          style={{
                            ...ui.cta,
                            fontSize: '19px',
                            fontWeight: '600',
                            letterSpacing: '-.008em',
                          }}
                        >
                          <span style={{ whiteSpace: 'nowrap' }}>{payWith}</span>
                          <span style={{ fontVariantNumeric: 'tabular-nums' }}>{total}</span>
                        </button>
                      </div>
                    </>
                  ) : null}
                </div>
                <div className="bk-right">
                  <div
                    className="d"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '16px',
                      marginBottom: '24px',
                      minHeight: '44px',
                    }}
                  >
                    {idle ? (
                      <button type="button" aria-label={backL} onClick={back} style={ui.round}>
                        <Icon name="back" />
                      </button>
                    ) : null}
                    <h1
                      style={{
                        margin: '0',
                        fontSize: '40px',
                        lineHeight: '1.05',
                        fontWeight: '600',
                        letterSpacing: '-.025em',
                      }}
                    >
                      Checkout
                    </h1>
                  </div>
                  {idle ? (
                    <div>
                      {tix ? (
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '12px',
                            fontSize: '16px',
                            fontWeight: '500',
                            minHeight: '44px',
                            margin: '14px 0 0 4px',
                          }}
                        >
                          <span>{offN}</span>
                          <button
                            type="button"
                            aria-label={offL}
                            onClick={offer}
                            style={{
                              ...ui.bare,
                              height: '44px',
                              padding: '0 18px',
                              borderRadius: '22px',
                              background: 'rgba(255,255,255,.14)',
                              fontSize: '15px',
                              fontWeight: '600',
                            }}
                          >
                            {offT}
                          </button>
                        </div>
                      ) : null}
                      <div
                        className="ck-code"
                        style={{ ...ui.card, marginTop: '12px', padding: '4px 10px 4px 18px' }}
                      >
                        {noCode ? (
                          <>
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '10px',
                                height: '56px',
                              }}
                            >
                              <input
                                className="ck-in"
                                type="text"
                                aria-label="Promo or promoter code"
                                placeholder="Promo or promoter code"
                                autoComplete="off"
                                spellCheck="false"
                                maxLength="16"
                                value={code ?? ''}
                                onChange={typeCode}
                                onKeyDown={enterCode}
                                style={{
                                  flex: '1',
                                  minWidth: '0',
                                  height: '44px',
                                  border: '0',
                                  background: 'none',
                                  outline: '0',
                                  padding: '0',
                                  color: '#fff',
                                  fontFamily: 'inherit',
                                  fontSize: '16px',
                                  fontWeight: '500',
                                }}
                              />
                              <button
                                type="button"
                                onClick={applyCode}
                                style={{
                                  ...ui.bare,
                                  height: '44px',
                                  padding: '0 18px',
                                  borderRadius: '22px',
                                  fontSize: '15px',
                                  fontWeight: '600',
                                  background: 'rgba(255,255,255,.14)',
                                }}
                              >
                                Apply
                              </button>
                            </div>
                            <div
                              role="alert"
                              style={{ fontSize: '14px', lineHeight: '1.35', color: '#FF6B3F' }}
                            >
                              {bad ? (
                                <p style={{ margin: '0', padding: '0 0 12px' }}>{bad}</p>
                              ) : null}
                            </div>
                          </>
                        ) : null}
                        {okCode ? (
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '12px',
                              height: '60px',
                            }}
                          >
                            <span
                              style={{
                                width: '28px',
                                height: '28px',
                                borderRadius: '50%',
                                background: '#FF6B3F',
                                color: '#fff',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: '0',
                                animation: 'evpop .4s ease-out',
                              }}
                            >
                              <Icon name="tick" />
                            </span>
                            <div style={{ flex: '1', minWidth: '0' }}>
                              <div style={{ fontSize: '16px', fontWeight: '600' }}>{used}</div>
                              <div style={{ fontSize: '14px', color: '#C8C8C8', marginTop: '2px' }}>
                                {usedSays}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={dropCode}
                              style={{
                                ...ui.bare,
                                height: '44px',
                                padding: '0 8px',
                                fontSize: '15px',
                                fontWeight: '600',
                              }}
                            >
                              Remove
                            </button>
                          </div>
                        ) : null}
                      </div>
                      <h2 style={{ ...ui.h2, margin: '28px 0 12px' }}>Pay with</h2>
                      <div
                        role="radiogroup"
                        aria-label="Pay with"
                        style={{ ...ui.card, overflow: 'hidden' }}
                      >
                        {ways.map((w, i) => (
                          <button
                            key={i}
                            type="button"
                            role="radio"
                            aria-checked={w.a}
                            onClick={w.go}
                            style={{
                              ...ui.bare,
                              width: '100%',
                              boxSizing: 'border-box',
                              height: '62px',
                              borderTop: w.line,
                              display: 'flex',
                              alignItems: 'center',
                              gap: '12px',
                              padding: '0 18px',
                            }}
                          >
                            <span
                              aria-hidden="true"
                              style={{
                                width: '30px',
                                height: '30px',
                                borderRadius: '50%',
                                background: w.bg,
                                color: w.c,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '17px',
                                fontWeight: '700',
                                flexShrink: '0',
                              }}
                            >
                              {w.i}
                            </span>
                            <span style={{ flex: '1' }}>
                              <span
                                style={{
                                  display: 'block',
                                  fontSize: '17px',
                                  fontWeight: '500',
                                  lineHeight: '1.2',
                                }}
                              >
                                {w.n}
                              </span>
                              {w.s ? (
                                <span
                                  style={{
                                    display: 'block',
                                    fontSize: '13px',
                                    color: '#C8C8C8',
                                    marginTop: '2px',
                                  }}
                                >
                                  {w.s}
                                </span>
                              ) : null}
                            </span>
                            <span
                              style={{
                                width: '24px',
                                height: '24px',
                                boxSizing: 'border-box',
                                borderRadius: '50%',
                                flexShrink: '0',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                background: w.rb,
                                border: w.rl,
                                color: '#000',
                              }}
                            >
                              {w.on ? <Icon name="tick" /> : null}
                            </span>
                          </button>
                        ))}
                      </div>
                      {isUpi ? (
                        <div
                          style={{
                            ...ui.card,
                            marginTop: '12px',
                            padding: '16px 18px 18px',
                            animation: 'ckrise .25s ease-out',
                          }}
                        >
                          <label
                            htmlFor="upi"
                            style={{ display: 'block', fontSize: '15px', color: '#C8C8C8' }}
                          >
                            Your UPI ID
                          </label>
                          <input
                            id="upi"
                            type="text"
                            autoComplete="off"
                            autoCapitalize="none"
                            spellCheck="false"
                            value={upi ?? ''}
                            onChange={setUpi}
                            style={ui.field}
                          />
                          <p
                            style={{
                              margin: '10px 0 0',
                              fontSize: '15px',
                              lineHeight: '1.45',
                              color: '#C8C8C8',
                            }}
                          >
                            We'll send a request to this ID. You approve it in your UPI app.
                          </p>
                        </div>
                      ) : null}
                      {isCard ? (
                        <div
                          style={{
                            ...ui.card,
                            marginTop: '12px',
                            padding: '16px 18px 18px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '14px',
                            animation: 'ckrise .25s ease-out',
                          }}
                        >
                          <label style={{ fontSize: '15px', color: '#C8C8C8' }}>
                            Card number
                            <input
                              type="text"
                              inputMode="numeric"
                              autoComplete="off"
                              value={num ?? ''}
                              onChange={setNum}
                              style={ui.field}
                            />
                          </label>
                          <div
                            style={{
                              display: 'grid',
                              gridTemplateColumns: 'repeat(2,minmax(0,1fr))',
                              gap: '12px',
                            }}
                          >
                            <label style={{ fontSize: '15px', color: '#C8C8C8' }}>
                              Expires
                              <input
                                type="text"
                                inputMode="numeric"
                                autoComplete="off"
                                placeholder="MM/YY"
                                value={exp ?? ''}
                                onChange={setExp}
                                style={ui.field}
                              />
                            </label>
                            <label style={{ fontSize: '15px', color: '#C8C8C8' }}>
                              CVV
                              <input
                                type="text"
                                inputMode="numeric"
                                autoComplete="off"
                                value={cvv ?? ''}
                                onChange={setCvv}
                                style={ui.field}
                              />
                            </label>
                          </div>
                          <label style={{ fontSize: '15px', color: '#C8C8C8' }}>
                            Name on card
                            <input
                              type="text"
                              autoComplete="off"
                              value={holder ?? ''}
                              onChange={setHolder}
                              style={ui.field}
                            />
                          </label>
                        </div>
                      ) : null}
                      {isBank ? (
                        <div
                          style={{
                            ...ui.card,
                            marginTop: '12px',
                            padding: '16px 18px 18px',
                            animation: 'ckrise .25s ease-out',
                          }}
                        >
                          <label
                            htmlFor="bank"
                            style={{ display: 'block', fontSize: '15px', color: '#C8C8C8' }}
                          >
                            Your bank
                          </label>
                          <select id="bank" onChange={setBank} value={bank ?? ''} style={ui.field}>
                            <option>HDFC Bank</option>
                            <option>ICICI Bank</option>
                            <option>State Bank of India</option>
                            <option>Axis Bank</option>
                            <option>Kotak Bank</option>
                          </select>
                          <p
                            style={{
                              margin: '10px 0 0',
                              fontSize: '15px',
                              lineHeight: '1.45',
                              color: '#C8C8C8',
                            }}
                          >
                            You'll log in on your bank's own page, then come back here.
                          </p>
                        </div>
                      ) : null}
                      <div role="alert" style={{ fontSize: '15px', color: '#FF6B3F' }}>
                        {wrong ? <p style={{ margin: '12px 4px 0' }}>{wrong}</p> : null}
                      </div>
                    </div>
                  ) : null}
                  {busy ? (
                    <div
                      aria-live="polite"
                      style={{ animation: 'ckrise .4s ease-out', padding: '4px 0 12px' }}
                    >
                      <h2
                        style={{
                          margin: '0',
                          fontSize: '32px',
                          lineHeight: '1.12',
                          fontWeight: '600',
                          letterSpacing: '-.016em',
                          textWrap: 'balance',
                        }}
                      >
                        {head}
                      </h2>
                      <p
                        style={{
                          margin: '12px 0 0',
                          fontSize: '17px',
                          lineHeight: '1.5',
                          color: '#E0E0E0',
                          textWrap: 'pretty',
                        }}
                      >
                        {note}
                      </p>
                      {waiting ? (
                        <ol
                          aria-label="Payment steps"
                          style={{
                            listStyle: 'none',
                            margin: '28px 0 0',
                            padding: '0',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '14px',
                          }}
                        >
                          {steps.map((p, i) => (
                            <li
                              key={i}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '12px',
                                fontSize: '17px',
                                fontWeight: '500',
                                color: p.c,
                              }}
                            >
                              <span
                                style={{
                                  width: '24px',
                                  height: '24px',
                                  flexShrink: '0',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                {p.done ? (
                                  <span
                                    style={{
                                      width: '24px',
                                      height: '24px',
                                      borderRadius: '50%',
                                      background: '#FF6B3F',
                                      color: '#fff',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      animation: 'evpop .4s ease-out',
                                    }}
                                  >
                                    <Icon name="tick" />
                                  </span>
                                ) : null}
                                {p.now ? (
                                  <span
                                    style={{
                                      width: '20px',
                                      height: '20px',
                                      boxSizing: 'border-box',
                                      borderRadius: '50%',
                                      border: '2.5px solid rgba(255,255,255,.25)',
                                      borderTopColor: '#FF6B3F',
                                      animation: 'ckspin .8s linear infinite',
                                    }}
                                  />
                                ) : null}
                                {p.later ? (
                                  <span
                                    style={{
                                      width: '10px',
                                      height: '10px',
                                      borderRadius: '50%',
                                      background: 'rgba(255,255,255,.3)',
                                    }}
                                  />
                                ) : null}
                              </span>
                              {p.n}
                            </li>
                          ))}
                        </ol>
                      ) : null}
                    </div>
                  ) : null}
                  {idle ? (
                    <div className="bk-bar m">
                      <button
                        type="button"
                        onClick={payNow}
                        style={{
                          ...ui.cta,
                          fontSize: '19px',
                          fontWeight: '600',
                          letterSpacing: '-.008em',
                        }}
                      >
                        <span style={{ whiteSpace: 'nowrap' }}>{payWith}</span>
                        <span style={{ fontVariantNumeric: 'tabular-nums' }}>{total}</span>
                      </button>
                    </div>
                  ) : null}
                  <div className="ck-act">
                    {waiting ? (
                      <button
                        type="button"
                        onClick={cancel}
                        style={{
                          ...ui.cta,
                          background: '#262626',
                          color: '#fff',
                          boxShadow: 'none',
                          justifyContent: 'center',
                          fontSize: '18px',
                          fontWeight: '600',
                        }}
                      >
                        Cancel payment
                      </button>
                    ) : null}
                    {paid ? (
                      <button
                        type="button"
                        onClick={finish}
                        style={{ ...ui.cta, fontSize: '19px', fontWeight: '600' }}
                      >
                        <span>See your ticket</span>
                        <Icon name="next" />
                      </button>
                    ) : null}
                  </div>
                </div>
              </main>
            </div>
          ) : null}
          {checking ? (
            <PayCheck go={goTo} ev={e.id} what={what} found={found} tickets={tickets} tell={tell} />
          ) : null}
          {failed ? (
            <PayFailed
              go={goTo}
              ev={e.id}
              what={what}
              total={total}
              retry={retry}
              other={reset}
              tell={tell}
            />
          ) : null}
          {sheet ? (
            <div
              style={{ position: 'fixed', inset: '0', zIndex: '80', containerType: 'inline-size' }}
            >
              <button type="button" aria-label="Close" onClick={shutSheet} style={ui.shade} />
              <div
                className="pn"
                role="dialog"
                aria-modal="true"
                aria-label="Other ways to pay"
                style={{ ...ui.pn, background: '#141414' }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '8px',
                  }}
                >
                  <h2 style={{ ...ui.h2, marginLeft: '4px' }}>Other ways to pay</h2>
                  <button
                    type="button"
                    aria-label="Close"
                    onClick={shutSheet}
                    style={{ ...ui.round, background: 'rgba(255,255,255,.12)' }}
                  >
                    <Icon name="x" />
                  </button>
                </div>
                {others.map((o, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={o.go}
                    style={{
                      ...ui.bare,
                      width: '100%',
                      minHeight: '68px',
                      borderTop: o.line,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '10px 4px',
                    }}
                  >
                    <span style={{ flex: '1' }}>
                      <span style={{ display: 'block', fontSize: '17px', fontWeight: '500' }}>
                        {o.n}
                      </span>
                      <span
                        style={{
                          display: 'block',
                          fontSize: '14px',
                          color: '#C8C8C8',
                          marginTop: '3px',
                        }}
                      >
                        {o.s}
                      </span>
                    </span>
                    <Icon name="next" />
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    );
  }
}
