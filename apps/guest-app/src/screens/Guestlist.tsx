import { demo } from '@/data/demo';
import { GuestlistSent } from '@/screens/GuestlistSent';
import { Screen } from '@/screens/Screen';
import {
  Box,
  Dash,
  Field,
  Icon,
  Img,
  Layer,
  Page,
  Scroll,
  T,
  Tap,
  lettering,
  safeBottom,
  safeTop,
  vh,
} from '@/ui';

import type { Sample } from '@/data/demo';

/** 26 Guestlist */
export class Guestlist extends Screen {
  override state = {
    n: 1,
    p: [
      ['Aayush', '@aayush'],
      ['Tara', '@tara.k'],
      ['', ''],
      ['', ''],
    ],
  };
  fan(P: Sample, slow: Sample) {
    const c = P.length;
    const L: Sample = [
      null,
      {
        s: 1,
        x: [0],
        r: [-2],
        y: [0],
        w: 138,
        fs: 21,
        hs: 15,
        h: 238,
      },
      {
        s: 1,
        x: [-58, 58],
        r: [-4, 4],
        y: [2, 2],
        w: 78,
        fs: 21,
        hs: 15,
        h: 238,
      },
      {
        s: 0.9,
        x: [-92, 0, 92],
        r: [-5, 0, 5],
        y: [8, 0, 8],
        w: 76,
        fs: 22,
        hs: 17,
        h: 212,
      },
      {
        s: 0.78,
        x: [-111, -37, 37, 111],
        r: [-6, -2, 2, 6],
        y: [14, 3, 3, 14],
        w: 71,
        fs: 19,
        hs: 16,
        h: 194,
      },
    ][c];
    return {
      fanH: L.h,
      rows: P.map((q: Sample, i: Sample) => {
        const full = q[0].trim() && q[1].length > 1;
        return {
          n: q[0] || 'Guest ' + i,
          h: q[1] || '@handle',
          at: `translate(${L.x[i]}px,${L.y[i]}px) rotate(${L.r[i]}deg) scale(${L.s})`,
          w: i === c - 1 ? 138 : L.w,
          fs: L.fs,
          hs: L.hs,
          wait: slow ? i * 90 + 'ms' : '0ms',
          art: full ? 'none' : 'grayscale(1) brightness(.5)',
          bg: full ? '#FFFFFF' : '#3A3A3A',
          fg: full ? '#000000' : '#FFFFFF',
          cut: full ? 'rgba(0,0,0,.45)' : 'rgba(255,255,255,.4)',
        };
      }),
    };
  }
  renderVals() {
    const v = this._rvX() || {};
    const E = demo.curEv();
    const lamp = !E || E.lamp;
    Object.assign(v, {
      evImg: lamp ? 'img/poster-red-lamp.jpg' : E.img,
      evT: lamp ? 'RED LAMP' : '',
      evL: lamp ? '' : E.ttl || '',
      evF: lamp ? '' : E.tf || '',
      evPay: lamp,
      evN: lamp ? 'Red Lamp' : E.name,
      evBack: 'Back to ' + (lamp ? 'Red Lamp' : E.name),
      evV: lamp ? 'The Basement' : E.venue,
      evC: lamp ? '#A90A1F' : E.col,
      evG: lamp
        ? 'linear-gradient(180deg,#A90A1F 0,#7A0817 30%,#3A0610 64%,#000)'
        : 'linear-gradient(180deg,' + E.col + ',#000)',
    });
    return v;
  }
  _rvX() {
    const s: Sample = this.state;
    const P: Sample = s.p.slice(0, s.n + 1);
    const clean = (x: Sample) => {
      const h = x.replace(/[^\w.]/g, '');
      return h ? '@' + h : '';
    };
    const put = (i: Sample, k: Sample, x: Sample) =>
      this.setState({
        p: s.p.map((q: Sample, m: Sample) => (m === i ? (k ? [q[0], x] : [x, q[1]]) : q)),
      });
    const miss = P.findIndex((q: Sample) => !q[0].trim() || q[1].length < 2);
    const who = (i: Sample) => (i ? P[i][0].trim() || 'guest ' + i : 'your');
    const v: Sample = {
      ok: miss < 0,
      bad: miss >= 0,
      cta: s.n ? 'Ask for ' + (s.n + 1) + ' spots' : 'Ask for a spot',
      hint:
        miss < 0
          ? ''
          : !P[miss][0].trim()
            ? miss
              ? 'Add guest ' + miss + '\u2019s name'
              : 'Add your name'
            : miss
              ? 'Add ' + who(miss) + '\u2019s Instagram'
              : 'Add your Instagram',
      send: () => {
        this.setState({
          sent: true,
        });
        demo.book({
          ev: demo.curEv(),
          wait: true,
          sub: s.n ? 'Guestlist for ' + (s.n + 1) : 'Guestlist',
        });
      },
      sent: !!s.sent,
      list: P,
    };
    Object.assign(v, this.fan(P, !s.moved));
    v.people = P.map((q: Sample, i: Sample) => ({
      n: q[0],
      h: q[1],
      who: i ? 'Guest ' + i : 'Your',
      l: i ? (s.n > 1 ? 'Guest ' + i : 'Your guest') : 'You',
      setN: (text: Sample) => put(i, 0, text),
      setH: (text: Sample) => put(i, 1, clean(text)),
    }));
    [0, 1, 2, 3].forEach((k) => {
      v['a' + k] = s.n === k ? 'true' : 'false';
      v['b' + k] = s.n === k ? '#fff' : '#1A1A1A';
      v['f' + k] = s.n === k ? '#000' : '#fff';
      v['g' + k] = () =>
        this.setState({
          n: k,
          moved: true,
        });
    });
    return v;
  }
  override render() {
    const {
      a0,
      a1,
      a2,
      a3,
      b0,
      b1,
      b2,
      b3,
      bad,
      cta,
      evF,
      evG,
      evImg,
      evL,
      evT,
      evV,
      f0,
      f1,
      f2,
      f3,
      fanH,
      g0,
      g1,
      g2,
      g3,
      hint,
      list,
      ok,
      people,
      rows,
      send,
      sent,
    }: Sample = {
      ...this.props,
      ...this.renderVals(),
    };
    return (
      <Page>
        <Scroll
          style={{
            position: 'absolute',
            inset: 0,
          }}
        >
          <Box
            style={{
              minHeight: vh(100),
              paddingTop: safeTop(54),
              paddingHorizontal: 16,
              paddingBottom: 128,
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
                background: evG,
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
                <T
                  heading
                  style={{
                    flexShrink: 1,
                    color: '#fff',
                    fontSize: 18,
                    fontWeight: '600',
                  }}
                >
                  Guestlist
                </T>
                <Box
                  style={{
                    width: 44,
                  }}
                />
              </Box>
              <Box
                style={{
                  marginTop: 18,
                  marginHorizontal: -16,
                  height: fanH,
                  transition: 'height .4s cubic-bezier(.2,.8,.2,1)',
                }}
              >
                {rows.map((r: Sample, i: Sample) => (
                  <Box
                    key={i}
                    style={{
                      position: 'absolute',
                      left: '50%',
                      top: 0,
                      width: 166,
                      height: 218,
                      marginLeft: -83,
                      transformOrigin: '50% 0',
                      transform: r.at,
                      transition: 'transform .42s cubic-bezier(.2,.8,.2,1)',
                      filter: 'drop-shadow(0 8px 14px rgba(0,0,0,.55))',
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
                        animation: `deal .5s cubic-bezier(.2,.9,.25,1) ${r.wait} backwards`,
                      }}
                    >
                      <Box
                        style={{
                          position: 'absolute',
                          inset: 0,
                          filter: r.art,
                          transition: 'filter .35s',
                        }}
                      >
                        <Img
                          src={evImg}
                          style={{
                            position: 'absolute',
                            left: -22,
                            top: -34,
                            width: 210,
                          }}
                        />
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
                            fontFamily: 'SixCaps',
                            fontSize: 88,
                            lineHeight: 88,
                            textAlign: 'center',
                            textShadow: '0 0 12px rgba(255,60,60,.8)',
                          }}
                        >
                          {evT}
                        </T>
                        <T
                          quiet
                          style={{
                            position: 'absolute',
                            left: 0,
                            top: 46,
                            width: 390,
                            transform: 'scale(0.426)',
                            transformOrigin: '0 0',
                            color: '#fff',
                            textAlign: 'center',
                            ...lettering(evF),
                          }}
                        >
                          {evL}
                        </T>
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
                          transition: 'background .35s,color .35s',
                        }}
                      >
                        <T
                          lines={1}
                          style={{
                            maxWidth: r.w,
                            overflow: 'hidden',
                            color: r.fg,
                            fontSize: r.fs,
                            lineHeight: r.fs * 1.12,
                            fontWeight: '700',
                            letterSpacing: r.fs * -0.012,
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
                            fontSize: r.hs,
                            lineHeight: r.hs * 1.25,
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
              </Box>
              <T
                heading
                style={{
                  marginTop: 22,
                  marginBottom: 12,
                  color: '#fff',
                  fontSize: 24,
                  lineHeight: 27.6,
                  fontWeight: '600',
                  letterSpacing: -0.29,
                }}
              >
                Who's coming?
              </T>
              <Box
                label="How many people"
                role="radiogroup"
                style={{
                  gap: 8,
                  flexDirection: 'row',
                }}
              >
                <Tap
                  onPress={g0}
                  on={a0}
                  role="radio"
                  style={{
                    flex: 1,
                    height: 54,
                    borderRadius: 20,
                    background: b0,
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <T
                    style={{
                      color: f0,
                      fontSize: 16,
                      fontWeight: '600',
                    }}
                  >
                    Just me
                  </T>
                </Tap>
                <Tap
                  onPress={g1}
                  on={a1}
                  role="radio"
                  style={{
                    flex: 1,
                    height: 54,
                    borderRadius: 20,
                    background: b1,
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <T
                    style={{
                      color: f1,
                      fontSize: 16,
                      fontWeight: '600',
                    }}
                  >
                    +1
                  </T>
                </Tap>
                <Tap
                  onPress={g2}
                  on={a2}
                  role="radio"
                  style={{
                    flex: 1,
                    height: 54,
                    borderRadius: 20,
                    background: b2,
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <T
                    style={{
                      color: f2,
                      fontSize: 16,
                      fontWeight: '600',
                    }}
                  >
                    +2
                  </T>
                </Tap>
                <Tap
                  onPress={g3}
                  on={a3}
                  role="radio"
                  style={{
                    flex: 1,
                    height: 54,
                    borderRadius: 20,
                    background: b3,
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <T
                    style={{
                      color: f3,
                      fontSize: 16,
                      fontWeight: '600',
                    }}
                  >
                    +3
                  </T>
                </Tap>
              </Box>
              <Box
                style={{
                  gap: 8,
                  marginTop: 8,
                }}
              >
                {people.map((g: Sample, i: Sample) => (
                  <Box
                    key={i}
                    style={{
                      borderRadius: 20,
                      backgroundColor: '#1A1A1A',
                      animation: 'write .3s ease-out',
                      flexDirection: 'row',
                    }}
                  >
                    <Box
                      style={{
                        flex: 1,
                        height: 62,
                        borderTopLeftRadius: 20,
                        borderBottomLeftRadius: 20,
                        paddingTop: 10,
                        paddingRight: 14,
                        paddingLeft: 16,
                      }}
                    >
                      <T
                        style={{
                          color: '#B8B8B8',
                          fontSize: 13,
                          lineHeight: 15.6,
                        }}
                      >
                        {g.l}
                      </T>
                      <Field
                        label={`${g.who} ${g.l}`}
                        placeholderColor="#B0B0B0"
                        autoCapitalize="words"
                        maxLength={30}
                        placeholder="Their name"
                        value={g.n}
                        onChange={g.setN}
                        style={{
                          width: '100%',
                          marginTop: 2,
                          color: '#fff',
                          fontSize: 17,
                          fontWeight: '600',
                          fontVariant: ['tabular-nums'],
                        }}
                      />
                    </Box>
                    <Box
                      style={{
                        flex: 1,
                        height: 62,
                        borderTopRightRadius: 20,
                        borderBottomRightRadius: 20,
                        paddingTop: 10,
                        paddingRight: 14,
                        paddingLeft: 16,
                        borderLeftWidth: 1,
                        borderLeftColor: 'rgba(255,255,255,.14)',
                      }}
                    >
                      <T
                        style={{
                          color: '#B8B8B8',
                          fontSize: 13,
                          lineHeight: 15.6,
                        }}
                      >
                        Instagram
                      </T>
                      <Field
                        label={`${g.who} Instagram`}
                        placeholderColor="#B0B0B0"
                        autoCapitalize="none"
                        maxLength={30}
                        placeholder="@handle"
                        value={g.h}
                        onChange={g.setH}
                        style={{
                          width: '100%',
                          marginTop: 2,
                          color: '#fff',
                          fontSize: 17,
                          fontWeight: '600',
                          fontVariant: ['tabular-nums'],
                        }}
                      />
                    </Box>
                  </Box>
                ))}
              </Box>
              <T
                style={{
                  marginTop: 14,
                  marginHorizontal: 4,
                  color: '#D0D0D0',
                  fontSize: 16,
                  lineHeight: 23.2,
                }}
              >
                {evV} checks everyone's Instagram. Only they can see it, so ask your friends first.
              </T>
            </Box>
          </Box>
        </Scroll>
        <Box
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            paddingTop: 36,
            paddingHorizontal: 16,
            paddingBottom: safeBottom(34),
            background: 'linear-gradient(180deg,rgba(0,0,0,0),rgba(0,0,0,.7) 42%,#000 74%)',
            pointerEvents: 'box-none',
          }}
        >
          {ok ? (
            <Tap
              onPress={send}
              style={{
                width: '100%',
                pointerEvents: 'auto',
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
                  fontWeight: '600',
                  letterSpacing: -0.15,
                }}
              >
                {cta}
              </T>
              <T
                style={{
                  flexShrink: 1,
                  color: '#fff',
                  fontSize: 19,
                  fontWeight: '600',
                  letterSpacing: -0.15,
                }}
              >
                Free
              </T>
            </Tap>
          ) : null}
          {bad ? (
            <Box
              style={{
                height: 64,
                borderRadius: 32,
                backgroundColor: '#1A1A1A',
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row',
              }}
            >
              <T
                style={{
                  color: '#E0E0E0',
                  fontSize: 17,
                  fontWeight: '500',
                  flexShrink: 1,
                }}
              >
                {hint}
              </T>
            </Box>
          ) : null}
        </Box>
        {sent ? (
          <Layer style={{ animation: 'page .32s cubic-bezier(.2,.8,.2,1)' }}>
            <GuestlistSent list={list} />
          </Layer>
        ) : null}
      </Page>
    );
  }
}
