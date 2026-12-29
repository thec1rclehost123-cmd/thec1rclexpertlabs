import * as React from 'react';
import { default as Svg, Circle, Text as SvgText } from 'react-native-svg';

import { CODES, problemWith } from '@/data/codes';
import { demo } from '@/data/demo';
import { extraLines } from '@/data/extras';
import { feesOn } from '@/data/limits';
import { Going } from '@/screens/Going';
import { PayCheck } from '@/screens/PayCheck';
import { PayFailed } from '@/screens/PayFailed';
import { Payment } from '@/screens/Payment';
import { Screen } from '@/screens/Screen';
import {
  Barcode,
  Box,
  Dash,
  Field,
  Icon,
  Img,
  Layer,
  Num,
  Page,
  Scroll,
  Shade,
  T,
  Tap,
  lettering,
  safeBottom,
  safeTop,
  systemFont,
  vh,
} from '@/ui';

import type { Sample } from '@/data/demo';
import type { ScrollViewInstance } from 'react-native';

/** 9 Checkout */
export class Checkout extends Screen {
  t3: Sample;
  t: Sample;
  t2: Sample;
  _order: Sample;
  renderVals() {
    const v: Sample = this._rv() || {};
    v.E = this.evOf(this.props.ev);
    return v;
  }
  override state: Sample = {
    pay: 'gp',
    sheet: false,
    offer: this.props.code === 'FIRSTNIGHT',
    step: 'idle',
    via: '',
    code: '',
    used: CODES[this.props.code] ? this.props.code : '',
    problem: null,
    toast: '',
  };
  flash = (k: Sample) => {
    clearTimeout(this.t3);
    this.setState({
      toast: '',
    });
    setTimeout(
      () =>
        this.setState({
          toast: k,
        }),
      20,
    );
    this.t3 = setTimeout(
      () =>
        this.setState({
          toast: '',
        }),
      2800,
    );
  };
  /** A code that can't be used is only ever a toast. */
  refuse = (code: string): boolean => {
    const problem = problemWith(code, !!this.props.table);
    if (problem) {
      this.setState({ problem });
      this.flash('bad');
    }
    return problem !== null;
  };
  override componentDidMount() {
    if (this.props.code) this.refuse(this.props.code);
  }
  applyCode = () => {
    const c = this.state.code.trim();
    if (!c || this.refuse(c)) return;
    if (c === 'FIRSTNIGHT') {
      this.setState({ offer: true, code: '' });
      return this.flash('offer');
    }
    this.setState({ used: c, code: '' });
    this.flash('code');
  };
  override componentWillUnmount() {
    clearTimeout(this.t);
    clearTimeout(this.t2);
    clearTimeout(this.t3);
  }
  top = React.createRef<ScrollViewInstance>();
  send = (via: Sample) => {
    clearTimeout(this.t);
    // The whole ticket shows while the bank answers.
    this.top.current?.scrollTo({ y: 0, animated: !this.still() });
    this.setState({
      step: 'wait',
      via: typeof via === 'string' ? via : this.state.via,
    });
    this.t = setTimeout(() => {
      this.setState({
        step: 'paid',
      });
      demo.book({
        ev: this.props.ev || null,
        order: this._order,
      });
    }, 2600);
    clearTimeout(this.t2);
    this.setState({
      seen: false,
    });
    this.t2 = setTimeout(
      () =>
        this.setState({
          seen: true,
        }),
      1500,
    );
  };
  reset = () => {
    clearTimeout(this.t);
    this.setState({
      step: 'idle',
    });
  };
  cancel = () => {
    clearTimeout(this.t);
    this.setState({
      step: 'failed',
    });
  };
  _rv() {
    const roll = (t: Sample) =>
      [...t].map((ch, k, a) => {
        const d = '0123456789'.indexOf(ch);
        return d < 0
          ? {
              col: ch,
              ty: '0',
              dl: '0ms',
            }
          : {
              col: '0\n1\n2\n3\n4\n5\n6\n7\n8\n9',
              ty: -d * 1.25 + 'em',
              dl: (a.length - 1 - k) * 35 + 'ms',
            };
      });
    const s: Sample = this.state;
    const tb = this.props.table || null;
    const rs = (x: Sample) => '\u20B9' + x.toLocaleString('en-IN');
    const PX = this.evOf(this.props.ev).P;
    const T: Sample = {
      ga: ['General', PX[0]],
      cp: ['Couple', PX[1]],
      vip: ['VIP', PX[2]],
    };
    const cart = this.props.cart || {
      ga: 2,
      cp: 0,
      vip: 0,
    };
    const picks: Sample = tb
      ? [
          {
            n: 'Table ' + tb.n + ' deposit',
            v: tb.min / 5,
          },
        ]
      : Object.keys(T)
          .filter((k) => cart[k])
          .map((k) => ({
            n: cart[k] + ' ' + T[k][0],
            v: cart[k] * T[k][1],
          }));
    const forTickets = picks.reduce((a: Sample, l: Sample) => a + l.v, 0);
    if (!tb) picks.push(...extraLines(this.evOf(this.props.ev).id, this.props.extras ?? {}));
    const sub = picks.reduce((a: Sample, l: Sample) => a + l.v, 0);
    const { total: fees, fee: bookingFee } = feesOn(sub);
    const off = !tb && s.offer;
    const CK = CODES[s.used];
    const codeOff = CK && !tb ? CK.off(forTickets) : 0;
    const total = rs(sub + fees - (off ? 100 : 0) - codeOff);
    const names: Sample = tb
      ? [
          {
            n: 'Table ' + tb.n,
          },
        ]
      : picks.filter((l: Sample) => /General|Couple|VIP/.test(l.n));
    const count = cart.ga + cart.cp + cart.vip;
    const APPS: Sample = {
      gp: 'Google Pay',
      pp: 'PhonePe',
      pt: 'Paytm',
    };
    const app = APPS[s.pay];
    const white = 37 + 23 + names.length * 28;
    const paid = s.step === 'paid' || s.step === 'going';
    const idle = s.step === 'idle';
    const K: Sample = {
      ga: 'General entry',
      cp: 'Couple',
      vip: 'VIP',
    };
    const order = {
      ev: this.props.ev || null,
      total,
      code: s.used,
      passes: tb
        ? ['Table ' + tb.n + ', up to ' + tb.seats]
        : Object.keys(T).flatMap((k) => Array(cart[k]).fill(K[k])),
      lines: picks
        .concat({
          n: 'Fees and GST',
          v: fees,
        })
        .map((l: Sample) => ({
          n: l.n,
          p: rs(l.v),
        }))
        .concat(
          off
            ? {
                n: 'First night offer',
                p: '\u2212\u20B9100',
              }
            : [],
        )
        .concat(
          CK
            ? {
                n: 'Code ' + s.used,
                p: codeOff ? '\u2212' + rs(codeOff) : 'Applied',
                code: true,
              }
            : [],
        ),
    };
    this._order = order;
    const v: Sample = {
      evo: this.props.ev || null,
      rootH: this.props.h || (this.props.back ? vh(100) : 1028),
      order,
      finished: s.step === 'going',
      finish: () =>
        this.setState({
          step: 'going',
        }),
      back: this.props.back,
      inside: !!this.props.back,
      alone: !this.props.back,
      idle,
      busy: s.step === 'wait' || paid,
      waiting: s.step === 'wait',
      paid,
      typing: s.step === 'type',
      failed: s.step === 'failed',
      checking: s.step === 'check',
      noAnswer: () => {
        this.setState({ step: 'check' });
      },
      found: () => {
        demo.book({ ev: this.props.ev || null, order: this._order });
        this.setState({ step: 'going' });
      },
      start: s.pay === 'card' ? 'card' : 'upi',
      send: this.send,
      // A card or typed UPI ID goes back to Razorpay. The other apps are simply asked again.
      retry:
        s.pay === 'card' || s.pay === 'upi' ? () => this.setState({ step: 'type' }) : this.send,
      reset: this.reset,
      cancel: this.cancel,
      table: !!tb,
      names: names.map((l: Sample) => ({
        n: l.n,
      })),
      when: tb ? 'Up to ' + tb.seats + ' people' : this.evOf(this.props.ev).when,
      shown: (paid ? 268 : 46) + white + 30 + 12,
      artO: paid ? 1 : 0,
      total,
      what: tb ? 'Table ' + tb.n : names.length === 1 ? names[0].n : count + ' tickets',
      lines: order.lines.map((l: Sample) => {
        const hi = l.n === 'First night offer' || (l.code && codeOff > 0);
        const fee = l.n === 'Fees and GST';
        const bf = bookingFee;
        const op = !!s.feeOpen;
        return {
          ...l,
          c: hi ? '#FF6A33' : '#E0E0E0',
          an: hi ? 'line .5s cubic-bezier(.2,.8,.2,1)' : 'none',
          plain: !fee,
          fee,
          open: fee && op,
          x: op ? 'true' : 'false',
          turn: op ? '180deg' : '0deg',
          lab: (op ? 'Hide' : 'Show') + ' the fees and GST breakdown',
          tog: () =>
            this.setState({
              feeOpen: !op,
            }),
          subs: fee
            ? [
                {
                  n: 'Booking fee',
                  p: rs(bf),
                },
                {
                  n: 'GST on the booking fee (18%)',
                  p: rs(fees - bf),
                },
              ]
            : [],
        };
      }),
      total_r: roll(total),
      totL: tb ? 'Pay now' : 'Total',
      rest: tb ? rs(tb.min * 0.8) : '',
      offerable: !tb,
      offN: off ? 'First night, \u20B9100 off' : '\u20B9100 off your first night',
      offT: off ? 'Remove' : 'Apply',
      offL: off ? 'Remove the first night offer' : 'Apply the first night offer',
      offer: () => {
        this.setState({
          offer: !s.offer,
        });
        if (!s.offer) this.flash('offer');
      },
      head: paid
        ? 'Paid. You\u2019re in.'
        : 'Approve ' + total + (s.via ? ' with ' : ' in ') + (s.via || app),
      note: paid
        ? 'The receipt is on its way to your email.'
        : 'Money only leaves your account when you approve it.',
      payNow: () =>
        app
          ? this.send('')
          : this.setState({
              step: 'type',
            }),
      payWith: app ? 'Pay with ' + app : s.pay === 'upi' ? 'Enter UPI ID' : 'Card or bank',
    };
    ['gp', 'pp', 'pt', 'upi', 'card'].forEach((k) => {
      const on = s.pay === k;
      v['a_' + k] = on ? 'true' : 'false';
      v['b_' + k] = on ? '#FFFFFF' : '#1F1F1F';
      v['c_' + k] = on ? '#000' : '#fff';
      v['p_' + k] = () =>
        this.setState({
          pay: k,
        });
    });
    const credit = CK?.who ? CK.who + ' gets the credit' : '';
    Object.assign(v, {
      code: s.code,
      typeCode: (text: Sample) =>
        this.setState({
          code: text.toUpperCase(),
        }),
      enterCode: this.applyCode,
      applyCode: this.applyCode,
      codeReady: s.code.trim() ? 1 : 0.45,
      noCode: !s.used,
      okCode: !!s.used,
      codeN: s.used,
      codeSays:
        [codeOff ? rs(codeOff) + ' off' : '', credit].filter(Boolean).join(', ') || 'Applied',
      dropCode: () =>
        this.setState({
          used: '',
          toast: '',
        }),
      toastOn: !!s.toast && idle,
      toastBad: s.toast === 'bad',
      toastT:
        s.toast === 'bad'
          ? s.problem.title
          : s.toast === 'offer'
            ? 'First night offer applied'
            : 'Code ' + s.used + ' applied',
      toastS:
        s.toast === 'bad'
          ? s.problem.text
          : s.toast === 'offer'
            ? '\u20B9100 off. You now pay ' + total + '.'
            : codeOff
              ? rs(codeOff) + ' off. You now pay ' + total + '.'
              : (credit || 'Applied') + '.',
    });
    const oth = s.pay === 'upi' || s.pay === 'card';
    ['gp', 'pp', 'pt'].forEach((k) => {
      const on = s.pay === k;
      v['on_' + k] = on;
      v['r_' + k] = on ? '#FF4400' : 'transparent';
      v['rb_' + k] = on ? '0' : '2px solid #7A7A7A';
    });
    Object.assign(v, {
      a_oth: oth ? 'true' : 'false',
      on_oth: oth,
      r_oth: oth ? '#FF4400' : 'transparent',
      rb_oth: oth ? '0' : '2px solid #7A7A7A',
      othPicked: oth,
      othN: s.pay === 'upi' ? 'UPI ID' : s.pay === 'card' ? 'Card or bank' : 'Other UPI or card',
      sheet: s.sheet,
      openOther: () =>
        this.setState({
          sheet: true,
        }),
      shutOther: () =>
        this.setState({
          sheet: false,
        }),
      pickUpi: () =>
        this.setState({
          pay: 'upi',
          sheet: false,
        }),
      pickCard: () =>
        this.setState({
          pay: 'card',
          sheet: false,
        }),
    });
    const st = this.state.seen ? 2 : 1;
    v.steps = [
      'Request sent to ' + (s.via || app || 'your bank'),
      'Waiting for you to approve',
      'Booking your passes',
    ].map((n, k) => ({
      n,
      done: k < st,
      now: k === st,
      later: k > st,
      c: k > st ? '#8A8A8A' : '#fff',
    }));
    return v;
  }
  override render() {
    const {
      E,
      a_gp,
      a_oth,
      a_pp,
      a_pt,
      alone,
      applyCode,
      artO,
      back,
      busy,
      cancel,
      checking,
      found,
      noAnswer,
      code,
      codeN,
      codeReady,
      codeSays,
      dropCode,
      enterCode,
      evo,
      failed,
      finish,
      finished,
      head,
      idle,
      inside,
      lines,
      names,
      noCode,
      note,
      offL,
      offN,
      offT,
      offer,
      offerable,
      okCode,
      on_gp,
      on_oth,
      on_pp,
      on_pt,
      openOther,
      order,
      othN,
      othPicked,
      p_gp,
      p_pp,
      p_pt,
      paid,
      payNow,
      payWith,
      pickCard,
      pickUpi,
      r_gp,
      r_oth,
      r_pp,
      r_pt,
      rb_gp,
      rb_oth,
      rb_pp,
      rb_pt,
      reset,
      retry,
      rest,
      rootH,
      send,
      sheet,
      shown,
      shutOther,
      start,
      steps,
      table,
      toastBad,
      toastOn,
      toastS,
      toastT,
      totL,
      total,
      typeCode,
      typing,
      waiting,
      what,
      when,
    }: Sample = {
      ...this.props,
      ...this.renderVals(),
    };
    return (
      <Page>
        <Scroll
          ref={this.top}
          style={{
            position: 'absolute',
            inset: 0,
          }}
        >
          <Box
            style={{
              minHeight: rootH,
              paddingTop: safeTop(54),
              paddingHorizontal: 16,
              paddingBottom: 130,
            }}
          >
            <Box
              quiet
              style={{
                position: 'absolute',
                top: 0,
                right: 0,
                left: 0,
                height: 520,
                background: E.grad,
              }}
            />
            <Box>
              <Box
                style={{
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexDirection: 'row',
                }}
              >
                {idle ? (
                  <>
                    {alone ? (
                      <Tap
                        label="Back"
                        to="Tiers"
                        back
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 22,
                          backgroundColor: 'rgba(30,0,6,.5)',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexDirection: 'row',
                        }}
                      >
                        <Icon name="back" size={22} />
                      </Tap>
                    ) : null}
                    {inside ? (
                      <Tap
                        label="Back"
                        onPress={back}
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 22,
                          backgroundColor: 'rgba(30,0,6,.5)',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexDirection: 'row',
                        }}
                      >
                        <Icon name="back" size={22} />
                      </Tap>
                    ) : null}
                  </>
                ) : null}
                {busy ? (
                  <Box
                    style={{
                      width: 44,
                      height: 44,
                    }}
                  />
                ) : null}
                <T
                  heading
                  style={{
                    flexShrink: 1,
                    color: '#fff',
                    fontSize: 18,
                    fontWeight: '600',
                  }}
                >
                  Checkout
                </T>
                <Box
                  style={{
                    width: 44,
                  }}
                />
              </Box>
              <Box
                quiet
                style={{
                  marginTop: 16,
                  marginHorizontal: 6,
                  height: 22,
                  borderRadius: 11,
                  backgroundColor: '#000',
                  boxShadow:
                    'inset 0 2px 5px rgba(0,0,0,.9),0 0 0 5px #2A0509,0 0 0 6px rgba(255,255,255,.14)',
                }}
              />
              <Box
                style={{
                  marginTop: -11,
                  height: shown,
                  overflow: 'hidden',
                  transition: 'height 1.4s cubic-bezier(.35,.1,.25,1)',
                }}
              >
                <Box
                  style={{
                    position: 'absolute',
                    left: 24,
                    right: 24,
                    bottom: 30,
                    filter: 'drop-shadow(0 12px 16px rgba(0,0,0,.6))',
                    animation: 'feed .9s cubic-bezier(.3,.7,.3,1)',
                  }}
                >
                  <Box
                    notch={[9, 268]}
                    style={{
                      borderRadius: 16,
                      overflow: 'hidden',
                      backgroundColor: '#1A0206',
                    }}
                  >
                    <Box
                      style={{
                        height: 268,
                        overflow: 'hidden',
                      }}
                    >
                      <Img
                        src={E.img}
                        style={{
                          position: 'absolute',
                          left: 0,
                          top: -20,
                          width: '100%',
                        }}
                      />
                      {E.lamp ? (
                        <Box
                          label={E.name}
                          role="img"
                          style={{
                            position: 'absolute',
                            left: 0,
                            right: 0,
                            top: 52,
                            opacity: artO,
                            transition: 'opacity .5s ease-out .3s',
                          }}
                        >
                          <T
                            oneLine
                            style={{
                              color: '#FFE3DB',
                              fontFamily: 'SixCaps',
                              fontSize: 172,
                              lineHeight: 172,
                              textAlign: 'center',
                              textShadow: '0 0 16px rgba(255,60,60,.8)',
                            }}
                          >
                            RED LAMP
                          </T>
                        </Box>
                      ) : null}
                      {E.ttl ? (
                        <Box
                          style={{
                            position: 'absolute',
                            left: 0,
                            top: 52,
                            width: 390,
                            transform: 'scale(0.795)',
                            transformOrigin: '0 0',
                            opacity: artO,
                            transition: 'opacity .5s ease-out .3s',
                          }}
                        >
                          <T
                            style={{
                              color: '#fff',
                              fontWeight: '400',
                              textAlign: 'center',
                              ...lettering(E.tf),
                            }}
                          >
                            {E.ttl}
                          </T>
                        </Box>
                      ) : null}
                    </Box>
                    <Box
                      style={{
                        backgroundColor: '#fff',
                        paddingTop: 15,
                        paddingHorizontal: 18,
                        paddingBottom: 17,
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 14,
                        flexDirection: 'row',
                      }}
                    >
                      <Box
                        live
                        style={{
                          flexShrink: 1,
                        }}
                      >
                        {names.map((l: Sample, i: Sample) => (
                          <T
                            key={i}
                            lines={1}
                            style={{
                              color: '#000',
                              fontSize: 23,
                              lineHeight: 28,
                              fontWeight: '700',
                              letterSpacing: -0.28,
                            }}
                          >
                            {l.n}
                          </T>
                        ))}
                        <T
                          lines={1}
                          style={{
                            marginTop: 3,
                            color: '#000',
                            fontSize: 15,
                            lineHeight: 20,
                            fontWeight: '500',
                          }}
                        >
                          {when}
                        </T>
                      </Box>
                      <Barcode code={0} box={[84, 52]} width={84} height={52} color="#000" />
                      <Dash edge="top" width={2} color="rgba(0,0,0,.45)" />
                    </Box>
                  </Box>
                </Box>
                <Box
                  quiet
                  style={{
                    position: 'absolute',
                    left: 24,
                    right: 24,
                    top: 0,
                    height: 20,
                    background: 'linear-gradient(180deg,rgba(0,0,0,.75),rgba(0,0,0,0))',
                  }}
                />
              </Box>
              {idle ? (
                <>
                  <Box
                    style={{
                      paddingVertical: 14,
                      paddingHorizontal: 16,
                      borderRadius: 18,
                      backgroundColor: 'rgba(255,255,255,.06)',
                      borderWidth: 1,
                      borderColor: 'rgba(255,255,255,.1)',
                      gap: 8,
                    }}
                  >
                    {lines.map((l: Sample, i: Sample) => (
                      <Box key={i}>
                        {l.plain ? (
                          <Box
                            style={{
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 12,
                              animation: l.an,
                              flexDirection: 'row',
                            }}
                          >
                            <T
                              style={{
                                flexShrink: 1,
                                color: l.c,
                                fontSize: 16,
                                lineHeight: 20.8,
                                fontWeight: '500',
                              }}
                            >
                              {l.n}
                            </T>
                            <T
                              style={{
                                flexShrink: 1,
                                color: l.c,
                                fontSize: 16,
                                lineHeight: 20.8,
                                fontWeight: '500',
                                fontVariant: ['tabular-nums'],
                              }}
                            >
                              {l.p}
                            </T>
                          </Box>
                        ) : null}
                        {l.fee ? (
                          <Box>
                            <Tap
                              label={l.lab}
                              onPress={l.tog}
                              expanded={l.x}
                              style={{
                                width: 'calc(100% + 16px)',
                                marginVertical: -12,
                                marginHorizontal: -8,
                                paddingVertical: 12,
                                paddingHorizontal: 8,
                                minHeight: 44,
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: 12,
                                flexDirection: 'row',
                              }}
                            >
                              <Box
                                style={{
                                  alignItems: 'center',
                                  gap: 6,
                                  flexDirection: 'row',
                                  flexShrink: 1,
                                }}
                              >
                                <T
                                  style={{
                                    color: l.c,
                                    fontSize: 16,
                                    lineHeight: 20.8,
                                    fontWeight: '500',
                                    textAlign: 'left',
                                    flexShrink: 1,
                                  }}
                                >
                                  {l.n}
                                </T>
                                <Icon
                                  name="down"
                                  size={16}
                                  color={l.c}
                                  weight={2.4}
                                  style={{
                                    transform: `rotate(${l.turn})`,
                                    transition: 'transform .25s cubic-bezier(.2,.8,.2,1)',
                                  }}
                                />
                              </Box>
                              <T
                                style={{
                                  flexShrink: 1,
                                  color: l.c,
                                  fontSize: 16,
                                  lineHeight: 20.8,
                                  fontWeight: '500',
                                  textAlign: 'left',
                                  fontVariant: ['tabular-nums'],
                                }}
                              >
                                {l.p}
                              </T>
                            </Tap>
                            {l.open ? (
                              <Box
                                style={{
                                  marginTop: 8,
                                  marginBottom: 2,
                                  paddingTop: 2,
                                  paddingLeft: 12,
                                  paddingBottom: 2,
                                  borderLeftWidth: 2,
                                  borderLeftColor: 'rgba(255,255,255,.14)',
                                  gap: 6,
                                  animation: 'show .3s cubic-bezier(.2,.8,.2,1)',
                                }}
                              >
                                {l.subs.map((b: Sample, i: Sample) => (
                                  <Box
                                    key={i}
                                    style={{
                                      justifyContent: 'space-between',
                                      gap: 12,
                                      flexDirection: 'row',
                                    }}
                                  >
                                    <T
                                      style={{
                                        flexShrink: 1,
                                        color: '#C8C8C8',
                                        fontSize: 15,
                                        lineHeight: 19.5,
                                      }}
                                    >
                                      {b.n}
                                    </T>
                                    <T
                                      style={{
                                        flexShrink: 1,
                                        color: '#C8C8C8',
                                        fontSize: 15,
                                        lineHeight: 19.5,
                                        fontVariant: ['tabular-nums'],
                                      }}
                                    >
                                      {b.p}
                                    </T>
                                  </Box>
                                ))}
                              </Box>
                            ) : null}
                          </Box>
                        ) : null}
                      </Box>
                    ))}
                    <Box
                      style={{
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        marginTop: 4,
                        paddingTop: 10,
                        borderTopWidth: 1,
                        borderTopColor: 'rgba(255,255,255,.14)',
                        flexDirection: 'row',
                      }}
                    >
                      <T
                        style={{
                          flexShrink: 1,
                          color: '#fff',
                          fontSize: 18,
                          lineHeight: 23.4,
                          fontWeight: '600',
                        }}
                      >
                        {totL}
                      </T>
                      <Box
                        style={{
                          flexShrink: 1,
                        }}
                      >
                        <Box
                          style={{
                            flexDirection: 'row',
                            alignSelf: 'flex-start',
                          }}
                        >
                          <Num
                            value={total}
                            style={{
                              color: '#fff',
                              fontSize: 18,
                              lineHeight: 23.4,
                              fontWeight: '600',
                              fontVariant: ['tabular-nums'],
                            }}
                          />
                        </Box>
                      </Box>
                    </Box>
                    {table ? (
                      <T
                        style={{
                          marginTop: 2,
                          color: '#C8C8C8',
                          fontSize: 15,
                          lineHeight: 21.8,
                        }}
                      >
                        {rest} more at the club, spent on your drinks and food.
                      </T>
                    ) : null}
                  </Box>
                  {offerable ? (
                    <Box
                      style={{
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        minHeight: 44,
                        marginTop: 14,
                        marginLeft: 4,
                        flexDirection: 'row',
                      }}
                    >
                      <T
                        style={{
                          flexShrink: 1,
                          color: '#fff',
                          fontSize: 16,
                          lineHeight: 20.8,
                          fontWeight: '500',
                        }}
                      >
                        {offN}
                      </T>
                      <Tap
                        label={offL}
                        onPress={offer}
                        style={{
                          height: 44,
                          paddingHorizontal: 18,
                          borderRadius: 22,
                          backgroundColor: 'rgba(255,255,255,.14)',
                          justifyContent: 'center',
                          alignItems: 'center',
                        }}
                      >
                        <T
                          style={{
                            color: '#fff',
                            fontSize: 15,
                            lineHeight: 19.5,
                            fontWeight: '600',
                          }}
                        >
                          {offT}
                        </T>
                      </Tap>
                    </Box>
                  ) : null}
                  <Box
                    style={{
                      marginTop: 12,
                      borderRadius: 18,
                      backgroundColor: 'rgba(255,255,255,.06)',
                      borderWidth: 1,
                      borderColor: 'rgba(255,255,255,.1)',
                      paddingTop: 4,
                      paddingRight: 10,
                      paddingLeft: 16,
                      paddingBottom: 4,
                    }}
                  >
                    {noCode ? (
                      <Box
                        style={{
                          alignItems: 'center',
                          gap: 10,
                          height: 56,
                          flexDirection: 'row',
                        }}
                      >
                        <Field
                          label="Promo or promoter code"
                          placeholderColor="#B0B0B0"
                          autoCapitalize="characters"
                          maxLength={16}
                          placeholder="Promo or promoter code"
                          value={code}
                          onChange={typeCode}
                          onEnter={enterCode}
                          style={{
                            flex: 1,
                            height: 44,
                            color: '#fff',
                            textTransform: 'uppercase',
                            fontSize: 16,
                            fontWeight: '600',
                          }}
                        />
                        <Tap
                          onPress={applyCode}
                          style={{
                            height: 44,
                            minWidth: 76,
                            paddingHorizontal: 18,
                            borderRadius: 22,
                            backgroundColor: 'rgba(255,255,255,.14)',
                            opacity: codeReady,
                            justifyContent: 'center',
                            alignItems: 'center',
                          }}
                        >
                          <T
                            style={{
                              color: '#fff',
                              fontSize: 15,
                              fontWeight: '600',
                            }}
                          >
                            Apply
                          </T>
                        </Tap>
                      </Box>
                    ) : null}
                    {okCode ? (
                      <Box
                        style={{
                          alignItems: 'center',
                          gap: 12,
                          height: 60,
                          flexDirection: 'row',
                        }}
                      >
                        <Box
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: '50%',
                            backgroundColor: '#FF4400',
                            alignItems: 'center',
                            justifyContent: 'center',
                            animation: 'pop3 .5s ease-out',
                            flexDirection: 'row',
                          }}
                        >
                          <Icon name="check" size={16} color="#000" weight={3} />
                        </Box>
                        <Box
                          style={{
                            flex: 1,
                          }}
                        >
                          <T
                            style={{
                              color: '#fff',
                              fontSize: 16,
                              fontWeight: '600',
                            }}
                          >
                            {codeN}
                          </T>
                          <T
                            style={{
                              marginTop: 2,
                              color: '#C8C8C8',
                              fontSize: 14,
                            }}
                          >
                            {codeSays}
                          </T>
                        </Box>
                        <Tap
                          onPress={dropCode}
                          style={{
                            height: 44,
                            paddingHorizontal: 8,
                            justifyContent: 'center',
                            alignItems: 'center',
                          }}
                        >
                          <T
                            style={{
                              color: '#fff',
                              fontSize: 15,
                              fontWeight: '600',
                            }}
                          >
                            Remove
                          </T>
                        </Tap>
                      </Box>
                    ) : null}
                  </Box>
                  <T
                    heading
                    style={{
                      marginTop: 24,
                      marginBottom: 12,
                      color: '#fff',
                      fontSize: 24,
                      lineHeight: 26.4,
                      fontWeight: '600',
                      letterSpacing: -0.29,
                    }}
                  >
                    Pay with
                  </T>
                  <Box
                    label="Pay with"
                    role="radiogroup"
                    style={{
                      borderRadius: 18,
                      backgroundColor: 'rgba(255,255,255,.06)',
                      borderWidth: 1,
                      borderColor: 'rgba(255,255,255,.1)',
                      overflow: 'hidden',
                    }}
                  >
                    <Tap
                      onPress={p_gp}
                      on={a_gp}
                      role="radio"
                      style={{
                        width: '100%',
                        height: 60,
                        alignItems: 'center',
                        gap: 12,
                        paddingHorizontal: 16,
                        flexDirection: 'row',
                      }}
                    >
                      <Svg width={30} height={30} viewBox="0 0 22 22" color="#fff">
                        <Circle cx={11} cy={11} r={11} fill="#1A73E8" />
                        <SvgText
                          x={11}
                          y={15.6}
                          textAnchor="middle"
                          fontSize={13}
                          fontWeight={700}
                          fill="#fff"
                          fontFamily={systemFont}
                        >
                          G
                        </SvgText>
                      </Svg>
                      <Box
                        style={{
                          flex: 1,
                        }}
                      >
                        <T
                          style={{
                            color: '#fff',
                            textAlign: 'left',
                            fontSize: 17,
                            fontWeight: '500',
                            lineHeight: 20.4,
                          }}
                        >
                          GPay
                        </T>
                        <T
                          style={{
                            marginTop: 2,
                            color: '#B0B0B0',
                            textAlign: 'left',
                            fontSize: 13,
                          }}
                        >
                          Last used
                        </T>
                      </Box>
                      <Box
                        quiet
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: '50%',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: r_gp,
                          border: rb_gp,
                          transition: 'background .18s',
                          flexDirection: 'row',
                        }}
                      >
                        {on_gp ? (
                          <Icon
                            name="check"
                            size={14}
                            color="#000"
                            weight={3}
                            style={{
                              animation: 'pop3 .4s ease-out',
                            }}
                          />
                        ) : null}
                      </Box>
                    </Tap>
                    <Tap
                      onPress={p_pp}
                      on={a_pp}
                      role="radio"
                      style={{
                        borderTopWidth: 1,
                        borderTopColor: 'rgba(255,255,255,.08)',
                        width: '100%',
                        height: 60,
                        alignItems: 'center',
                        gap: 12,
                        paddingHorizontal: 16,
                        flexDirection: 'row',
                      }}
                    >
                      <Svg width={30} height={30} viewBox="0 0 22 22" color="#fff">
                        <Circle cx={11} cy={11} r={11} fill="#5F259F" />
                        <SvgText
                          x={11}
                          y={15.4}
                          textAnchor="middle"
                          fontSize={12}
                          fontWeight={700}
                          fill="#fff"
                          fontFamily="system-ui,sans-serif"
                        >
                          पे
                        </SvgText>
                      </Svg>
                      <Box
                        style={{
                          flex: 1,
                        }}
                      >
                        <T
                          style={{
                            color: '#fff',
                            textAlign: 'left',
                            fontSize: 17,
                            fontWeight: '500',
                            lineHeight: 20.4,
                          }}
                        >
                          PhonePe
                        </T>
                      </Box>
                      <Box
                        quiet
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: '50%',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: r_pp,
                          border: rb_pp,
                          transition: 'background .18s',
                          flexDirection: 'row',
                        }}
                      >
                        {on_pp ? (
                          <Icon
                            name="check"
                            size={14}
                            color="#000"
                            weight={3}
                            style={{
                              animation: 'pop3 .4s ease-out',
                            }}
                          />
                        ) : null}
                      </Box>
                    </Tap>
                    <Tap
                      onPress={p_pt}
                      on={a_pt}
                      role="radio"
                      style={{
                        borderTopWidth: 1,
                        borderTopColor: 'rgba(255,255,255,.08)',
                        width: '100%',
                        height: 60,
                        alignItems: 'center',
                        gap: 12,
                        paddingHorizontal: 16,
                        flexDirection: 'row',
                      }}
                    >
                      <Svg width={30} height={30} viewBox="0 0 22 22" color="#fff">
                        <Circle cx={11} cy={11} r={11} fill="#00B9F1" />
                        <SvgText
                          x={11}
                          y={15.6}
                          textAnchor="middle"
                          fontSize={13}
                          fontWeight={700}
                          fill="#002E6E"
                          fontFamily={systemFont}
                        >
                          P
                        </SvgText>
                      </Svg>
                      <Box
                        style={{
                          flex: 1,
                        }}
                      >
                        <T
                          style={{
                            color: '#fff',
                            textAlign: 'left',
                            fontSize: 17,
                            fontWeight: '500',
                            lineHeight: 20.4,
                          }}
                        >
                          Paytm
                        </T>
                      </Box>
                      <Box
                        quiet
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: '50%',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: r_pt,
                          border: rb_pt,
                          transition: 'background .18s',
                          flexDirection: 'row',
                        }}
                      >
                        {on_pt ? (
                          <Icon
                            name="check"
                            size={14}
                            color="#000"
                            weight={3}
                            style={{
                              animation: 'pop3 .4s ease-out',
                            }}
                          />
                        ) : null}
                      </Box>
                    </Tap>
                    <Tap
                      onPress={openOther}
                      on={a_oth}
                      role="radio"
                      style={{
                        borderTopWidth: 1,
                        borderTopColor: 'rgba(255,255,255,.08)',
                        width: '100%',
                        height: 60,
                        alignItems: 'center',
                        gap: 12,
                        paddingHorizontal: 16,
                        flexDirection: 'row',
                      }}
                    >
                      <Box
                        quiet
                        style={{
                          width: 30,
                          height: 30,
                          borderRadius: '50%',
                          backgroundColor: '#333',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexDirection: 'row',
                        }}
                      >
                        <Icon name="card" size={17} weight={2} />
                      </Box>
                      <Box
                        style={{
                          flex: 1,
                        }}
                      >
                        <T
                          style={{
                            color: '#fff',
                            textAlign: 'left',
                            fontSize: 17,
                            fontWeight: '500',
                            lineHeight: 20.4,
                          }}
                        >
                          {othN}
                        </T>
                        {othPicked ? (
                          <T
                            style={{
                              marginTop: 2,
                              color: '#B0B0B0',
                              textAlign: 'left',
                              fontSize: 13,
                            }}
                          >
                            Tap to change
                          </T>
                        ) : null}
                      </Box>
                      <Box
                        quiet
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: '50%',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: r_oth,
                          border: rb_oth,
                          transition: 'background .18s',
                          flexDirection: 'row',
                        }}
                      >
                        {on_oth ? (
                          <Icon
                            name="check"
                            size={14}
                            color="#000"
                            weight={3}
                            style={{
                              animation: 'pop3 .4s ease-out',
                            }}
                          />
                        ) : null}
                      </Box>
                    </Tap>
                  </Box>
                </>
              ) : null}
              {busy ? (
                <Box
                  live
                  style={{
                    marginTop: 2,
                    animation: 'rise2 .4s ease-out',
                  }}
                >
                  <T
                    heading
                    style={{
                      color: '#fff',
                      textAlign: 'center',
                      fontSize: 32,
                      lineHeight: 35.2,
                      fontWeight: '600',
                      letterSpacing: -0.45,
                    }}
                  >
                    {head}
                  </T>
                  <T
                    style={{
                      marginTop: 10,
                      marginHorizontal: 12,
                      color: '#D0D0D0',
                      textAlign: 'center',
                      fontSize: 17,
                      lineHeight: 24.7,
                    }}
                  >
                    {note}
                  </T>
                  {waiting ? (
                    <Box
                      label="Payment steps"
                      style={{
                        marginTop: 22,
                        marginHorizontal: 'auto',
                        width: 'max-content',
                        gap: 12,
                      }}
                    >
                      {steps.map((p: Sample, i: Sample) => (
                        <Box
                          key={i}
                          style={{
                            alignItems: 'center',
                            gap: 12,
                            transition: 'color .3s',
                            flexDirection: 'row',
                          }}
                        >
                          <Box
                            quiet
                            style={{
                              width: 24,
                              height: 24,
                            }}
                          >
                            {p.done ? (
                              <Box
                                style={{
                                  position: 'absolute',
                                  inset: 0,
                                  borderRadius: '50%',
                                  backgroundColor: '#FF4400',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  animation: 'pop3 .5s ease-out',
                                  flexDirection: 'row',
                                }}
                              >
                                <Icon name="check" size={14} color="#000" weight={3} />
                              </Box>
                            ) : null}
                            {p.now ? (
                              <Box
                                style={{
                                  position: 'absolute',
                                  inset: 2,
                                  borderRadius: '50%',
                                  borderWidth: 2.5,
                                  borderColor: 'rgba(255,255,255,.2)',
                                  borderTopColor: '#FF4400',
                                  animation: 'spin .8s linear infinite',
                                }}
                              />
                            ) : null}
                            {p.later ? (
                              <Box
                                style={{
                                  position: 'absolute',
                                  inset: 7,
                                  borderRadius: '50%',
                                  backgroundColor: 'rgba(255,255,255,.22)',
                                }}
                              />
                            ) : null}
                          </Box>
                          <T
                            style={{
                              color: p.c,
                              textAlign: 'left',
                              fontSize: 16,
                              fontWeight: '500',
                              flexShrink: 1,
                            }}
                          >
                            {p.n}
                          </T>
                        </Box>
                      ))}
                    </Box>
                  ) : null}
                </Box>
              ) : null}
            </Box>
          </Box>
        </Scroll>
        <Box
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            paddingTop: 34,
            paddingHorizontal: 16,
            paddingBottom: safeBottom(34),
            background: 'linear-gradient(180deg,rgba(0,0,0,0),rgba(0,0,0,.75) 36%,#000 66%)',
            pointerEvents: 'box-none',
          }}
        >
          {idle ? (
            <Tap
              onPress={payNow}
              style={{
                pointerEvents: 'auto',
                width: '100%',
                height: 64,
                borderRadius: 32,
                backgroundColor: '#FF6B3F',
                boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 26,
                flexDirection: 'row',
              }}
            >
              <T
                style={{
                  flexShrink: 1,
                  color: '#fff',
                  fontSize: 19,
                  fontWeight: '700',
                  letterSpacing: -0.15,
                }}
              >
                {payWith}
              </T>
              <Box
                style={{
                  flexShrink: 1,
                }}
              >
                <Box
                  style={{
                    flexDirection: 'row',
                    alignSelf: 'flex-start',
                  }}
                >
                  <Num
                    value={total}
                    style={{
                      color: '#fff',
                      fontSize: 19,
                      fontWeight: '700',
                      letterSpacing: -0.15,
                      fontVariant: ['tabular-nums'],
                    }}
                  />
                </Box>
              </Box>
            </Tap>
          ) : null}
          {waiting ? (
            <Tap
              onPress={cancel}
              style={{
                pointerEvents: 'auto',
                width: '100%',
                height: 64,
                borderRadius: 32,
                backgroundColor: '#262626',
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <T
                style={{
                  color: '#fff',
                  fontSize: 18,
                  fontWeight: '600',
                }}
              >
                Cancel payment
              </T>
            </Tap>
          ) : null}
          {paid ? (
            <Tap
              onPress={finish}
              style={{
                pointerEvents: 'auto',
                width: '100%',
                height: 64,
                borderRadius: 32,
                backgroundColor: '#FF6B3F',
                boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                alignItems: 'center',
                paddingHorizontal: 26,
                justifyContent: 'center',
                flexDirection: 'row',
              }}
            >
              <T
                style={{
                  color: '#fff',
                  fontSize: 19,
                  fontWeight: '700',
                  letterSpacing: -0.15,
                }}
              >
                See your ticket
              </T>
            </Tap>
          ) : null}
        </Box>
        {toastOn ? (
          <Box
            role="status"
            live
            style={{
              position: 'absolute',
              left: 16,
              right: 16,
              top: safeTop(54),
              zIndex: 25,
              alignItems: 'center',
              gap: 12,
              paddingVertical: 12,
              paddingHorizontal: 16,
              borderRadius: 18,
              backgroundColor: '#1F1F1F',
              boxShadow: '0 12px 30px rgba(0,0,0,.5),0 0 0 1px rgba(255,255,255,.08)',
              animation: 'toast3 .45s cubic-bezier(.2,.9,.25,1.2)',
              flexDirection: 'row',
            }}
          >
            <Box
              quiet
              style={{
                width: 28,
                height: 28,
                borderRadius: '50%',
                backgroundColor: '#FF4400',
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row',
              }}
            >
              <Icon name={toastBad ? 'close' : 'check'} size={16} color="#000" weight={3} />
            </Box>
            <Box
              style={{
                flex: 1,
              }}
            >
              <T
                style={{
                  color: '#fff',
                  fontSize: 16,
                  fontWeight: '600',
                  lineHeight: 20,
                }}
              >
                {toastT}
              </T>
              <T
                style={{
                  marginTop: 2,
                  color: '#C8C8C8',
                  fontSize: 14,
                }}
              >
                {toastS}
              </T>
            </Box>
          </Box>
        ) : null}
        {sheet ? (
          <Box
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 30,
            }}
          >
            <Shade
              onPress={shutOther}
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                backgroundColor: 'rgba(0,0,0,.6)',
                animation: 'fade2 .25s ease-out',
                justifyContent: 'center',
                alignItems: 'center',
              }}
            />
            <Box
              label="Other ways to pay"
              role="dialog"
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: '#1A1A1A',
                borderTopLeftRadius: 28,
                borderTopRightRadius: 28,
                paddingTop: 10,
                paddingHorizontal: 16,
                paddingBottom: safeBottom(34),
                animation: 'sheet2 .35s cubic-bezier(.2,.8,.2,1)',
              }}
            >
              <Box
                quiet
                style={{
                  width: 40,
                  height: 5,
                  borderRadius: 3,
                  backgroundColor: '#4A4A4A',
                  marginHorizontal: 'auto',
                  marginBottom: 14,
                }}
              />
              <T
                heading
                style={{
                  marginHorizontal: 4,
                  marginBottom: 6,
                  color: '#fff',
                  fontSize: 20,
                  fontWeight: '600',
                  letterSpacing: -0.24,
                }}
              >
                Other ways to pay
              </T>
              <Tap
                onPress={pickUpi}
                style={{
                  width: '100%',
                  minHeight: 64,
                  alignItems: 'center',
                  gap: 12,
                  paddingVertical: 10,
                  paddingHorizontal: 4,
                  flexDirection: 'row',
                }}
              >
                <Box
                  style={{
                    flex: 1,
                  }}
                >
                  <T
                    style={{
                      color: '#fff',
                      textAlign: 'left',
                      fontSize: 17,
                      fontWeight: '500',
                    }}
                  >
                    UPI ID
                  </T>
                  <T
                    style={{
                      marginTop: 3,
                      color: '#B0B0B0',
                      textAlign: 'left',
                      fontSize: 14,
                    }}
                  >
                    Any UPI app, like name@okaxis
                  </T>
                </Box>
                <Icon name="forward" size={18} color="#B0B0B0" weight={2.2} />
              </Tap>
              <Tap
                onPress={pickCard}
                style={{
                  borderTopWidth: 1,
                  borderTopColor: 'rgba(255,255,255,.08)',
                  width: '100%',
                  minHeight: 64,
                  alignItems: 'center',
                  gap: 12,
                  paddingVertical: 10,
                  paddingHorizontal: 4,
                  flexDirection: 'row',
                }}
              >
                <Box
                  style={{
                    flex: 1,
                  }}
                >
                  <T
                    style={{
                      color: '#fff',
                      textAlign: 'left',
                      fontSize: 17,
                      fontWeight: '500',
                    }}
                  >
                    Card or bank
                  </T>
                  <T
                    style={{
                      marginTop: 3,
                      color: '#B0B0B0',
                      textAlign: 'left',
                      fontSize: 14,
                    }}
                  >
                    Debit card, credit card or net banking
                  </T>
                </Box>
                <Icon name="forward" size={18} color="#B0B0B0" weight={2.2} />
              </Tap>
            </Box>
          </Box>
        ) : null}
        {typing ? (
          <Layer onBack={reset} style={{ animation: 'page .32s cubic-bezier(.2,.8,.2,1)' }}>
            <Payment
              ev={evo}
              total={total}
              start={start}
              back={reset}
              paid={send}
              fail={cancel}
              wait={noAnswer}
            />
          </Layer>
        ) : null}
        {failed ? (
          <Layer onBack={reset} style={{ animation: 'page .32s cubic-bezier(.2,.8,.2,1)' }}>
            <PayFailed ev={evo} total={total} what={what} retry={retry} other={reset} />
          </Layer>
        ) : null}
        {checking ? (
          <Layer style={{ animation: 'page .32s cubic-bezier(.2,.8,.2,1)' }}>
            <PayCheck ev={evo} what={what} found={found} />
          </Layer>
        ) : null}
        {finished ? (
          <Layer style={{ animation: 'page .32s cubic-bezier(.2,.8,.2,1)' }}>
            <Going order={order} />
          </Layer>
        ) : null}
      </Page>
    );
  }
}
