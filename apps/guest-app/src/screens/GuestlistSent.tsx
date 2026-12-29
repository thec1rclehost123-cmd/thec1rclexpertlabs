import { demo } from '@/data/demo';
import { Screen } from '@/screens/Screen';
import { Box, Dash, Icon, Img, Page, T, Tap, lettering, safeBottom, safeTop } from '@/ui';

import type { Sample } from '@/data/demo';

/** 27 Guestlist request sent */
export class GuestlistSent extends Screen {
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
    const s = this.props.list;
    const l =
      s && Array.isArray(s[0])
        ? s
        : [
            ['Aayush', '@aayush'],
            ['Tara', '@tara.k'],
          ];
    return this.fan(l, true);
  }
  override render() {
    const { evBack, evF, evG, evImg, evL, evPay, evT, evV, fanH, rows }: Sample = {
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
            height: 520,
            background: evG,
          }}
        />
        <Box
          style={{
            paddingTop: safeTop(54),
            paddingHorizontal: 16,
          }}
        >
          <Box
            style={{
              alignItems: 'center',
              justifyContent: 'space-between',
              flexDirection: 'row',
            }}
          >
            <Tap
              label="Close"
              to="Event"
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
              <Icon name="close" size={22} />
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
              marginTop: 34,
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
              marginTop: 36,
              color: '#fff',
              fontSize: 32,
              lineHeight: 35.2,
              fontWeight: '600',
              letterSpacing: -0.45,
              textAlign: 'center',
            }}
          >
            Request sent
          </T>
          <T
            style={{
              marginTop: 12,
              marginHorizontal: 14,
              color: '#D0D0D0',
              fontSize: 17,
              lineHeight: 24.7,
              textAlign: 'center',
            }}
          >
            These aren't tickets yet. {evV} is reading your request and we'll message you either
            way.
          </T>
        </Box>
        {evPay ? (
          <Tap
            to="Tiers"
            style={{
              position: 'absolute',
              left: 16,
              right: 16,
              bottom: 108,
              height: 52,
              borderRadius: 26,
              backgroundColor: 'rgba(255,255,255,.12)',
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'row',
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
              Or get a ticket, from ₹899
            </T>
          </Tap>
        ) : null}
        <Tap
          to="Event"
          style={{
            position: 'absolute',
            left: 16,
            right: 16,
            bottom: safeBottom(34),
            height: 64,
            borderRadius: 32,
            backgroundColor: '#FF6B3F',
            boxShadow: '0 6px 20px rgba(255,90,40,.36)',
            alignItems: 'center',
            paddingHorizontal: 26,
            justifyContent: 'center',
            flexDirection: 'row',
            boxSizing: 'content-box',
          }}
        >
          <T
            style={{
              color: '#fff',
              fontSize: 19,
              fontWeight: '600',
              letterSpacing: -0.15,
              flexShrink: 1,
            }}
          >
            {evBack}
          </T>
        </Tap>
      </Page>
    );
  }
}
