import { Screen } from '@/screens/Screen';
import {
  Box,
  Dash,
  Field,
  Grid,
  Icon,
  Img,
  Page,
  Scroll,
  T,
  Tap,
  lettering,
  safeBottom,
  safeTop,
  copyText,
} from '@/ui';

import type { Sample } from '@/data/demo';

/** 39 Send a pass */
export class SendPass extends Screen {
  renderVals() {
    const v: Sample = this._rv() || {};
    v.E = this.evOf(this.props.order?.ev);
    return v;
  }
  override state = {
    i: null,
    who: null,
    q: '',
    step: null,
    copied: false,
    ret: false,
  };
  _rv() {
    const s = this.state;
    const p: Sample = this.props;
    const o = p.order || {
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
    const had = p.sent || {};
    const off = p.off || {};
    const n = o.passes.length;
    const free = o.passes
      .map((_: Sample, k: Sample) => k + 1)
      .filter((k: Sample) => !had[k] && !off[k]);
    const resume = p.resume || (p.start === 'sent' ? n : null);
    const i = s.i || resume || free[free.length - 1] || 1;
    const start =
      p.start === 'sent' && !p.resume
        ? {
            n: 'Tara',
            h: 'Not claimed yet',
          }
        : p.resume
          ? {
              n: had[p.resume],
              h: 'Not claimed yet',
            }
          : null;
    const who: Sample = s.who || start;
    const step: Sample = s.step || (resume ? 'sent' : 'pick');
    const link = !!who?.link;
    const now = {
      ...had,
    };
    // eslint-disable-next-line @typescript-eslint/no-dynamic-delete -- A pass taken back leaves no entry.
    if (step === 'back') delete now[i];
    else if (step === 'sent' || step === 'pull') now[i] = link ? 'a link' : who.n;
    const size = n <= 2 ? 1 : n === 3 ? 0.88 : n === 4 ? 0.76 : 0.66;
    const gap = n === 1 ? 0 : Math.min(116, (358 - 166 * size) / (n - 1));
    const left = free.length - 1;
    const look = (k: Sample, w: Sample, plain: Sample = false) => {
      const on = plain || k === i;
      const f =
        w ||
        (had[k]
          ? {
              n: had[k],
              h: 'Not claimed yet',
            }
          : k === 1
            ? {
                n: 'Aayush',
                h: 'Your pass',
              }
            : null);
      return {
        n: f ? f.n : 'Pass ' + k,
        h: off[k] ? 'Cancelled' : f ? f.h : n > 2 ? 'No name' : 'No name yet',
        art: on ? 'none' : 'brightness(.5)',
        bg: !f ? '#3A3A3A' : on ? '#fff' : '#9A9A9A',
        fg: f ? '#000' : '#fff',
        cut: f ? 'rgba(0,0,0,.45)' : 'rgba(255,255,255,.4)',
      };
    };
    const v: Sample = {
      order: o,
      sentNow: now,
      offNow: off,
      alone: !p.back,
      inside: !!p.back,
      back: p.back,
      picking: step === 'pick' || step === 'ask',
      asking: step === 'ask',
      away: ['sent', 'pull', 'back'].includes(step),
      gone: step !== 'back',
      pulling: step === 'pull',
      returned: s.ret,
      linked: link && step !== 'back',
      rows: o.passes.map((kind: Sample, x: Sample) => {
        const k = x + 1;
        const on = k === i;
        const open = free.includes(k);
        return {
          ...look(k, on ? who : null),
          on,
          lab: 'Pass ' + k + ', ' + kind,
          w: x === n - 1 ? 138 : Math.max(40, gap / size - 24),
          at: `translate(${(x - (n - 1) / 2) * gap}px,${on ? 0 : 10}px) rotate(${(x - (n - 1) / 2) * (n === 2 ? 5 : 3)}deg) scale(${size})`,
          go: () =>
            open &&
            this.setState({
              i: k,
            }),
        };
      }),
      one: [
        {
          ...look(i, step === 'back' ? null : who, true),
          w: 138,
        },
      ],
      move: step === 'back' ? 'home' : 'deal',
      q: s.q,
      type: (text: Sample) => {
        const d = text.replace(/\D/g, '').slice(0, 10);
        const q = d.length > 5 ? d.slice(0, 5) + ' ' + d.slice(5) : d;
        this.setState({
          q,
          who:
            d.length === 10
              ? {
                  n: '+91 ' + q,
                  h: 'By text message',
                  typed: true,
                }
              : null,
        });
      },
      typeRing: who?.typed ? '#FF4400' : 'transparent',
      linkOn: link,
      linkB: link ? '8px solid #FF4400' : '2px solid #7A7A7A',
      toLink: () =>
        this.setState({
          q: '',
          who: link
            ? null
            : {
                n: 'Anyone',
                h: 'With the link',
                link: true,
              },
        }),
      noone: !who,
      cbg: who ? '#FF6B3F' : '#262626',
      cc: who ? '#000' : '#A8A8A8',
      cta: !who ? 'Pick who it’s for' : link ? 'Make a link' : 'Send to ' + who.n,
      ask: () =>
        who &&
        this.setState({
          step: 'ask',
        }),
      unask: () =>
        this.setState({
          step: 'pick',
        }),
      send: () =>
        this.setState({
          step: 'sent',
        }),
      askT: link ? 'Make a link for this pass?' : who ? 'Send this pass to ' + who.n + '?' : '',
      askB: link ? 'Make the link' : 'Send pass',
      ask1: link
        ? 'The first person to open the link can claim it. Your QR code for it stops working then.'
        : who
          ? 'When ' + who.n + ' claims it, your QR code for it stops working.'
          : '',
      ask3:
        left > 1
          ? 'You keep ' + left + ' passes.'
          : left === 1
            ? 'You keep 1 pass.'
            : 'You won’t have a pass left.',
      outT:
        step === 'back'
          ? 'The pass is yours again'
          : link
            ? 'Your link is ready'
            : who
              ? 'Sent to ' + who.n
              : '',
      outP:
        step === 'back'
          ? 'Your QR code for it still works.'
          : link
            ? 'Send it to one person. The first to open it gets the pass.'
            : who
              ? 'We’ll tell you when ' + who.n + ' claims it.'
              : '',
      copyT: s.copied ? 'Copied' : 'Copy',
      copy: () => {
        copyText('guest.thec1rcle.com/p/7Q4K');
        this.setState({
          copied: true,
        });
      },
      pull: () =>
        this.setState({
          step: 'pull',
        }),
      leave: () =>
        this.setState({
          step: 'sent',
        }),
      pulled: () =>
        this.setState({
          step: 'back',
        }),
      pullP: link
        ? 'The link will stop working.'
        : who
          ? who.n + ' won’t be able to claim it any more.'
          : '',
      done: () => p.done?.(now),
    };
    [
      ['kabir', 'Not claimed yet'],
      ['tara', 'Not claimed yet'],
      ['dev', 'Not claimed yet'],
      ['neil', 'Not claimed yet'],
    ].forEach(([k, h]: Sample) => {
      const N = k[0].toUpperCase() + k.slice(1);
      const on = !!who && who.n === N;
      v['on_' + k] = on;
      v['ring_' + k] = on ? '#FF4400' : 'transparent';
      v['to_' + k] = () =>
        this.setState({
          q: '',
          who: on
            ? null
            : {
                n: N,
                h,
              },
        });
    });
    return v;
  }
  override render() {
    const {
      E,
      alone,
      ask,
      ask1,
      ask3,
      askB,
      askT,
      asking,
      away,
      back,
      cbg,
      cc,
      copy,
      copyT,
      cta,
      done,
      gone,
      inside,
      leave,
      linkB,
      linkOn,
      linked,
      move,
      noone,
      on_dev,
      on_kabir,
      on_neil,
      on_tara,
      one,
      outP,
      outT,
      picking,
      pull,
      pullP,
      pulled,
      pulling,
      q,
      ring_dev,
      ring_kabir,
      ring_neil,
      ring_tara,
      rows,
      send,
      toLink,
      to_dev,
      to_kabir,
      to_neil,
      to_tara,
      type,
      typeRing,
      unask,
    }: Sample = {
      ...this.props,
      ...this.renderVals(),
    };
    return (
      <Page>
        <Box
          quiet
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            left: 0,
            height: 560,
            background: E.grad2,
          }}
        />
        {picking ? (
          <>
            <Scroll
              style={{ position: 'absolute', inset: 0 }}
              inside={{ paddingBottom: safeBottom(34) + 90 }}
            >
              <Box
                style={{
                  paddingTop: safeTop(54),
                  paddingHorizontal: 16,
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexDirection: 'row',
                }}
              >
                {alone ? (
                  <Tap
                    label="Close"
                    to="Pass"
                    back
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: 'rgba(0,0,0,.34)',
                      flexDirection: 'row',
                    }}
                  >
                    <Icon name="close" size={22} />
                  </Tap>
                ) : null}
                {inside ? (
                  <Tap
                    label="Close"
                    onPress={back}
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: 'rgba(0,0,0,.34)',
                      flexDirection: 'row',
                    }}
                  >
                    <Icon name="close" size={22} />
                  </Tap>
                ) : null}
                <T
                  heading
                  style={{
                    flexShrink: 1,
                    color: '#fff',
                    fontSize: 18,
                    fontWeight: '600',
                    letterSpacing: -0.14,
                  }}
                >
                  Send a pass
                </T>
                <Box
                  quiet
                  style={{
                    width: 44,
                  }}
                />
              </Box>
              <Box
                style={{
                  paddingHorizontal: 16,
                }}
              >
                <Box
                  label="Which pass"
                  style={{
                    marginTop: 16,
                    marginHorizontal: -16,
                    height: 226,
                  }}
                >
                  {rows.map((r: Sample, i: Sample) => (
                    <Tap
                      key={i}
                      label={r.lab}
                      onPress={r.go}
                      on={r.on}
                      style={{
                        position: 'absolute',
                        left: '50%',
                        top: 4,
                        width: 166,
                        height: 218,
                        marginLeft: -83,
                        transformOrigin: '50% 0',
                        transform: r.at,
                        transition: 'transform .34s cubic-bezier(.2,.8,.2,1)',
                        filter: 'drop-shadow(0 8px 14px rgba(0,0,0,.5))',
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}
                    >
                      <Box
                        notch={[7, 154]}
                        style={{
                          position: 'absolute',
                          inset: 0,
                          borderRadius: 14,
                          overflow: 'hidden',
                          backgroundColor: '#1A0206',
                        }}
                      >
                        <Box
                          style={{
                            position: 'absolute',
                            inset: 0,
                            filter: r.art,
                            transition: 'filter .3s',
                          }}
                        >
                          <Img
                            src={E.img}
                            style={{
                              position: 'absolute',
                              left: -22,
                              top: -34,
                              width: 210,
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
                                top: 46,
                                transform: 'scaleY(1.12)',
                                transformOrigin: '50% 0',
                                color: '#FFE3DB',
                                textAlign: 'center',
                                fontFamily: 'SixCaps',
                                fontSize: 88,
                                lineHeight: 88,
                                textShadow: '0 0 12px rgba(255,60,60,.8)',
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
                                top: 46,
                                width: 390,
                                transform: 'scale(0.426)',
                                transformOrigin: '0 0',
                                color: '#fff',
                                textAlign: 'center',
                                fontWeight: '400',
                                ...lettering(E.tf),
                              }}
                            >
                              {E.ttl}
                            </T>
                          ) : null}
                        </Box>
                        <Box
                          style={{
                            position: 'absolute',
                            right: 0,
                            bottom: 0,
                            left: 0,
                            height: 64,
                            background: r.bg,
                            paddingLeft: 14,
                            justifyContent: 'center',
                            transition: 'background .3s,color .3s',
                          }}
                        >
                          <T
                            lines={1}
                            style={{
                              maxWidth: r.w,
                              overflow: 'hidden',
                              color: r.fg,
                              textAlign: 'left',
                              fontSize: 20,
                              lineHeight: 22.4,
                              fontWeight: '700',
                              letterSpacing: -0.24,
                            }}
                          >
                            {r.n}
                          </T>
                          <T
                            lines={1}
                            style={{
                              maxWidth: r.w,
                              marginTop: 1,
                              overflow: 'hidden',
                              color: r.fg,
                              textAlign: 'left',
                              fontSize: 15,
                              lineHeight: 18.8,
                              fontWeight: '500',
                            }}
                          >
                            {r.h}
                          </T>
                          <Dash edge="top" width={2} color={r.cut} />
                        </Box>
                      </Box>
                    </Tap>
                  ))}
                </Box>
                <T
                  heading
                  style={{
                    marginTop: 28,
                    color: '#fff',
                    fontSize: 22,
                    lineHeight: 25.3,
                    fontWeight: '600',
                    letterSpacing: -0.26,
                  }}
                >
                  Who's it for?
                </T>
                <Grid
                  cols={4}
                  style={{
                    marginTop: 16,
                  }}
                >
                  <Tap
                    onPress={to_kabir}
                    on={on_kabir}
                    style={{
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <Box
                      style={{
                        borderRadius: '50%',
                        padding: 4,
                        transition: 'border-color .2s',
                        borderWidth: 3,
                        borderColor: ring_kabir,
                      }}
                    >
                      <Img
                        src="img/person-kabir.jpg"
                        style={{
                          width: 62,
                          height: 62,
                          borderRadius: '50%',
                        }}
                      />
                    </Box>
                    <T
                      style={{
                        color: '#fff',
                        fontSize: 15,
                        fontWeight: '600',
                      }}
                    >
                      Kabir
                    </T>
                  </Tap>
                  <Tap
                    onPress={to_tara}
                    on={on_tara}
                    style={{
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <Box
                      style={{
                        borderRadius: '50%',
                        padding: 4,
                        transition: 'border-color .2s',
                        borderWidth: 3,
                        borderColor: ring_tara,
                      }}
                    >
                      <Img
                        src="img/person-tara.jpg"
                        style={{
                          width: 62,
                          height: 62,
                          borderRadius: '50%',
                        }}
                      />
                    </Box>
                    <T
                      style={{
                        color: '#fff',
                        fontSize: 15,
                        fontWeight: '600',
                      }}
                    >
                      Tara
                    </T>
                  </Tap>
                  <Tap
                    onPress={to_dev}
                    on={on_dev}
                    style={{
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <Box
                      style={{
                        borderRadius: '50%',
                        padding: 4,
                        transition: 'border-color .2s',
                        borderWidth: 3,
                        borderColor: ring_dev,
                      }}
                    >
                      <Img
                        src="img/person-dev.jpg"
                        style={{
                          width: 62,
                          height: 62,
                          borderRadius: '50%',
                        }}
                      />
                    </Box>
                    <T
                      style={{
                        color: '#fff',
                        fontSize: 15,
                        fontWeight: '600',
                      }}
                    >
                      Dev
                    </T>
                  </Tap>
                  <Tap
                    onPress={to_neil}
                    on={on_neil}
                    style={{
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <Box
                      style={{
                        borderRadius: '50%',
                        padding: 4,
                        transition: 'border-color .2s',
                        borderWidth: 3,
                        borderColor: ring_neil,
                      }}
                    >
                      <Img
                        src="img/person-neil.jpg"
                        style={{
                          width: 62,
                          height: 62,
                          borderRadius: '50%',
                        }}
                      />
                    </Box>
                    <T
                      style={{
                        color: '#fff',
                        fontSize: 15,
                        fontWeight: '600',
                      }}
                    >
                      Neil
                    </T>
                  </Tap>
                </Grid>
                <Box
                  style={{
                    alignItems: 'center',
                    height: 56,
                    marginTop: 22,
                    borderRadius: 28,
                    backgroundColor: '#1F1F1F',
                    paddingHorizontal: 20,
                    boxShadow: `inset 0 0 0 2px ${typeRing}`,
                    flexDirection: 'row',
                  }}
                >
                  <T
                    quiet
                    style={{
                      marginRight: 6,
                      flexShrink: 1,
                      color: '#B0B0B0',
                      fontSize: 17,
                    }}
                  >
                    +91
                  </T>
                  <Field
                    label="Or send to a phone number"
                    placeholderColor="#A8A8A8"
                    inputMode="numeric"
                    placeholder="Or a phone number"
                    value={q}
                    onChange={type}
                    style={{
                      flex: 1,
                      height: 56,
                      paddingLeft: 2,
                      boxSizing: 'content-box',
                      color: '#fff',
                      fontSize: 17,
                    }}
                  />
                </Box>
                <Tap
                  onPress={toLink}
                  on={linkOn}
                  style={{
                    width: '100%',
                    minHeight: 62,
                    marginTop: 8,
                    paddingHorizontal: 4,
                    alignItems: 'center',
                    gap: 14,
                    flexDirection: 'row',
                  }}
                >
                  <Box>
                    <Icon name="link" size={22} color="#FF6A33" />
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
                      }}
                    >
                      Make a link instead
                    </T>
                    <T
                      style={{
                        marginTop: 2,
                        color: '#B0B0B0',
                        textAlign: 'left',
                        fontSize: 15,
                      }}
                    >
                      For someone who isn't on the app yet
                    </T>
                  </Box>
                  <Box
                    quiet
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: '50%',
                      border: linkB,
                    }}
                  />
                </Tap>
              </Box>
            </Scroll>
            <Tap
              onPress={ask}
              disabled={noone === 'true'}
              style={{
                position: 'absolute',
                left: 16,
                right: 16,
                bottom: safeBottom(34),
                height: 64,
                borderRadius: 32,
                background: cbg,
                transition: 'background .2s,color .2s',
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <T
                style={{
                  color: cc,
                  fontSize: 19,
                  fontWeight: '600',
                  letterSpacing: -0.15,
                }}
              >
                {cta}
              </T>
            </Tap>
          </>
        ) : null}
        {asking ? (
          <>
            <Box
              quiet
              style={{
                position: 'absolute',
                inset: 0,
                backgroundColor: 'rgba(0,0,0,.66)',
                animation: 'fade2 .25s ease-out both',
              }}
            />
            <Box
              label="Send this pass"
              role="dialog"
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: '#141414',
                borderTopLeftRadius: 32,
                borderTopRightRadius: 32,
                paddingTop: 10,
                paddingHorizontal: 16,
                paddingBottom: 32,
                boxShadow: '0 -1px 0 rgba(255,255,255,.12)',
                animation: 'up .45s cubic-bezier(.2,.8,.2,1) both',
              }}
            >
              <Box
                quiet
                style={{
                  width: 44,
                  height: 5,
                  borderRadius: 3,
                  backgroundColor: 'rgba(255,255,255,.35)',
                  marginHorizontal: 'auto',
                }}
              />
              <T
                heading
                style={{
                  marginTop: 22,
                  color: '#fff',
                  fontSize: 28,
                  lineHeight: 31.4,
                  fontWeight: '600',
                  letterSpacing: -0.34,
                }}
              >
                {askT}
              </T>
              <Box
                style={{
                  marginTop: 20,
                  gap: 16,
                }}
              >
                <Box
                  style={{
                    gap: 14,
                    flexDirection: 'row',
                  }}
                >
                  <Box
                    style={{
                      marginTop: 1,
                    }}
                  >
                    <Icon name="ticket" size={22} color="#FF6A33" />
                  </Box>
                  <T
                    style={{
                      flexShrink: 1,
                      color: '#fff',
                      fontSize: 16,
                      lineHeight: 22.4,
                    }}
                  >
                    {ask1}
                  </T>
                </Box>
                <Box
                  style={{
                    gap: 14,
                    flexDirection: 'row',
                  }}
                >
                  <Box
                    style={{
                      marginTop: 1,
                    }}
                  >
                    <Icon name="undo" size={22} color="#FF6A33" />
                  </Box>
                  <T
                    style={{
                      flexShrink: 1,
                      color: '#fff',
                      fontSize: 16,
                      lineHeight: 22.4,
                    }}
                  >
                    Until then, you can take it back.
                  </T>
                </Box>
                <Box
                  style={{
                    gap: 14,
                    flexDirection: 'row',
                  }}
                >
                  <Box
                    style={{
                      marginTop: 1,
                    }}
                  >
                    <Icon name="person" size={22} color="#FF6A33" />
                  </Box>
                  <T
                    style={{
                      flexShrink: 1,
                      color: '#fff',
                      fontSize: 16,
                      lineHeight: 22.4,
                    }}
                  >
                    {ask3}
                  </T>
                </Box>
              </Box>
              <Box
                style={{
                  gap: 10,
                  marginTop: 28,
                }}
              >
                <Tap
                  onPress={send}
                  style={{
                    width: '100%',
                    height: 60,
                    borderRadius: 30,
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 10,
                    backgroundColor: '#FF6B3F',
                    boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                    flexDirection: 'row',
                  }}
                >
                  <T
                    style={{
                      color: '#fff',
                      fontSize: 18,
                      fontWeight: '600',
                      letterSpacing: -0.14,
                    }}
                  >
                    {askB}
                  </T>
                </Tap>
                <Tap
                  onPress={unask}
                  style={{
                    width: '100%',
                    height: 60,
                    borderRadius: 30,
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 10,
                    backgroundColor: '#262626',
                    flexDirection: 'row',
                  }}
                >
                  <T
                    style={{
                      color: '#fff',
                      fontSize: 18,
                      fontWeight: '600',
                      letterSpacing: -0.14,
                    }}
                  >
                    Not yet
                  </T>
                </Tap>
              </Box>
            </Box>
          </>
        ) : null}
        {away ? (
          <>
            <Box
              style={{
                paddingTop: 96,
                paddingHorizontal: 24,
                alignItems: 'center',
              }}
            >
              {one.map((r: Sample, i: Sample) => (
                <Box
                  key={i}
                  style={{
                    width: 166,
                    height: 218,
                    transform: 'scale(1.12)',
                    transformOrigin: '50% 0',
                    filter: 'drop-shadow(0 12px 22px rgba(0,0,0,.55))',
                    animation: `${move} .55s cubic-bezier(.2,.9,.25,1) both`,
                  }}
                >
                  <Box
                    notch={[7, 154]}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      borderRadius: 14,
                      overflow: 'hidden',
                      backgroundColor: '#1A0206',
                    }}
                  >
                    <Box
                      style={{
                        position: 'absolute',
                        inset: 0,
                        filter: r.art,
                        transition: 'filter .3s',
                      }}
                    >
                      <Img
                        src={E.img}
                        style={{
                          position: 'absolute',
                          left: -22,
                          top: -34,
                          width: 210,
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
                            top: 46,
                            transform: 'scaleY(1.12)',
                            transformOrigin: '50% 0',
                            color: '#FFE3DB',
                            textAlign: 'center',
                            fontFamily: 'SixCaps',
                            fontSize: 88,
                            lineHeight: 88,
                            textShadow: '0 0 12px rgba(255,60,60,.8)',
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
                            top: 46,
                            width: 390,
                            transform: 'scale(0.426)',
                            transformOrigin: '0 0',
                            color: '#fff',
                            textAlign: 'center',
                            fontWeight: '400',
                            ...lettering(E.tf),
                          }}
                        >
                          {E.ttl}
                        </T>
                      ) : null}
                    </Box>
                    <Box
                      style={{
                        position: 'absolute',
                        right: 0,
                        bottom: 0,
                        left: 0,
                        height: 64,
                        background: r.bg,
                        paddingLeft: 14,
                        justifyContent: 'center',
                        transition: 'background .3s,color .3s',
                      }}
                    >
                      <T
                        lines={1}
                        style={{
                          maxWidth: r.w,
                          overflow: 'hidden',
                          color: r.fg,
                          textAlign: 'left',
                          fontSize: 20,
                          lineHeight: 22.4,
                          fontWeight: '700',
                          letterSpacing: -0.24,
                        }}
                      >
                        {r.n}
                      </T>
                      <T
                        lines={1}
                        style={{
                          maxWidth: r.w,
                          marginTop: 1,
                          overflow: 'hidden',
                          color: r.fg,
                          textAlign: 'left',
                          fontSize: 15,
                          lineHeight: 18.8,
                          fontWeight: '500',
                        }}
                      >
                        {r.h}
                      </T>
                      <Dash edge="top" width={2} color={r.cut} />
                    </Box>
                  </Box>
                </Box>
              ))}
              <Box role="status">
                <T
                  heading
                  style={{
                    marginTop: 62,
                    color: '#fff',
                    textAlign: 'center',
                    lineHeight: 35.8,
                    fontWeight: '600',
                    letterSpacing: -0.38,
                    fontSize: 32,
                  }}
                >
                  {outT}
                </T>
                <T
                  style={{
                    marginTop: 10,
                    color: '#D0D0D0',
                    textAlign: 'center',
                    fontSize: 17,
                    lineHeight: 24.7,
                  }}
                >
                  {outP}
                </T>
              </Box>
              {linked ? (
                <Box
                  style={{
                    width: '100%',
                    alignItems: 'center',
                    gap: 8,
                    marginTop: 22,
                    backgroundColor: '#1F1F1F',
                    borderRadius: 28,
                    paddingTop: 6,
                    paddingRight: 6,
                    paddingLeft: 20,
                    paddingBottom: 6,
                    flexDirection: 'row',
                  }}
                >
                  <T
                    lines={1}
                    style={{
                      flex: 1,
                      overflow: 'hidden',
                      color: '#fff',
                      textAlign: 'left',
                      fontSize: 16,
                    }}
                  >
                    guest.thec1rcle.com/p/7Q4K
                  </T>
                  <Tap
                    onPress={copy}
                    style={{
                      height: 44,
                      paddingHorizontal: 18,
                      borderRadius: 22,
                      backgroundColor: '#fff',
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}
                  >
                    <T
                      style={{
                        color: '#000',
                        fontSize: 15,
                        fontWeight: '600',
                      }}
                    >
                      {copyT}
                    </T>
                  </Tap>
                </Box>
              ) : null}
            </Box>
            <Box
              style={{
                position: 'absolute',
                left: 16,
                right: 16,
                bottom: 32,
                gap: 10,
              }}
            >
              {alone ? (
                <Tap
                  to="Pass"
                  style={{
                    width: '100%',
                    height: 60,
                    borderRadius: 30,
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 10,
                    backgroundColor: '#FF6B3F',
                    boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                    flexDirection: 'row',
                  }}
                >
                  <T
                    style={{
                      color: '#fff',
                      fontSize: 18,
                      fontWeight: '600',
                      letterSpacing: -0.14,
                    }}
                  >
                    Done
                  </T>
                </Tap>
              ) : null}
              {inside ? (
                <Tap
                  onPress={done}
                  style={{
                    width: '100%',
                    height: 60,
                    borderRadius: 30,
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 10,
                    backgroundColor: '#FF6B3F',
                    boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                    flexDirection: 'row',
                  }}
                >
                  <T
                    style={{
                      color: '#fff',
                      fontSize: 18,
                      fontWeight: '600',
                      letterSpacing: -0.14,
                    }}
                  >
                    Done
                  </T>
                </Tap>
              ) : null}
              {gone ? (
                <Tap
                  onPress={pull}
                  style={{
                    width: '100%',
                    height: 60,
                    borderRadius: 30,
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 10,
                    backgroundColor: '#262626',
                    flexDirection: 'row',
                  }}
                >
                  <T
                    style={{
                      color: '#fff',
                      fontSize: 18,
                      fontWeight: '600',
                      letterSpacing: -0.14,
                    }}
                  >
                    Take it back
                  </T>
                </Tap>
              ) : null}
            </Box>
          </>
        ) : null}
        {pulling ? (
          <>
            <Box
              quiet
              style={{
                position: 'absolute',
                inset: 0,
                backgroundColor: 'rgba(0,0,0,.66)',
                animation: 'fade2 .25s ease-out both',
              }}
            />
            <Box
              label="Take it back"
              role="dialog"
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: '#141414',
                borderTopLeftRadius: 32,
                borderTopRightRadius: 32,
                paddingTop: 10,
                paddingHorizontal: 16,
                paddingBottom: 32,
                boxShadow: '0 -1px 0 rgba(255,255,255,.12)',
                animation: 'up .45s cubic-bezier(.2,.8,.2,1) both',
              }}
            >
              <Box
                quiet
                style={{
                  width: 44,
                  height: 5,
                  borderRadius: 3,
                  backgroundColor: 'rgba(255,255,255,.35)',
                  marginHorizontal: 'auto',
                }}
              />
              <T
                heading
                style={{
                  marginTop: 22,
                  color: '#fff',
                  fontSize: 28,
                  lineHeight: 31.4,
                  fontWeight: '600',
                  letterSpacing: -0.34,
                }}
              >
                Take this pass back?
              </T>
              <T
                style={{
                  marginTop: 10,
                  color: '#C8C8C8',
                  fontSize: 17,
                  lineHeight: 24.7,
                }}
              >
                {pullP}
              </T>
              <Box
                style={{
                  gap: 10,
                  marginTop: 28,
                }}
              >
                <Tap
                  onPress={pulled}
                  style={{
                    width: '100%',
                    height: 60,
                    borderRadius: 30,
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 10,
                    backgroundColor: '#FF6B3F',
                    boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                    flexDirection: 'row',
                  }}
                >
                  <T
                    style={{
                      color: '#fff',
                      fontSize: 18,
                      fontWeight: '600',
                      letterSpacing: -0.14,
                    }}
                  >
                    Take it back
                  </T>
                </Tap>
                <Tap
                  onPress={leave}
                  style={{
                    width: '100%',
                    height: 60,
                    borderRadius: 30,
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 10,
                    backgroundColor: '#262626',
                    flexDirection: 'row',
                  }}
                >
                  <T
                    style={{
                      color: '#fff',
                      fontSize: 18,
                      fontWeight: '600',
                      letterSpacing: -0.14,
                    }}
                  >
                    Leave it
                  </T>
                </Tap>
              </Box>
            </Box>
          </>
        ) : null}
      </Page>
    );
  }
}
