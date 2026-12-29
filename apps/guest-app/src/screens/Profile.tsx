import { default as Svg } from 'react-native-svg';

import { demo } from '@/data/demo';
import { Screen } from '@/screens/Screen';
import {
  Box,
  DrawCircle,
  Grid,
  Icon,
  Img,
  Page,
  Shade,
  T,
  Tap,
  safeBottom,
  safeTop,
  copyText,
} from '@/ui';
import { EmptyState } from '@/ui/EmptyState';

import type { Sample } from '@/data/demo';

/** 16 My profile */
export class Profile extends Screen {
  override state = {
    share: false,
    copied: false,
    qr: false,
    fOpen: false,
    yr: 'All',
    host: 'All',
    dYr: 'All',
    dHost: 'All',
  };
  NIGHTS = [
    {
      y: '2026',
      h: 'Aqua Sundays',
    },
    {
      y: '2026',
      h: 'THE C1RCLE',
    },
    {
      y: '2026',
      h: 'District Club',
    },
    {
      y: '2026',
      h: 'THE C1RCLE',
    },
  ];
  renderVals() {
    const m = this.props.me || demo.me() || {};
    const s = this.state;
    const user = m.user || '@aayush';
    const qrCells = Array.from(
      {
        length: 121,
      },
      (_, i) => {
        const x = i % 11;
        const y = (i / 11) | 0;
        const f = (a: Sample, b: Sample) => x >= a && x < a + 3 && y >= b && y < b + 3;
        return f(0, 0) ||
          f(8, 0) ||
          f(0, 8) ||
          ((x * 7 + y * 13 + x * y) % 3 === 0 &&
            !(x < 4 && y < 4) &&
            !(x > 6 && y < 4) &&
            !(x < 4 && y > 6))
          ? '#000'
          : '#fff';
      },
    );
    const N = this.NIGHTS;
    const hit = (n: Sample, y: Sample, h: Sample) =>
      (y === 'All' || n.y === y) && (h === 'All' || n.h === h);
    const vis = N.map((n) => hit(n, s.yr, s.host));
    const last = vis.lastIndexOf(true);
    const cnt = (y: Sample, h: Sample) => N.filter((n) => hit(n, y, h)).length;
    const opt = (arr: Sample, cur: Sample, k: Sample) =>
      arr.map((t: Sample) => ({
        t: t === 'All' ? (k === 'dYr' ? 'All years' : 'All hosts') : t,
        on: cur === t ? 'true' : 'false',
        bg: cur === t ? '#fff' : '#262626',
        c: cur === t ? '#000' : '#E0E0E0',
        pick: () =>
          this.setState({
            [k]: t,
          }),
      }));
    const fv: Sample = {};
    vis.forEach((v, i) => {
      fv['sh' + i] = v;
      fv['ln' + i] = i < last ? 'block' : 'none';
      fv['pb' + i] = i < last ? '26px' : '0px';
    });
    const chips = [];
    if (s.yr !== 'All')
      chips.push({
        t: s.yr,
        lab: 'Remove ' + s.yr,
        x: () =>
          this.setState({
            yr: 'All',
          }),
      });
    if (s.host !== 'All')
      chips.push({
        t: s.host,
        lab: 'Remove ' + s.host,
        x: () =>
          this.setState({
            host: 'All',
          }),
      });
    const dc = cnt(s.dYr, s.dHost);
    const fOn = s.yr !== 'All' || s.host !== 'All';
    Object.assign(fv, {
      fOpen: s.fOpen,
      openF: () =>
        this.setState({
          fOpen: true,
          share: false,
          dYr: s.yr,
          dHost: s.host,
        }),
      shutF: () =>
        this.setState({
          fOpen: false,
        }),
      years: opt(['All', '2026', '2025'], s.dYr, 'dYr'),
      hosts: opt(['All', 'THE C1RCLE', 'Aqua Sundays', 'District Club'], s.dHost, 'dHost'),
      reset: () =>
        this.setState({
          dYr: 'All',
          dHost: 'All',
        }),
      apply: () =>
        this.setState({
          fOpen: false,
          yr: s.dYr,
          host: s.dHost,
        }),
      applyT: dc === 0 ? 'No nights match' : 'Show ' + dc + (dc === 1 ? ' night' : ' nights'),
      fOn,
      chips,
      clear: () =>
        this.setState({
          yr: 'All',
          host: 'All',
        }),
      none: last < 0,
      fBtn: fOn ? 'rgba(255,68,0,.28)' : 'rgba(0,0,0,.45)',
      fLabel: fOn ? 'Filter your nights, ' + chips.length + ' on' : 'Filter your nights',
      noneT:
        'You haven’t been to an event' +
        (s.host !== 'All' ? ' by ' + s.host : '') +
        (s.yr !== 'All' ? ' in ' + s.yr : '') +
        '.',
    });
    return {
      ...fv,
      name: m.name || 'Aayush',
      user,
      bio: m.bio ?? 'Front left, next to the speaker.',
      link: 'thec1rcle.app/p/aayush-8k2x',
      sharing: s.share,
      openShare: () =>
        this.setState({
          share: true,
          copied: false,
          qr: false,
        }),
      shutShare: () =>
        this.setState({
          share: false,
        }),
      qr: s.qr,
      showQr: () =>
        this.setState({
          qr: !s.qr,
        }),
      qrCells,
      copy: () => {
        copyText('thec1rcle.app/p/aayush-8k2x');
        this.setState({
          copied: true,
        });
      },
      copyT: s.copied ? 'Copied' : 'Copy',
      cbg: s.copied ? '#FF6B3F' : '#fff',
      cc: '#000',
    };
  }
  override render() {
    const {
      apply,
      applyT,
      bio,
      cbg,
      cc,
      chips,
      clear,
      copy,
      copyT,
      fBtn,
      fLabel,
      fOn,
      fOpen,
      hosts,
      link,
      name,
      none,
      noneT,
      openF,
      openShare,
      pb0,
      pb1,
      pb2,
      pb3,
      qr,
      qrCells,
      reset,
      sh0,
      sh1,
      sh2,
      sh3,
      sharing,
      showQr,
      shutF,
      shutShare,
      years,
    }: Sample = {
      ...this.props,
      ...this.renderVals(),
    };
    return (
      <Page
        scroll
        pinned={
          <>
            <Box
              blur={24}
              style={{
                position: 'absolute',
                left: 16,
                right: 16,
                bottom: 22,
                height: 68,
                borderRadius: 34,
                backgroundColor: 'rgba(34,34,34,.8)',
                boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.12)',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 8,
                zIndex: 20,
                flexDirection: 'row',
                boxSizing: 'content-box',
              }}
            >
              <Tap
                to="Explore"
                style={{
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 3,
                  width: 80,
                  height: 56,
                  borderRadius: 28,
                }}
              >
                <Icon name="compass" size={22} color="#C8C8C8" weight={2} />
                <T
                  style={{
                    color: '#C8C8C8',
                    fontSize: 12,
                    fontWeight: '600',
                  }}
                >
                  Explore
                </T>
              </Tap>
              <Tap
                to="Hosts"
                style={{
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 3,
                  width: 80,
                  height: 56,
                  borderRadius: 28,
                }}
              >
                <Icon name="venue" size={22} color="#C8C8C8" weight={2} />
                <T
                  style={{
                    color: '#C8C8C8',
                    fontSize: 12,
                    fontWeight: '600',
                  }}
                >
                  Hosts
                </T>
              </Tap>
              <Tap
                to="Tickets"
                style={{
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 3,
                  width: 80,
                  height: 56,
                  borderRadius: 28,
                }}
              >
                <Icon name="ticket" size={22} color="#C8C8C8" weight={2} />
                <T
                  style={{
                    color: '#C8C8C8',
                    fontSize: 12,
                    fontWeight: '600',
                  }}
                >
                  Tickets
                </T>
              </Tap>
              <Tap
                to="Profile"
                style={{
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 3,
                  width: 80,
                  height: 56,
                  borderRadius: 28,
                  backgroundColor: 'rgba(255,255,255,.18)',
                }}
              >
                <Icon name="person" size={22} color="#FF4400" weight={2} />
                <T
                  style={{
                    color: '#fff',
                    fontSize: 12,
                    fontWeight: '600',
                  }}
                >
                  Profile
                </T>
              </Tap>
            </Box>
            {fOpen ? (
              <Box
                style={{
                  position: 'absolute',
                  inset: 0,
                  zIndex: 50,
                }}
              >
                <Shade
                  onPress={shutF}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    backgroundColor: 'rgba(0,0,0,.62)',
                    animation: 'fade2 .25s ease-out',
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                />
                <Box
                  style={{
                    position: 'absolute',
                    inset: 0,
                    pointerEvents: 'box-none',
                  }}
                >
                  <Box
                    label="Filter your nights"
                    role="dialog"
                    style={{
                      pointerEvents: 'auto',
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
                      animation: 'sheet2 .38s cubic-bezier(.2,.8,.2,1)',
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
                        marginBottom: 16,
                      }}
                    />
                    <T
                      heading
                      style={{
                        marginHorizontal: 4,
                        color: '#fff',
                        fontSize: 20,
                        fontWeight: '600',
                        letterSpacing: -0.24,
                      }}
                    >
                      Filter your nights
                    </T>
                    <T
                      heading
                      style={{
                        marginTop: 22,
                        marginHorizontal: 4,
                        marginBottom: 10,
                        color: '#A8A8A8',
                        fontSize: 15,
                        fontWeight: '600',
                      }}
                    >
                      Year
                    </T>
                    <Box
                      label="Year"
                      role="radiogroup"
                      style={{
                        flexWrap: 'wrap',
                        gap: 8,
                        flexDirection: 'row',
                      }}
                    >
                      {years.map((o: Sample, i: Sample) => (
                        <Tap
                          key={i}
                          onPress={o.pick}
                          on={o.on}
                          role="radio"
                          style={{
                            height: 44,
                            paddingHorizontal: 18,
                            borderRadius: 22,
                            background: o.bg,
                            transition: 'background .2s,color .2s',
                            justifyContent: 'center',
                            alignItems: 'center',
                          }}
                        >
                          <T
                            style={{
                              color: o.c,
                              fontSize: 15,
                              fontWeight: '600',
                            }}
                          >
                            {o.t}
                          </T>
                        </Tap>
                      ))}
                    </Box>
                    <T
                      heading
                      style={{
                        marginTop: 22,
                        marginHorizontal: 4,
                        marginBottom: 10,
                        color: '#A8A8A8',
                        fontSize: 15,
                        fontWeight: '600',
                      }}
                    >
                      Host
                    </T>
                    <Box
                      label="Host"
                      role="radiogroup"
                      style={{
                        flexWrap: 'wrap',
                        gap: 8,
                        flexDirection: 'row',
                      }}
                    >
                      {hosts.map((o: Sample, i: Sample) => (
                        <Tap
                          key={i}
                          onPress={o.pick}
                          on={o.on}
                          role="radio"
                          style={{
                            height: 44,
                            paddingHorizontal: 18,
                            borderRadius: 22,
                            background: o.bg,
                            transition: 'background .2s,color .2s',
                            justifyContent: 'center',
                            alignItems: 'center',
                          }}
                        >
                          <T
                            style={{
                              color: o.c,
                              fontSize: 15,
                              fontWeight: '600',
                            }}
                          >
                            {o.t}
                          </T>
                        </Tap>
                      ))}
                    </Box>
                    <Box
                      style={{
                        gap: 10,
                        marginTop: 28,
                        flexDirection: 'row',
                      }}
                    >
                      <Tap
                        onPress={reset}
                        style={{
                          height: 56,
                          paddingHorizontal: 22,
                          borderRadius: 28,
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
                          Reset
                        </T>
                      </Tap>
                      <Tap
                        onPress={apply}
                        style={{
                          flex: 1,
                          height: 56,
                          borderRadius: 28,
                          backgroundColor: '#FF6B3F',
                          boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                          justifyContent: 'center',
                          alignItems: 'center',
                        }}
                      >
                        <T
                          style={{
                            color: '#fff',
                            fontSize: 17,
                            fontWeight: '700',
                          }}
                        >
                          {applyT}
                        </T>
                      </Tap>
                    </Box>
                  </Box>
                </Box>
              </Box>
            ) : null}
            {sharing ? (
              <Box
                style={{
                  position: 'absolute',
                  inset: 0,
                  zIndex: 50,
                }}
              >
                <Shade
                  onPress={shutShare}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    backgroundColor: 'rgba(0,0,0,.62)',
                    animation: 'fade2 .25s ease-out',
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                />
                <Box
                  style={{
                    position: 'absolute',
                    inset: 0,
                    pointerEvents: 'box-none',
                  }}
                >
                  <Box
                    label="Share your profile"
                    role="dialog"
                    style={{
                      pointerEvents: 'auto',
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
                      animation: 'sheet2 .38s cubic-bezier(.2,.8,.2,1)',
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
                        marginBottom: 16,
                      }}
                    />
                    <T
                      heading
                      style={{
                        marginHorizontal: 4,
                        marginBottom: 14,
                        color: '#fff',
                        fontSize: 20,
                        fontWeight: '600',
                        letterSpacing: -0.24,
                      }}
                    >
                      Share your profile
                    </T>
                    <Box
                      style={{
                        overflow: 'hidden',
                        borderRadius: 22,
                        backgroundColor: '#1C0A05',
                        padding: 18,
                        alignItems: 'center',
                        gap: 14,
                        boxShadow: 'inset 0 0 0 1px rgba(255,68,0,.35)',
                        flexDirection: 'row',
                      }}
                    >
                      <Box
                        quiet
                        style={{
                          position: 'absolute',
                          inset: 0,
                          background:
                            'radial-gradient(120% 90% at 0 0,rgba(255,68,0,.35),rgba(255,68,0,0) 60%)',
                        }}
                      />
                      <Img
                        src="img/person-aayush.jpg"
                        style={{
                          width: 64,
                          height: 64,
                          borderRadius: '50%',
                          boxShadow: '0 0 0 2px #FF4400',
                        }}
                      />
                      <Box
                        style={{
                          flex: 1,
                        }}
                      >
                        <T
                          style={{
                            color: '#fff',
                            fontSize: 22,
                            fontWeight: '600',
                            letterSpacing: -0.26,
                          }}
                        >
                          {name}
                        </T>
                        <T
                          style={{
                            marginTop: 6,
                            color: '#FF6A33',
                            fontSize: 14,
                            fontWeight: '600',
                          }}
                        >
                          14 nights out on THEC1RCLE
                        </T>
                      </Box>
                    </Box>
                    <Box
                      style={{
                        marginTop: 12,
                        alignItems: 'center',
                        gap: 10,
                        minHeight: 56,
                        borderRadius: 18,
                        backgroundColor: '#1F1F1F',
                        paddingRight: 8,
                        paddingLeft: 18,
                        flexDirection: 'row',
                        boxSizing: 'content-box',
                      }}
                    >
                      <T
                        lines={1}
                        style={{
                          flex: 1,
                          overflow: 'hidden',
                          color: '#E0E0E0',
                          fontSize: 16,
                        }}
                      >
                        {link}
                      </T>
                      <Tap
                        onPress={copy}
                        style={{
                          height: 44,
                          minWidth: 84,
                          paddingHorizontal: 16,
                          borderRadius: 22,
                          background: cbg,
                          transition: 'background .2s,color .2s',
                          justifyContent: 'center',
                          alignItems: 'center',
                        }}
                      >
                        <T
                          style={{
                            color: cc,
                            fontSize: 15,
                            fontWeight: '600',
                          }}
                        >
                          {copyT}
                        </T>
                      </Tap>
                    </Box>
                    <Box
                      style={{
                        marginTop: 20,
                        justifyContent: 'space-around',
                        flexDirection: 'row',
                      }}
                    >
                      <Tap
                        onPress={shutShare}
                        style={{
                          alignItems: 'center',
                          gap: 8,
                          minWidth: 72,
                        }}
                      >
                        <Box
                          style={{
                            width: 58,
                            height: 58,
                            borderRadius: '50%',
                            boxShadow: '0 6px 16px rgba(0,0,0,.35)',
                            background:
                              'radial-gradient(circle at 30% 107%,#FDF497 0%,#FDF497 5%,#FD5949 45%,#D6249F 60%,#285AEB 90%)',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexDirection: 'row',
                          }}
                        >
                          <Icon name="instagram" size={24} />
                        </Box>
                        <T
                          style={{
                            color: '#D0D0D0',
                            fontSize: 14,
                            fontWeight: '500',
                          }}
                        >
                          Story
                        </T>
                      </Tap>
                      <Tap
                        onPress={shutShare}
                        style={{
                          alignItems: 'center',
                          gap: 8,
                          minWidth: 72,
                        }}
                      >
                        <Box
                          style={{
                            width: 58,
                            height: 58,
                            borderRadius: '50%',
                            boxShadow: '0 6px 16px rgba(0,0,0,.35)',
                            background: 'linear-gradient(180deg,#5BF675,#0CBD2A)',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexDirection: 'row',
                          }}
                        >
                          <Icon name="chat" size={24} />
                        </Box>
                        <T
                          style={{
                            color: '#D0D0D0',
                            fontSize: 14,
                            fontWeight: '500',
                          }}
                        >
                          Messages
                        </T>
                      </Tap>
                      <Tap
                        onPress={showQr}
                        style={{
                          alignItems: 'center',
                          gap: 8,
                          minWidth: 72,
                        }}
                      >
                        <Box
                          style={{
                            width: 58,
                            height: 58,
                            borderRadius: '50%',
                            backgroundColor: '#FF6B3F',
                            boxShadow: '0 6px 20px rgba(255,90,40,.36)',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexDirection: 'row',
                          }}
                        >
                          <Icon name="grid" size={24} />
                        </Box>
                        <T
                          style={{
                            color: '#D0D0D0',
                            fontSize: 14,
                            fontWeight: '500',
                          }}
                        >
                          QR code
                        </T>
                      </Tap>
                      <Tap
                        onPress={shutShare}
                        style={{
                          alignItems: 'center',
                          gap: 8,
                          minWidth: 72,
                        }}
                      >
                        <Box
                          style={{
                            width: 58,
                            height: 58,
                            borderRadius: '50%',
                            boxShadow: '0 6px 16px rgba(0,0,0,.35)',
                            background: 'linear-gradient(180deg,#4A4A4A,#2A2A2A)',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexDirection: 'row',
                          }}
                        >
                          <Icon name="more" size={24} />
                        </Box>
                        <T
                          style={{
                            color: '#D0D0D0',
                            fontSize: 14,
                            fontWeight: '500',
                          }}
                        >
                          More
                        </T>
                      </Tap>
                    </Box>
                    {qr ? (
                      <Box
                        style={{
                          marginTop: 18,
                          alignItems: 'center',
                          gap: 10,
                          animation: 'fade2 .3s ease-out',
                        }}
                      >
                        <Grid
                          label="QR code for your profile"
                          cols={11}
                          gap={2}
                          style={{
                            width: 168,
                            height: 168,
                            borderRadius: 18,
                            backgroundColor: '#fff',
                            padding: 14,
                          }}
                        >
                          {qrCells.map((q: Sample, i: Sample) => (
                            <Box
                              key={i}
                              style={{
                                background: q,
                                borderRadius: 2,
                              }}
                            />
                          ))}
                        </Grid>
                        <T
                          style={{
                            color: '#C8C8C8',
                            fontSize: 14,
                          }}
                        >
                          Friends scan this to find you
                        </T>
                      </Box>
                    ) : null}
                  </Box>
                </Box>
              </Box>
            ) : null}
          </>
        }
      >
        <Box
          quiet
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            left: 0,
            height: 560,
            overflow: 'hidden',
            pointerEvents: 'none',
          }}
        >
          <Img
            src="img/person-aayush.jpg"
            at="50% 30%"
            style={{
              position: 'absolute',
              inset: -24,
              width: 438,
              height: 608,
              filter: 'blur(14px) brightness(.5)',
            }}
          />
          <Box
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(180deg,rgba(0,0,0,.25),rgba(0,0,0,.15) 40%,#000 98%)',
            }}
          />
        </Box>
        <Box
          style={{
            paddingTop: 96,
            paddingHorizontal: 16,
            alignItems: 'center',
          }}
        >
          <Box
            style={{
              width: 136,
              height: 136,
            }}
          >
            <Img
              src="img/person-aayush.jpg"
              label="Aayush"
              style={{
                position: 'absolute',
                left: 6,
                top: 6,
                width: 124,
                height: 124,
                borderRadius: '50%',
              }}
            />
            <Svg
              width={136}
              height={136}
              viewBox="0 0 136 136"
              fill="none"
              color="#fff"
              style={{
                position: 'absolute',
                inset: 0,
                transform: [{ rotate: '-90deg' }],
              }}
            >
              <DrawCircle
                cx={68}
                cy={68}
                r={65}
                stroke="#FF4400"
                strokeWidth={3.5}
                strokeLinecap="round"
                length={409}
                ms={900}
              />
            </Svg>
          </Box>
          <T
            heading
            style={{
              marginTop: 16,
              color: '#fff',
              fontSize: 44,
              lineHeight: 46.2,
              fontWeight: '700',
              letterSpacing: -0.7,
            }}
          >
            {name}
          </T>
          <T
            style={{
              marginTop: 10,
              color: '#fff',
              fontSize: 16,
              lineHeight: 22.4,
              textAlign: 'center',
            }}
          >
            {bio}
          </T>
          <Grid
            cols={3}
            style={{
              width: '100%',
              marginTop: 22,
            }}
          >
            <Box>
              <T
                style={{
                  color: '#fff',
                  textAlign: 'center',
                  fontSize: 20,
                  fontWeight: '600',
                  letterSpacing: -0.16,
                  fontVariant: ['tabular-nums'],
                }}
              >
                14
              </T>
              <T
                style={{
                  marginTop: 2,
                  color: '#C8C8C8',
                  textAlign: 'center',
                  fontSize: 14,
                }}
              >
                Nights out
              </T>
            </Box>
            <Tap
              to="Friends"
              style={{
                minHeight: 44,
              }}
            >
              <T
                style={{
                  color: '#fff',
                  textAlign: 'center',
                  fontSize: 20,
                  fontWeight: '600',
                  letterSpacing: -0.16,
                  fontVariant: ['tabular-nums'],
                }}
              >
                64
              </T>
              <T
                style={{
                  marginTop: 2,
                  color: '#C8C8C8',
                  textAlign: 'center',
                  fontSize: 14,
                }}
              >
                Friends
              </T>
            </Tap>
            <Tap
              to="Following"
              style={{
                minHeight: 44,
              }}
            >
              <T
                style={{
                  color: '#fff',
                  textAlign: 'center',
                  fontSize: 20,
                  fontWeight: '600',
                  letterSpacing: -0.16,
                  fontVariant: ['tabular-nums'],
                }}
              >
                9
              </T>
              <T
                style={{
                  marginTop: 2,
                  color: '#C8C8C8',
                  textAlign: 'center',
                  fontSize: 14,
                }}
              >
                Hosts
              </T>
            </Tap>
          </Grid>
          <Tap
            to="EditProfile"
            style={{
              width: '100%',
              height: 56,
              borderRadius: 28,
              backgroundColor: '#1F1F1F',
              marginTop: 22,
              alignItems: 'center',
              justifyContent: 'center',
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
              Edit profile
            </T>
          </Tap>
          <Tap
            to="Pass"
            style={{
              width: '100%',
              alignItems: 'center',
              gap: 16,
              backgroundColor: '#1A1A1A',
              borderRadius: 24,
              padding: 12,
              marginTop: 30,
              boxShadow: '0 0 0 1px rgba(255,255,255,.08),0 0 38px rgba(255,68,0,.34)',
              flexDirection: 'row',
            }}
          >
            <Box
              style={{
                width: 96,
                height: 104,
                borderRadius: 14,
                overflow: 'hidden',
              }}
            >
              <Img
                src="img/poster-red-lamp.jpg"
                at="50% 0"
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                }}
              />
              <T
                quiet
                oneLine
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: 24,
                  transform: 'scaleY(1.12)',
                  transformOrigin: '50% 0',
                  color: '#FFE3DB',
                  fontFamily: 'SixCaps',
                  fontSize: 50,
                  lineHeight: 50,
                  textAlign: 'center',
                  textShadow: '0 0 7px rgba(255,60,60,.8)',
                }}
              >
                RED LAMP
              </T>
            </Box>
            <Box
              style={{
                flex: 1,
              }}
            >
              <T
                style={{
                  color: '#C8C8C8',
                  fontSize: 14,
                }}
              >
                Your next event
              </T>
              <T
                style={{
                  marginTop: 2,
                  color: '#fff',
                  fontSize: 21,
                  lineHeight: 25.2,
                  fontWeight: '600',
                  letterSpacing: -0.21,
                }}
              >
                Red Lamp
              </T>
              <T
                style={{
                  marginTop: 2,
                  color: '#C8C8C8',
                  fontSize: 15,
                  lineHeight: 21,
                }}
              >
                Sat, 19 Dec at 10 PM
              </T>
              <T
                style={{
                  marginTop: 6,
                  color: '#FF6A33',
                  fontSize: 15,
                  fontWeight: '600',
                }}
              >
                Show your 2 passes
              </T>
            </Box>
          </Tap>
        </Box>
        <Box
          style={{
            paddingTop: 40,
            paddingHorizontal: 16,
          }}
        >
          <T
            heading
            style={{
              color: '#fff',
              fontSize: 24,
              lineHeight: 27.6,
              fontWeight: '600',
              letterSpacing: -0.29,
            }}
          >
            Your nights
          </T>
          {fOn ? (
            <Box
              style={{
                flexWrap: 'wrap',
                gap: 8,
                marginTop: 14,
                animation: 'esIn .3s ease-out',
                flexDirection: 'row',
              }}
            >
              {chips.map((c: Sample, i: Sample) => (
                <Tap
                  key={i}
                  label={c.lab}
                  onPress={c.x}
                  style={{
                    height: 44,
                    paddingRight: 14,
                    paddingLeft: 16,
                    borderRadius: 22,
                    backgroundColor: 'rgba(255,68,0,.16)',
                    alignItems: 'center',
                    gap: 8,
                    flexDirection: 'row',
                  }}
                >
                  <T
                    style={{
                      color: '#FF6A33',
                      fontSize: 15,
                      fontWeight: '600',
                      flexShrink: 1,
                    }}
                  >
                    {c.t}
                  </T>
                  <Icon name="close" size={14} color="#FF6A33" weight={2.4} />
                </Tap>
              ))}
              <Tap
                onPress={clear}
                style={{
                  height: 44,
                  paddingHorizontal: 12,
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
                <T
                  style={{
                    color: '#C8C8C8',
                    fontSize: 15,
                    fontWeight: '500',
                    textDecorationLine: 'underline',
                  }}
                >
                  Clear all
                </T>
              </Tap>
            </Box>
          ) : null}
          {none ? (
            <Box>
              <EmptyState
                kind="slip"
                head="No events match"
                text={noneT}
                pad={{ paddingTop: 28, paddingHorizontal: 8, paddingBottom: 12 }}
                cta="Show all nights"
                go={clear}
              />
            </Box>
          ) : null}
          <Box
            style={{
              marginTop: 20,
            }}
          >
            {sh0 ? (
              <Box
                style={{
                  padding: `0 0 ${pb0} 24px`,
                  animation: 'esIn .35s ease-out both',
                }}
              >
                <Box
                  quiet
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 6,
                    width: 9,
                    height: 9,
                    borderRadius: '50%',
                    backgroundColor: '#FF4400',
                  }}
                />
                <Box
                  quiet
                  style={{
                    position: 'absolute',
                    left: 4,
                    top: 22,
                    bottom: 2,
                    width: 1,
                    backgroundColor: 'rgba(255,255,255,.24)',
                  }}
                />
                <T
                  style={{
                    color: '#C8C8C8',
                    fontSize: 15,
                    lineHeight: 20.3,
                    fontWeight: '500',
                  }}
                >
                  Saturday, 28 November
                </T>
                <Box
                  style={{
                    gap: 16,
                    marginTop: 12,
                    flexDirection: 'row',
                  }}
                >
                  <Box
                    style={{
                      width: 78,
                      height: 102,
                      borderRadius: 12,
                      overflow: 'hidden',
                    }}
                  >
                    <Img
                      src="img/poster-blue-hour.jpg"
                      at="50% 70%"
                      style={{
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                      }}
                    />
                    <T
                      label="Blue Hour"
                      style={{
                        position: 'absolute',
                        left: 0,
                        right: 0,
                        top: 17,
                        color: '#E4F6FF',
                        textAlign: 'center',
                        fontFamily: 'InstrumentSerif',
                        fontStyle: 'italic',
                        fontSize: 33,
                        lineHeight: 25.1,
                        letterSpacing: -0.99,
                      }}
                    >
                      Blue
                      {'\n'}
                      Hour
                    </T>
                  </Box>
                  <Box
                    style={{
                      flex: 1,
                      paddingTop: 4,
                      paddingBottom: 2,
                    }}
                  >
                    <T
                      style={{
                        color: '#fff',
                        fontSize: 20,
                        lineHeight: 24,
                        fontWeight: '600',
                        letterSpacing: -0.2,
                      }}
                    >
                      Blue Hour
                    </T>
                    <T
                      style={{
                        marginTop: 2,
                        color: '#C8C8C8',
                        fontSize: 15,
                      }}
                    >
                      Hosted by Aqua Sundays
                    </T>
                    <Box
                      style={{
                        marginTop: 'auto',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexDirection: 'row',
                      }}
                    >
                      <Box
                        style={{
                          alignItems: 'center',
                          gap: 7,
                          flexDirection: 'row',
                          flexShrink: 1,
                        }}
                      >
                        <Icon name="ticketStub" size={19} color="#C8C8C8" />
                        <T
                          style={{
                            color: '#C8C8C8',
                            fontSize: 15,
                            flexShrink: 1,
                          }}
                        >
                          Attended
                        </T>
                      </Box>
                      <T
                        style={{
                          flexShrink: 1,
                          color: '#fff',
                          fontSize: 15,
                          fontWeight: '600',
                        }}
                      >
                        2 General
                      </T>
                    </Box>
                  </Box>
                </Box>
              </Box>
            ) : null}
            {sh1 ? (
              <Box
                style={{
                  padding: `0 0 ${pb1} 24px`,
                  animation: 'esIn .35s ease-out both',
                }}
              >
                <Box
                  quiet
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 6,
                    width: 9,
                    height: 9,
                    borderRadius: '50%',
                    backgroundColor: '#FF4400',
                  }}
                />
                <Box
                  quiet
                  style={{
                    position: 'absolute',
                    left: 4,
                    top: 22,
                    bottom: 2,
                    width: 1,
                    backgroundColor: 'rgba(255,255,255,.24)',
                  }}
                />
                <T
                  style={{
                    color: '#C8C8C8',
                    fontSize: 15,
                    lineHeight: 20.3,
                    fontWeight: '500',
                  }}
                >
                  Saturday, 14 November
                </T>
                <Box
                  style={{
                    gap: 16,
                    marginTop: 12,
                    flexDirection: 'row',
                  }}
                >
                  <Box
                    style={{
                      width: 78,
                      height: 102,
                      borderRadius: 12,
                      overflow: 'hidden',
                    }}
                  >
                    <Img
                      src="img/poster-after-hours.jpg"
                      at="50% 40%"
                      style={{
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                      }}
                    />
                    <T
                      label="After Hours"
                      style={{
                        position: 'absolute',
                        left: 0,
                        right: 0,
                        top: 34,
                        color: '#FFD0A6',
                        textAlign: 'center',
                        fontFamily: 'RubikGlitch',
                        fontSize: 16,
                        lineHeight: 15.2,
                      }}
                    >
                      AFTER
                      {'\n'}
                      HOURS
                    </T>
                  </Box>
                  <Box
                    style={{
                      flex: 1,
                      paddingTop: 4,
                      paddingBottom: 2,
                    }}
                  >
                    <T
                      style={{
                        color: '#fff',
                        fontSize: 20,
                        lineHeight: 24,
                        fontWeight: '600',
                        letterSpacing: -0.2,
                      }}
                    >
                      After Hours
                    </T>
                    <Tap
                      to="Host"
                      style={{
                        alignItems: 'center',
                        minHeight: 44,
                        marginVertical: -10,
                        flexDirection: 'row',
                      }}
                    >
                      <T
                        style={{
                          color: '#C8C8C8',
                          fontSize: 15,
                          flexShrink: 1,
                        }}
                      >
                        Hosted by THE C1RCLE
                      </T>
                    </Tap>
                    <Box
                      style={{
                        marginTop: 'auto',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexDirection: 'row',
                      }}
                    >
                      <Box
                        style={{
                          alignItems: 'center',
                          gap: 7,
                          flexDirection: 'row',
                          flexShrink: 1,
                        }}
                      >
                        <Icon name="ticketStub" size={19} color="#C8C8C8" />
                        <T
                          style={{
                            color: '#C8C8C8',
                            fontSize: 15,
                            flexShrink: 1,
                          }}
                        >
                          Attended
                        </T>
                      </Box>
                      <T
                        style={{
                          flexShrink: 1,
                          color: '#fff',
                          fontSize: 15,
                          fontWeight: '600',
                        }}
                      >
                        1 VIP
                      </T>
                    </Box>
                  </Box>
                </Box>
              </Box>
            ) : null}
            {sh2 ? (
              <Box
                style={{
                  padding: `0 0 ${pb2} 24px`,
                  animation: 'esIn .35s ease-out both',
                }}
              >
                <Box
                  quiet
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 6,
                    width: 9,
                    height: 9,
                    borderRadius: '50%',
                    backgroundColor: '#FF4400',
                  }}
                />
                <Box
                  quiet
                  style={{
                    position: 'absolute',
                    left: 4,
                    top: 22,
                    bottom: 2,
                    width: 1,
                    backgroundColor: 'rgba(255,255,255,.24)',
                  }}
                />
                <T
                  style={{
                    color: '#C8C8C8',
                    fontSize: 15,
                    lineHeight: 20.3,
                    fontWeight: '500',
                  }}
                >
                  Saturday, 31 October
                </T>
                <Box
                  style={{
                    gap: 16,
                    marginTop: 12,
                    flexDirection: 'row',
                  }}
                >
                  <Box
                    style={{
                      width: 78,
                      height: 102,
                      borderRadius: 12,
                      overflow: 'hidden',
                    }}
                  >
                    <Img
                      src="img/poster-neon-district.jpg"
                      label="Neon District"
                      at="50% 0"
                      style={{
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                        transform: 'scale(1.05)',
                      }}
                    />
                  </Box>
                  <Box
                    style={{
                      flex: 1,
                      paddingTop: 4,
                      paddingBottom: 2,
                    }}
                  >
                    <T
                      style={{
                        color: '#fff',
                        fontSize: 20,
                        lineHeight: 24,
                        fontWeight: '600',
                        letterSpacing: -0.2,
                      }}
                    >
                      Neon District
                    </T>
                    <T
                      style={{
                        marginTop: 2,
                        color: '#C8C8C8',
                        fontSize: 15,
                      }}
                    >
                      Hosted by District Club
                    </T>
                    <Box
                      style={{
                        marginTop: 'auto',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexDirection: 'row',
                      }}
                    >
                      <Box
                        style={{
                          alignItems: 'center',
                          gap: 7,
                          flexDirection: 'row',
                          flexShrink: 1,
                        }}
                      >
                        <Icon name="ticketStub" size={19} color="#C8C8C8" />
                        <T
                          style={{
                            color: '#C8C8C8',
                            fontSize: 15,
                            flexShrink: 1,
                          }}
                        >
                          Attended
                        </T>
                      </Box>
                      <T
                        style={{
                          flexShrink: 1,
                          color: '#fff',
                          fontSize: 15,
                          fontWeight: '600',
                        }}
                      >
                        1 General
                      </T>
                    </Box>
                  </Box>
                </Box>
              </Box>
            ) : null}
            {sh3 ? (
              <Box
                style={{
                  padding: `0 0 ${pb3} 24px`,
                  animation: 'esIn .35s ease-out both',
                }}
              >
                <Box
                  quiet
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 6,
                    width: 9,
                    height: 9,
                    borderRadius: '50%',
                    backgroundColor: '#FF4400',
                  }}
                />
                <Box
                  quiet
                  style={{
                    position: 'absolute',
                    left: 4,
                    top: 22,
                    bottom: 2,
                    width: 1,
                    backgroundColor: 'rgba(255,255,255,.24)',
                  }}
                />
                <T
                  style={{
                    color: '#C8C8C8',
                    fontSize: 15,
                    lineHeight: 20.3,
                    fontWeight: '500',
                  }}
                >
                  Saturday, 17 October
                </T>
                <Box
                  style={{
                    gap: 16,
                    marginTop: 12,
                    flexDirection: 'row',
                  }}
                >
                  <Box
                    style={{
                      width: 78,
                      height: 102,
                      borderRadius: 12,
                      overflow: 'hidden',
                    }}
                  >
                    <Img
                      src="img/poster-no-signal.jpg"
                      label="No Signal"
                      at="50% 0"
                      style={{
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                        transform: 'scale(1.05)',
                      }}
                    />
                  </Box>
                  <Box
                    style={{
                      flex: 1,
                      paddingTop: 4,
                      paddingBottom: 2,
                    }}
                  >
                    <T
                      style={{
                        color: '#fff',
                        fontSize: 20,
                        lineHeight: 24,
                        fontWeight: '600',
                        letterSpacing: -0.2,
                      }}
                    >
                      No Signal
                    </T>
                    <Tap
                      to="Host"
                      style={{
                        alignItems: 'center',
                        minHeight: 44,
                        marginVertical: -10,
                        flexDirection: 'row',
                      }}
                    >
                      <T
                        style={{
                          color: '#C8C8C8',
                          fontSize: 15,
                          flexShrink: 1,
                        }}
                      >
                        Hosted by THE C1RCLE
                      </T>
                    </Tap>
                    <Box
                      style={{
                        marginTop: 'auto',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexDirection: 'row',
                      }}
                    >
                      <Box
                        style={{
                          alignItems: 'center',
                          gap: 7,
                          flexDirection: 'row',
                          flexShrink: 1,
                        }}
                      >
                        <Icon name="ticketStub" size={19} color="#C8C8C8" />
                        <T
                          style={{
                            color: '#C8C8C8',
                            fontSize: 15,
                            flexShrink: 1,
                          }}
                        >
                          Attended
                        </T>
                      </Box>
                      <T
                        style={{
                          flexShrink: 1,
                          color: '#fff',
                          fontSize: 15,
                          fontWeight: '600',
                        }}
                      >
                        2 General
                      </T>
                    </Box>
                  </Box>
                </Box>
              </Box>
            ) : null}
          </Box>
        </Box>
        <Box
          style={{
            position: 'absolute',
            zIndex: 30,
            left: 16,
            right: 16,
            top: safeTop(54),
            alignItems: 'center',
            justifyContent: 'space-between',
            flexDirection: 'row',
          }}
        >
          <Tap
            label="Share my profile"
            onPress={openShare}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: 'rgba(0,0,0,.45)',
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'row',
            }}
          >
            <Icon name="share" size={21} />
          </Tap>
          <Box
            style={{
              gap: 8,
              flexDirection: 'row',
              flexShrink: 1,
            }}
          >
            <Tap
              label={fLabel}
              onPress={openF}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                background: fBtn,
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row',
              }}
            >
              <Icon name="filters" size={21} />
              {fOn ? (
                <Box
                  quiet
                  style={{
                    position: 'absolute',
                    top: 8,
                    right: 8,
                    width: 9,
                    height: 9,
                    borderRadius: '50%',
                    backgroundColor: '#FF4400',
                    boxShadow: '0 0 0 2px #1a0a05',
                    animation: 'pop6 .35s ease-out',
                  }}
                />
              ) : null}
            </Tap>
            <Tap
              label="Settings"
              to="Settings"
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: 'rgba(0,0,0,.45)',
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row',
              }}
            >
              <Icon name="gear" size={21} />
            </Tap>
          </Box>
        </Box>
      </Page>
    );
  }
}
