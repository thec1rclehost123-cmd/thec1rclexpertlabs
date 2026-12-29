import { default as Svg, Circle, Text as SvgText, Path } from 'react-native-svg';

import { Invoice } from '@/screens/Invoice';
import { RefundAsk } from '@/screens/RefundAsk';
import { RefundStatus } from '@/screens/RefundStatus';
import { Screen } from '@/screens/Screen';
import { SendPass } from '@/screens/SendPass';
import {
  Box,
  Icon,
  Img,
  Layer,
  Page,
  Scroll,
  Shade,
  T,
  Tap,
  Toast,
  lettering,
  safeBottom,
  safeTop,
  systemFont,
  vh,
  BrightScreen,
  copyText,
  openLink,
} from '@/ui';

import type { Sample } from '@/data/demo';

/** 4 Your order */
export class Pass extends Screen {
  renderVals() {
    const v: Sample = this._rvF() || {};
    Object.assign(v, this.toastVals());
    v.fx0 = () => {
      openLink('https://m.uber.com/');
      this.toast('Opening Uber, drop-off set to the venue');
    };
    v.fx1 = () => {
      openLink('https://book.olacabs.com/');
      this.toast('Opening Ola, drop-off set to the venue');
    };
    v.fx2 = () => {
      openLink(
        'https://www.google.com/maps/dir/?api=1&destination=The+Basement+Koregaon+Park+Pune',
      );
      this.toast('Opening Google Maps');
    };
    v.fx3 = () => this.toast('Added to Apple Wallet');
    v.fx4 = () => this.toast('Added to your calendar');
    v.fx5 = () => this.toast('The group chat opens on the day of the night');
    return v;
  }
  _rvF() {
    const v: Sample = this._rv() || {};
    v.E = this.evOf(this.props.order?.ev);
    const L = v.E.lamp;
    const d = (k: Sample) => {
      const n = parseInt(v.E.col.slice(1), 16);
      const f = (y: Sample) =>
        Math.round(y * k)
          .toString(16)
          .padStart(2, '0');
      return '#' + f(n >> 16) + f((n >> 8) & 255) + f(n & 255);
    };
    v.E.pbg = L ? '#5A0715' : d(0.6);
    v.E.pcard = L ? '#42040F' : d(0.42);
    v.E.pdeep = L ? '#2A0209' : d(0.25);
    return v;
  }
  override state: Sample = {
    qr: false,
    pass: null,
    move: 'none',
    mode: '',
    sent: null,
    off: null,
    resume: null,
    ride: false,
    copied: false,
    asked: 0,
    fine: false,
  };
  _rv() {
    const p: Sample = this.props;
    const S = this.state;
    const sent = S.sent || p.sent || {};
    const off = S.off || p.off || {};
    const changed = Object.keys(sent).concat(Object.keys(off)).map(Number);
    const pass = S.pass || changed[0] || 1;
    const dead = !!off[pass];
    const qr = S.qr && !dead;
    const move = S.move;
    const go =
      (mode: Sample, x: Sample = {}) =>
      () =>
        this.setState({
          mode,
          ...x,
        });
    const o = this.props.order || {
      passes: ['General entry', 'General entry'],
      lines: [
        {
          n: '2 General entry',
          p: '\u20B91,798',
        },
        {
          n: 'Fees and GST',
          p: '\u20B9106',
        },
      ],
      total: '\u20B91,904',
    };
    const n = o.passes.length;
    const odd = pass % 2 === 1;
    return {
      order: o,
      hasCode: !!o.code,
      codeLine: o.code ? 'Booked with code ' + o.code : '',
      sent,
      off,
      offline: !!p.offline,
      viewing: !S.mode,
      live: o.passes.some((_: Sample, k: Sample) => !sent[k + 1] && !off[k + 1]),
      ride: S.ride && !S.mode,
      openRide: () =>
        this.setState({
          ride: true,
          copied: false,
        }),
      shutRide: () =>
        this.setState({
          ride: false,
        }),
      copyRapido: () => {
        const at = this.evOf(p.order?.ev);
        copyText(`${at.venue}, ${at.area}, Pune`);
        this.setState({
          copied: true,
        });
      },
      rapidoNote: S.copied
        ? 'Address copied. Opening Rapido…'
        : 'Copies the address, then opens Rapido',
      mSend: S.mode === 'send',
      mCancel: S.mode === 'cancel',
      mInvoice: S.mode === 'invoice',
      mRefund: S.mode === 'refund',
      resume: S.resume,
      shut: go(''),
      openSend: go('send', {
        resume: null,
      }),
      openCancel: go('cancel'),
      openInvoice: go('invoice'),
      openRefund: go('refund'),
      sentDone: (x: Sample) =>
        this.setState({
          mode: '',
          sent: x,
          pass: null,
          qr: false,
        }),
      askedFor: (asked: number) => {
        this.setState({ mode: 'refund', asked });
      },
      asked: S.asked,
      later: p.news === 'postponed',
      news: S.fine
        ? null
        : p.news === 'time'
          ? {
              t: 'The start time has changed',
              p: `It now starts at 11 PM, not ${this.evOf(o.ev).time}. The place and your passes stay the same.`,
            }
          : p.news === 'postponed' && !S.asked
            ? {
                t: 'This night is postponed',
                p: 'Keep your passes. We’ll show the new date here as soon as the host sets it.',
              }
            : null,
      isFine: () => {
        this.setState({ fine: true });
        this.toast('Thanks. See you at 11 PM');
      },
      outs: Object.keys(sent).map((k) => ({
        t: sent[k] === 'a link' ? 'Take back the link' : 'Take back ' + sent[k] + '’s pass',
        go: go('send', {
          resume: +k,
        }),
      })),
      dead,
      art: dead ? 'grayscale(1) brightness(.6)' : sent[pass] ? 'brightness(.62)' : 'none',
      alone: !this.props.going,
      inside: !!this.props.going,
      going: this.props.going,
      lines: o.lines,
      total: o.total,
      label: n === 1 ? 'Your pass' : 'Pass ' + pass + ' of ' + n,
      kind: dead
        ? 'Cancelled'
        : sent[pass] === 'a link'
          ? 'Sent by link'
          : sent[pass]
            ? 'Sent to ' + sent[pass]
            : o.passes[pass - 1],
      holder:
        (sent[pass] && sent[pass] !== 'a link' ? sent[pass] : pass === 1 ? 'Aayush' : 'Guest') +
        (n === 1 ? '' : ', pass ' + pass + ' of ' + n),
      poster1: !qr && odd,
      poster2: !qr && !odd,
      qr1: qr && odd,
      qr2: qr && !odd,
      showQr: qr,
      showPoster: !qr && !dead,
      turn: move,
      left: pass === 1 ? 0.35 : 1,
      right: pass === n ? 0.35 : 1,
      leftOff: pass === 1 ? 'true' : 'false',
      rightOff: pass === n ? 'true' : 'false',
      prev: () => {
        if (pass > 1)
          this.setState({
            pass: pass - 1,
            move: 'fromleft',
          });
      },
      next: () => {
        if (pass < n)
          this.setState({
            pass: pass + 1,
            move: 'fromright',
          });
      },
      flip: () =>
        this.setState({
          qr: !qr,
          move: 'turn',
        }),
    };
  }
  override render() {
    const {
      E,
      alone,
      art,
      codeLine,
      copyRapido,
      dead,
      flip,
      fx0,
      fx1,
      fx2,
      fx3,
      fx4,
      fx5,
      going,
      hasCode,
      holder,
      inside,
      kind,
      label,
      left,
      leftOff,
      live,
      mCancel,
      mInvoice,
      mRefund,
      mSend,
      next,
      off,
      askedFor,
      asked,
      later,
      news,
      isFine,
      offline,
      openCancel,
      openInvoice,
      openRefund,
      openRide,
      openSend,
      order,
      outs,
      poster1,
      poster2,
      prev,
      qr1,
      qr2,
      rapidoNote,
      resume,
      ride,
      right,
      rightOff,
      sent,
      sentDone,
      showPoster,
      showQr,
      shut,
      shutRide,
      toastKey,
      toastOn,
      toastT,
      turn,
      viewing,
    }: Sample = {
      ...this.props,
      ...this.renderVals(),
    };
    return (
      <Page background={E.pbg}>
        {ride ? (
          <Box
            style={{
              top: 0,
              height: 0,
              zIndex: 50,
            }}
          >
            <Box
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: '100%',
                height: vh(100),
              }}
            >
              <Shade
                onPress={shutRide}
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  backgroundColor: 'rgba(0,0,0,.62)',
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              />
              <Box
                label="Get a ride"
                role="dialog"
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: 0,
                  backgroundColor: '#141414',
                  borderTopLeftRadius: 28,
                  borderTopRightRadius: 28,
                  paddingTop: 10,
                  paddingHorizontal: 16,
                  paddingBottom: safeBottom(34),
                  animation: 'sheet2 .32s cubic-bezier(.2,.8,.2,1)',
                }}
              >
                <Box
                  quiet
                  style={{
                    width: 40,
                    height: 5,
                    borderRadius: 3,
                    backgroundColor: 'rgba(255,255,255,.3)',
                    marginHorizontal: 'auto',
                    marginBottom: 16,
                  }}
                />
                <T
                  heading
                  style={{
                    marginHorizontal: 4,
                    color: '#fff',
                    fontSize: 24,
                    lineHeight: 26.4,
                    fontWeight: '600',
                    letterSpacing: -0.29,
                  }}
                >
                  Get a ride
                </T>
                <T
                  style={{
                    marginTop: 6,
                    marginHorizontal: 4,
                    marginBottom: 12,
                    color: 'rgba(255,255,255,.72)',
                    fontSize: 15,
                  }}
                >
                  To {E.venue}
                </T>
                <Tap
                  onPress={fx0}
                  style={{
                    width: '100%',
                    minHeight: 64,
                    alignItems: 'center',
                    gap: 14,
                    paddingVertical: 8,
                    paddingHorizontal: 4,
                    flexDirection: 'row',
                  }}
                >
                  <Svg width={40} height={40} viewBox="0 0 40 40" color="#fff">
                    <Circle cx={20} cy={20} r={19.5} fill="#000" stroke="rgba(255,255,255,.3)" />
                    <SvgText
                      x={20}
                      y={24.2}
                      textAnchor="middle"
                      fontSize={12}
                      fontWeight={600}
                      fill="#fff"
                      fontFamily={systemFont}
                    >
                      Uber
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
                      }}
                    >
                      Uber
                    </T>
                    <T
                      style={{
                        marginTop: 2,
                        color: 'rgba(255,255,255,.66)',
                        textAlign: 'left',
                        fontSize: 14,
                      }}
                    >
                      Drop-off already set to the venue
                    </T>
                  </Box>
                  <Icon name="forward" size={18} weight={2.2} />
                </Tap>
                <Tap
                  onPress={fx1}
                  style={{
                    width: '100%',
                    minHeight: 64,
                    alignItems: 'center',
                    gap: 14,
                    paddingVertical: 8,
                    paddingHorizontal: 4,
                    flexDirection: 'row',
                  }}
                >
                  <Svg width={40} height={40} viewBox="0 0 40 40" color="#fff">
                    <Circle cx={20} cy={20} r={20} fill="#fff" />
                    <SvgText
                      x={20}
                      y={24.4}
                      textAnchor="middle"
                      fontSize={13}
                      fontWeight={700}
                      fill="#000"
                      fontFamily={systemFont}
                    >
                      Ola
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
                      }}
                    >
                      Ola
                    </T>
                    <T
                      style={{
                        marginTop: 2,
                        color: 'rgba(255,255,255,.66)',
                        textAlign: 'left',
                        fontSize: 14,
                      }}
                    >
                      Drop-off already set to the venue
                    </T>
                  </Box>
                  <Icon name="forward" size={18} weight={2.2} />
                </Tap>
                <Tap
                  onPress={copyRapido}
                  style={{
                    width: '100%',
                    minHeight: 64,
                    alignItems: 'center',
                    gap: 14,
                    paddingVertical: 8,
                    paddingHorizontal: 4,
                    flexDirection: 'row',
                  }}
                >
                  <Svg width={40} height={40} viewBox="0 0 40 40" color="#fff">
                    <Circle cx={20} cy={20} r={20} fill="#F9C933" />
                    <SvgText
                      x={20}
                      y={25.6}
                      textAnchor="middle"
                      fontSize={17}
                      fontWeight={700}
                      fill="#000"
                      fontFamily={systemFont}
                    >
                      R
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
                      }}
                    >
                      Rapido
                    </T>
                    <T
                      style={{
                        marginTop: 2,
                        color: 'rgba(255,255,255,.66)',
                        textAlign: 'left',
                        fontSize: 14,
                      }}
                    >
                      {rapidoNote}
                    </T>
                  </Box>
                  <Icon name="forward" size={18} weight={2.2} />
                </Tap>
                <Tap
                  onPress={fx2}
                  style={{
                    width: '100%',
                    minHeight: 64,
                    alignItems: 'center',
                    gap: 14,
                    paddingVertical: 8,
                    paddingHorizontal: 4,
                    flexDirection: 'row',
                  }}
                >
                  <Svg width={40} height={40} viewBox="0 0 40 40" color="#fff">
                    <Circle cx={20} cy={20} r={20} fill="#fff" />
                    <Path d="M20 30s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z" fill="#EA4335" />
                    <Circle cx={20} cy={19} r={2.6} fill="#fff" />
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
                      }}
                    >
                      Google Maps
                    </T>
                    <T
                      style={{
                        marginTop: 2,
                        color: 'rgba(255,255,255,.66)',
                        textAlign: 'left',
                        fontSize: 14,
                      }}
                    >
                      Directions to the venue
                    </T>
                  </Box>
                  <Icon name="forward" size={18} weight={2.2} />
                </Tap>
                <Tap
                  onPress={shutRide}
                  style={{
                    width: '100%',
                    height: 52,
                    marginTop: 12,
                    borderRadius: 26,
                    backgroundColor: '#262626',
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <T
                    style={{
                      color: '#fff',
                      fontSize: 17,
                      fontWeight: '600',
                    }}
                  >
                    Close
                  </T>
                </Tap>
              </Box>
            </Box>
          </Box>
        ) : null}
        {viewing ? (
          <Scroll
            style={{
              position: 'absolute',
              inset: 0,
            }}
            inside={{
              paddingBottom: 44,
            }}
          >
            <Box
              style={{
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingTop: safeTop(54),
                paddingHorizontal: 16,
                flexDirection: 'row',
              }}
            >
              <Tap
                to="Tickets"
                back
                style={{
                  height: 44,
                  alignItems: 'center',
                  flexDirection: 'row',
                  flexShrink: 1,
                }}
              >
                <T
                  style={{
                    color: 'rgba(255,255,255,.78)',
                    fontSize: 17,
                    flexShrink: 1,
                  }}
                >
                  Back
                </T>
              </Tap>
              <T
                heading
                style={{
                  flexShrink: 1,
                  color: '#fff',
                  fontSize: 18,
                  fontWeight: '600',
                }}
              >
                Your order
              </T>
              <Tap
                to="Tickets"
                style={{
                  height: 44,
                  alignItems: 'center',
                  flexDirection: 'row',
                  flexShrink: 1,
                }}
              >
                <T
                  style={{
                    color: '#fff',
                    fontSize: 17,
                    fontWeight: '600',
                    flexShrink: 1,
                  }}
                >
                  Done
                </T>
              </Tap>
            </Box>
            {offline ? (
              <Box
                role="status"
                style={{
                  marginTop: 14,
                  marginHorizontal: 16,
                  minHeight: 44,
                  paddingVertical: 10,
                  paddingHorizontal: 16,
                  borderRadius: 22,
                  backgroundColor: 'rgba(0,0,0,.4)',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                  flexDirection: 'row',
                }}
              >
                <Icon name="offline" size={18} weight={2} />
                <T
                  style={{
                    color: '#fff',
                    fontSize: 15,
                    fontWeight: '500',
                    lineHeight: 19.5,
                    flexShrink: 1,
                  }}
                >
                  You’re offline. Your passes still work.
                </T>
              </Box>
            ) : null}
            {news ? (
              <Box
                live
                style={{
                  marginTop: 14,
                  marginHorizontal: 16,
                  paddingVertical: 18,
                  paddingHorizontal: 20,
                  borderRadius: 22,
                  backgroundColor: 'rgba(0,0,0,.42)',
                }}
              >
                <T
                  heading
                  style={{ color: '#fff', fontSize: 20, lineHeight: 24, fontWeight: '600' }}
                >
                  {news.t}
                </T>
                <T
                  style={{
                    marginTop: 6,
                    marginBottom: 14,
                    color: '#F0E8E5',
                    fontSize: 16,
                    lineHeight: 23.2,
                  }}
                >
                  {news.p}
                </T>
                <Box style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {later ? null : (
                    <Tap
                      onPress={isFine}
                      style={{
                        minHeight: 44,
                        paddingHorizontal: 18,
                        borderRadius: 22,
                        justifyContent: 'center',
                        backgroundColor: '#fff',
                      }}
                    >
                      <T style={{ color: '#000', fontSize: 16, fontWeight: '600' }}>That works</T>
                    </Tap>
                  )}
                  <Tap
                    onPress={openCancel}
                    style={{
                      minHeight: 44,
                      paddingHorizontal: 18,
                      borderRadius: 22,
                      justifyContent: 'center',
                      backgroundColor: 'rgba(255,255,255,.14)',
                    }}
                  >
                    <T style={{ color: '#fff', fontSize: 16, fontWeight: '600' }}>
                      Ask for a refund
                    </T>
                  </Tap>
                </Box>
              </Box>
            ) : null}
            <Box
              style={{
                alignItems: 'center',
                gap: 22,
                marginTop: 20,
              }}
            >
              {poster1 ? (
                <Box
                  style={{
                    width: 310,
                    height: 380,
                    borderRadius: 26,
                    overflow: 'hidden',
                    filter: art,
                    animation: `${turn} .36s cubic-bezier(.2,.8,.2,1)`,
                  }}
                >
                  <Img
                    src={E.img}
                    at="50% 0%"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                    }}
                  />
                  {E.lamp ? (
                    <T
                      quiet
                      oneLine
                      style={{
                        position: 'absolute',
                        left: 0,
                        right: 0,
                        top: 106,
                        transform: 'scaleY(1.12)',
                        transformOrigin: '50% 0',
                        color: '#FFE3DB',
                        fontFamily: 'SixCaps',
                        fontSize: 162,
                        lineHeight: 162,
                        textAlign: 'center',
                        textShadow: '0 0 24px rgba(255,60,60,.8)',
                      }}
                    >
                      RED LAMP
                    </T>
                  ) : null}
                  {E.ttl ? (
                    <T
                      style={{
                        position: 'absolute',
                        left: 0,
                        top: 106,
                        width: 390,
                        transform: 'scale(0.795)',
                        transformOrigin: '0 0',
                        color: '#fff',
                        fontWeight: '400',
                        textAlign: 'center',
                        ...lettering(E.tf),
                      }}
                    >
                      {E.ttl}
                    </T>
                  ) : null}
                  <Box
                    style={{
                      position: 'absolute',
                      right: 0,
                      bottom: 0,
                      left: 0,
                      height: 150,
                      background: `linear-gradient(180deg,rgba(40,2,10,0),${E.pdeep})`,
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      left: 24,
                      right: 24,
                      bottom: 20,
                      justifyContent: 'space-between',
                      flexDirection: 'row',
                    }}
                  >
                    <T
                      style={{
                        flexShrink: 1,
                        color: '#fff',
                        fontSize: 15,
                        lineHeight: 21,
                        fontWeight: '600',
                      }}
                    >
                      {E.date}
                      {'\n'}
                      {E.time}
                    </T>
                    <T
                      style={{
                        flexShrink: 1,
                        color: '#fff',
                        fontSize: 15,
                        lineHeight: 21,
                        fontWeight: '600',
                        textAlign: 'right',
                      }}
                    >
                      {label}
                      {'\n'}
                      {kind}
                    </T>
                  </Box>
                  <Box
                    style={{
                      position: 'absolute',
                      left: -11,
                      top: 282,
                      width: 22,
                      height: 22,
                      borderRadius: '50%',
                      background: E.pbg,
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      right: -11,
                      top: 282,
                      width: 22,
                      height: 22,
                      borderRadius: '50%',
                      background: E.pbg,
                    }}
                  />
                </Box>
              ) : null}
              {poster2 ? (
                <Box
                  style={{
                    width: 310,
                    height: 380,
                    borderRadius: 26,
                    overflow: 'hidden',
                    filter: art,
                    animation: `${turn} .36s cubic-bezier(.2,.8,.2,1)`,
                  }}
                >
                  <Img
                    src={E.img}
                    at="50% 0%"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                    }}
                  />
                  {E.lamp ? (
                    <T
                      quiet
                      oneLine
                      style={{
                        position: 'absolute',
                        left: 0,
                        right: 0,
                        top: 106,
                        transform: 'scaleY(1.12)',
                        transformOrigin: '50% 0',
                        color: '#FFE3DB',
                        fontFamily: 'SixCaps',
                        fontSize: 162,
                        lineHeight: 162,
                        textAlign: 'center',
                        textShadow: '0 0 24px rgba(255,60,60,.8)',
                      }}
                    >
                      RED LAMP
                    </T>
                  ) : null}
                  {E.ttl ? (
                    <T
                      style={{
                        position: 'absolute',
                        left: 0,
                        top: 106,
                        width: 390,
                        transform: 'scale(0.795)',
                        transformOrigin: '0 0',
                        color: '#fff',
                        fontWeight: '400',
                        textAlign: 'center',
                        ...lettering(E.tf),
                      }}
                    >
                      {E.ttl}
                    </T>
                  ) : null}
                  <Box
                    style={{
                      position: 'absolute',
                      right: 0,
                      bottom: 0,
                      left: 0,
                      height: 150,
                      background: `linear-gradient(180deg,rgba(40,2,10,0),${E.pdeep})`,
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      left: 24,
                      right: 24,
                      bottom: 20,
                      justifyContent: 'space-between',
                      flexDirection: 'row',
                    }}
                  >
                    <T
                      style={{
                        flexShrink: 1,
                        color: '#fff',
                        fontSize: 15,
                        lineHeight: 21,
                        fontWeight: '600',
                      }}
                    >
                      {E.date}
                      {'\n'}
                      {E.time}
                    </T>
                    <T
                      style={{
                        flexShrink: 1,
                        color: '#fff',
                        fontSize: 15,
                        lineHeight: 21,
                        fontWeight: '600',
                        textAlign: 'right',
                      }}
                    >
                      {label}
                      {'\n'}
                      {kind}
                    </T>
                  </Box>
                  <Box
                    style={{
                      position: 'absolute',
                      left: -11,
                      top: 282,
                      width: 22,
                      height: 22,
                      borderRadius: '50%',
                      background: E.pbg,
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      right: -11,
                      top: 282,
                      width: 22,
                      height: 22,
                      borderRadius: '50%',
                      background: E.pbg,
                    }}
                  />
                </Box>
              ) : null}
              {qr1 || qr2 ? <BrightScreen /> : null}
              {qr1 ? (
                <Box
                  style={{
                    width: 310,
                    height: 380,
                    borderRadius: 26,
                    backgroundColor: '#fff',
                    paddingVertical: 22,
                    paddingHorizontal: 20,
                    animation: `${turn} .36s cubic-bezier(.2,.8,.2,1)`,
                  }}
                >
                  <Img
                    src="img/qr-1.svg"
                    label="Entry QR code for pass 1"
                    fit="fill"
                    style={{
                      width: 270,
                      height: 270,
                    }}
                  />
                  <T
                    style={{
                      marginTop: 10,
                      color: '#000',
                      textAlign: 'center',
                      fontSize: 19,
                      fontWeight: '600',
                      letterSpacing: -0.15,
                    }}
                  >
                    {holder}
                  </T>
                  <T
                    style={{
                      marginTop: 4,
                      color: '#000',
                      textAlign: 'center',
                      fontSize: 14,
                    }}
                  >
                    Works without signal
                  </T>
                </Box>
              ) : null}
              {qr2 ? (
                <Box
                  style={{
                    width: 310,
                    height: 380,
                    borderRadius: 26,
                    backgroundColor: '#fff',
                    paddingVertical: 22,
                    paddingHorizontal: 20,
                    animation: `${turn} .36s cubic-bezier(.2,.8,.2,1)`,
                  }}
                >
                  <Img
                    src="img/qr-2.svg"
                    label="Entry QR code for pass 2"
                    fit="fill"
                    style={{
                      width: 270,
                      height: 270,
                    }}
                  />
                  <T
                    style={{
                      marginTop: 10,
                      color: '#000',
                      textAlign: 'center',
                      fontSize: 19,
                      fontWeight: '600',
                      letterSpacing: -0.15,
                    }}
                  >
                    {holder}
                  </T>
                  <T
                    style={{
                      marginTop: 4,
                      color: '#000',
                      textAlign: 'center',
                      fontSize: 14,
                    }}
                  >
                    Works without signal
                  </T>
                </Box>
              ) : null}
              <Box
                style={{
                  alignItems: 'center',
                  gap: 14,
                  flexDirection: 'row',
                }}
              >
                <Tap
                  label="Previous pass"
                  onPress={prev}
                  disabled={leftOff === 'true'}
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 26,
                    background: E.pcard,
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: left,
                    flexDirection: 'row',
                  }}
                >
                  <Icon name="back" size={24} weight={2} />
                </Tap>
                {showPoster ? (
                  <Tap
                    onPress={flip}
                    style={{
                      height: 52,
                      width: 204,
                      justifyContent: 'center',
                      borderRadius: 26,
                      backgroundColor: '#FF6B3F',
                      boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                      alignItems: 'center',
                      gap: 10,
                      flexDirection: 'row',
                    }}
                  >
                    <Icon name="scan" size={20} />
                    <T
                      style={{
                        color: '#fff',
                        fontSize: 17,
                        fontWeight: '600',
                        flexShrink: 1,
                      }}
                    >
                      Show QR code
                    </T>
                  </Tap>
                ) : null}
                {dead ? (
                  <Tap
                    onPress={openRefund}
                    style={{
                      height: 52,
                      width: 204,
                      justifyContent: 'center',
                      borderRadius: 26,
                      backgroundColor: '#FF6B3F',
                      boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                      alignItems: 'center',
                      gap: 10,
                      flexDirection: 'row',
                    }}
                  >
                    <T
                      style={{
                        color: '#fff',
                        fontSize: 17,
                        fontWeight: '600',
                      }}
                    >
                      See your refund
                    </T>
                  </Tap>
                ) : null}
                {showQr ? (
                  <Tap
                    onPress={flip}
                    style={{
                      height: 52,
                      width: 204,
                      justifyContent: 'center',
                      borderRadius: 26,
                      backgroundColor: '#FF6B3F',
                      boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                      alignItems: 'center',
                      gap: 10,
                      flexDirection: 'row',
                    }}
                  >
                    <Icon name="scan" size={20} />
                    <T
                      style={{
                        color: '#fff',
                        fontSize: 17,
                        fontWeight: '600',
                        flexShrink: 1,
                      }}
                    >
                      Show poster
                    </T>
                  </Tap>
                ) : null}
                <Tap
                  label="Next pass"
                  onPress={next}
                  disabled={rightOff === 'true'}
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 26,
                    background: E.pcard,
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: right,
                    flexDirection: 'row',
                  }}
                >
                  <Icon name="forward" size={24} weight={2} />
                </Tap>
              </Box>
            </Box>
            <Box
              style={{
                marginTop: 30,
                marginHorizontal: 16,
                background: E.pcard,
                borderRadius: 24,
                paddingVertical: 8,
              }}
            >
              {live ? (
                <Tap
                  onPress={openSend}
                  style={{
                    width: '100%',
                    height: 54,
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingHorizontal: 18,
                    flexDirection: 'row',
                  }}
                >
                  <T
                    style={{
                      color: '#fff',
                      fontSize: 17,
                      fontWeight: '500',
                      flexShrink: 1,
                    }}
                  >
                    Send a pass to a friend
                  </T>
                  <Icon name="exit" size={22} />
                </Tap>
              ) : null}
              {outs.map((u: Sample, i: Sample) => (
                <Tap
                  key={i}
                  onPress={u.go}
                  style={{
                    width: '100%',
                    height: 54,
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingHorizontal: 18,
                    flexDirection: 'row',
                  }}
                >
                  <T
                    style={{
                      color: '#fff',
                      fontSize: 17,
                      fontWeight: '500',
                      flexShrink: 1,
                    }}
                  >
                    {u.t}
                  </T>
                  <Icon name="undo" size={22} />
                </Tap>
              ))}
              <Tap
                onPress={openRide}
                style={{
                  width: '100%',
                  height: 54,
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingHorizontal: 18,
                  flexDirection: 'row',
                }}
              >
                <T
                  style={{
                    color: '#fff',
                    fontSize: 17,
                    fontWeight: '500',
                    flexShrink: 1,
                  }}
                >
                  Get a ride
                </T>
                <Icon name="car" size={24} />
              </Tap>
              <Tap
                onPress={fx3}
                style={{
                  width: '100%',
                  height: 54,
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingHorizontal: 18,
                  flexDirection: 'row',
                }}
              >
                <T
                  style={{
                    color: '#fff',
                    fontSize: 17,
                    fontWeight: '500',
                    flexShrink: 1,
                  }}
                >
                  Add to Wallet
                </T>
                <Icon name="envelope" size={22} />
              </Tap>
              <Tap
                onPress={fx4}
                style={{
                  width: '100%',
                  height: 54,
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingHorizontal: 18,
                  flexDirection: 'row',
                }}
              >
                <T
                  style={{
                    color: '#fff',
                    fontSize: 17,
                    fontWeight: '500',
                    flexShrink: 1,
                  }}
                >
                  Add to calendar
                </T>
                <Icon name="calendar" size={22} />
              </Tap>
              <Tap
                onPress={fx5}
                style={{
                  width: '100%',
                  height: 54,
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingHorizontal: 18,
                  flexDirection: 'row',
                }}
              >
                <T
                  style={{
                    color: '#fff',
                    fontSize: 17,
                    fontWeight: '500',
                    flexShrink: 1,
                  }}
                >
                  Open the group chat
                </T>
                <Icon name="chat" size={22} />
              </Tap>
              {alone ? (
                <Tap
                  to="Going"
                  style={{
                    width: '100%',
                    height: 54,
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingHorizontal: 18,
                    flexDirection: 'row',
                  }}
                >
                  <T
                    style={{
                      color: '#fff',
                      fontSize: 17,
                      fontWeight: '500',
                      flexShrink: 1,
                    }}
                  >
                    View ticket
                  </T>
                  <Icon name="ticketStub" size={20} />
                </Tap>
              ) : null}
              {inside ? (
                <Tap
                  onPress={going}
                  style={{
                    width: '100%',
                    height: 54,
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingHorizontal: 18,
                    flexDirection: 'row',
                  }}
                >
                  <T
                    style={{
                      color: '#fff',
                      fontSize: 17,
                      fontWeight: '500',
                      flexShrink: 1,
                    }}
                  >
                    View ticket
                  </T>
                  <Icon name="ticketStub" size={20} />
                </Tap>
              ) : null}
            </Box>
            {hasCode ? (
              <T
                style={{
                  marginTop: 16,
                  marginHorizontal: 16,
                  color: 'rgba(255,255,255,.78)',
                  textAlign: 'center',
                  fontSize: 15,
                }}
              >
                {codeLine}
              </T>
            ) : null}
            <Box
              style={{
                marginTop: 12,
                marginHorizontal: 16,
                justifyContent: 'center',
                gap: 6,
                flexDirection: 'row',
              }}
            >
              <Tap
                onPress={openInvoice}
                style={{
                  height: 44,
                  paddingHorizontal: 12,
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
                <T
                  style={{
                    color: 'rgba(255,255,255,.78)',
                    fontSize: 15,
                    fontWeight: '500',
                  }}
                >
                  Order and invoice
                </T>
              </Tap>
              {live ? (
                <Tap
                  onPress={asked ? openRefund : openCancel}
                  style={{
                    height: 44,
                    paddingHorizontal: 12,
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <T
                    style={{
                      color: 'rgba(255,255,255,.78)',
                      fontSize: 15,
                      fontWeight: '500',
                    }}
                  >
                    {asked ? 'Your refund request' : 'Ask for a refund'}
                  </T>
                </Tap>
              ) : null}
            </Box>
          </Scroll>
        ) : null}
        {mSend ? (
          <Layer onBack={shut}>
            <SendPass
              order={order}
              sent={sent}
              off={off}
              back={shut}
              resume={resume}
              done={sentDone}
            />
          </Layer>
        ) : null}
        {mCancel ? (
          <Layer onBack={shut}>
            <RefundAsk
              order={order}
              sent={sent}
              off={off}
              postponed={later}
              back={shut}
              toSend={openSend}
              done={askedFor}
            />
          </Layer>
        ) : null}
        {mInvoice ? (
          <Layer onBack={shut}>
            <Invoice order={order} sent={sent} off={off} back={shut} />
          </Layer>
        ) : null}
        {mRefund ? (
          <Layer onBack={shut}>
            <RefundStatus order={order} pass={asked || 1} done={shut} />
          </Layer>
        ) : null}
        {toastOn ? <Toast key={toastKey} text={toastT} /> : null}
      </Page>
    );
  }
}
