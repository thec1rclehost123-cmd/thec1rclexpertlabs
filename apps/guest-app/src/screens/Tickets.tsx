import { default as Svg, Path } from 'react-native-svg';

import { demo } from '@/data/demo';
import { Event } from '@/screens/Event';
import { Screen } from '@/screens/Screen';
import { Box, Icon, Img, Page, T, Tap, Toast, lettering, safeTop } from '@/ui';
import { EmptyState } from '@/ui/EmptyState';

import type { Sample } from '@/data/demo';

/** 5 Tickets wallet */
export class Tickets extends Screen {
  renderVals() {
    const v: Sample = this._rv0() || {};
    v.no = false;
    v.evOn = !!this.state.evId;
    v.evId = this.state.evId || 'lamp';
    v.evBack = () =>
      this.setState({
        evId: null,
      });
    v.openEv = (id: Sample) => {
      const t = id;
      if (t) {
        this.setState({
          evId: t,
        });
      }
    };
    return v;
  }
  _rv0() {
    const v = this._rvF() || {};
    Object.assign(v, this.toastVals());
    return v;
  }
  override state: Sample = {
    past: false,
  };
  _rvF() {
    const em = !!this.props.empty;
    const L = {
      id: 'lamp',
      lamp: true,
      date: 'Sat, 19 Dec',
      venue: 'The Basement',
      img: 'img/poster-red-lamp.jpg',
      name: 'Red Lamp',
    };
    const F: Sample = {
      lamp: [
        "font-family:'Six Caps';font-size:92px;color:#FFE3DB;transform:scaleY(1.15);transform-origin:0 0;line-height:.9",
        'RED LAMP',
        '50% 8%',
      ],
      laser: [
        "font-family:'Jacquard 24';font-size:52px;color:#C9FFD3;line-height:.8;white-space:pre-line",
        'Laser\nChurch',
        '50% 60%',
      ],
      gold: [
        "font-family:'Gravitas One';font-size:34px;color:#FFE39A;line-height:.95;white-space:pre-line",
        'Gold\nRush',
        '50% 40%',
      ],
      disco: [
        "font-family:'Monoton';font-size:31px;color:#FFC2EC;line-height:1.05;white-space:pre-line",
        'DISCO\nINFERNO',
        '50% 12%',
      ],
    };
    const G = {
      id: 'gold',
      name: 'Gold Rush',
      img: 'img/poster-gold-rush.jpg',
      alt: 'A gold-lit club with a DJ on stage',
      col: '#4A3304',
      date: 'Sun, 20 Dec',
      long: 'Sunday, 20 December',
      time: '9 PM',
      venue: 'Kila Hall',
      area: 'Camp',
      km: '4.1',
      vh: '#VenueKila',
      price: 0,
      host: 'THE C1RCLE',
      ttl: 'Gold\nRush',
      tf: "font-family:'Gravitas One';font-size:96px;color:#FFE39A;line-height:.92",
      dress: 'Gold, black or white.',
      refund: 'Guestlist only, nothing to refund.',
      about:
        'Guestlist only, free before eleven.\n\nKila Hall goes gold for a night of hip-hop and R&B, with the big chandelier rings lit up over the floor.',
    };
    const D = {
      id: 'disco',
      name: 'Disco Inferno',
      img: 'img/poster-disco-inferno.jpg',
      alt: 'Dancers under a disco ball',
      col: '#4A0A38',
      date: 'Thu, 31 Dec',
      long: 'Thursday, 31 December',
      time: '9 PM',
      venue: 'Glasshouse',
      area: 'Baner',
      km: '7.2',
      vh: '#VenueGlasshouse',
      price: 1999,
      host: 'THE C1RCLE',
      ttl: 'DISCO\nINFERNO',
      tf: "font-family:'Monoton';font-size:62px;color:#FFC2EC;line-height:1.05;text-shadow:0 0 22px #FF3FB4",
      dress: 'Sequins, glitter, flares.',
      refund: 'No refunds after Friday, 25 December.',
      about:
        'One night under the big disco ball.\n\nDisco, boogie and nu-disco all night at Glasshouse, with a confetti drop at midnight.',
    };
    const has = demo.tickets();
    const T = [
      ...has,
      ...[
        {},
        {
          ev: G,
          wait: true,
          sub: 'Guestlist for 2',
        },
        {
          ev: D,
          order: {
            ev: D,
            passes: Array(4).fill('General entry'),
            lines: [
              {
                n: '4 General entry',
                p: '₹3,596',
              },
              {
                n: 'Fees and GST',
                p: '₹212',
              },
            ],
            total: '₹3,808',
          },
        },
      ].filter((x) => !has.some((t) => (t.ev || L).id === (x.ev || L).id)),
    ];
    const mine = T.map((t) => {
      const e = t.ev || L;
      const f = F[e.id] || ['', '', '50% 50%'];
      const n = t.order ? t.order.passes.length : 2;
      const sub =
        t.sub ||
        (t.order?.passes[0].startsWith('Table')
          ? t.order.passes[0].split(',')[0]
          : n + (n === 1 ? ' pass' : ' passes'));
      return {
        img: e.img,
        pos: f[2],
        tf: t.wait && e.id === 'lamp' ? f[0].replace('92px', '60px') + ';white-space:nowrap' : f[0],
        title: f[1],
        date: e.date,
        venue: e.venue,
        sub,
        st: t.wait ? 'Pending approval' : 'Confirmed',
        bg: t.wait ? '#FFB020' : '#3DDC97',
        fg: t.wait ? '#3D2600' : '#04341F',
        ic: t.wait ? 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7.5V12l3 2' : 'M5 12.5l4.5 4.5L19 7',
        lab: e.name + ', ' + sub,
        open: () =>
          t.wait
            ? (demo.curEv(t.ev || null), demo.go('GuestlistSent'))
            : demo.go(
                'Pass',
                t.order
                  ? {
                      props: {
                        order: t.order,
                      },
                    }
                  : {},
              ),
      };
    });
    return {
      mine,
      hasUp: !em,
      noUp: em,
      hasPast: !em,
      noPast: em,
      past: this.state.past,
      upcoming: !this.state.past,
      goUp: () =>
        this.setState({
          past: false,
        }),
      goPast: () =>
        this.setState({
          past: true,
        }),
    };
  }
  override render() {
    const {
      evBack,
      evId,
      evOn,
      goPast,
      goUp,
      hasPast,
      hasUp,
      mine,
      no,
      noPast,
      noUp,
      past,
      toastKey,
      toastOn,
      toastT,
      upcoming,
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
                  backgroundColor: 'rgba(255,255,255,.18)',
                }}
              >
                <Icon name="ticket" size={22} color="#FF4400" weight={2} />
                <T
                  style={{
                    color: '#fff',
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
                }}
              >
                <Icon name="person" size={22} color="#C8C8C8" weight={2} />
                <T
                  style={{
                    color: '#C8C8C8',
                    fontSize: 12,
                    fontWeight: '600',
                  }}
                >
                  Profile
                </T>
              </Tap>
            </Box>
            {toastOn ? <Toast key={toastKey} text={toastT} /> : null}
            {evOn ? (
              <Box
                style={{
                  position: 'absolute',
                  inset: 0,
                  zIndex: 300,
                  backgroundColor: '#000',
                  animation: 'fade .28s ease-out',
                }}
              >
                <Event ev={evId} back={evBack} />
              </Box>
            ) : null}
          </>
        }
      >
        <Box
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            left: 0,
            height: 360,
            background: 'linear-gradient(180deg,#5C1A02,#000)',
          }}
        />
        {upcoming ? (
          <Box
            style={{
              paddingTop: safeTop(56),
              paddingHorizontal: 16,
              paddingBottom: 114,
              gap: 12,
            }}
          >
            <Box
              style={{
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 8,
                flexDirection: 'row',
              }}
            >
              <Tap
                label="Order history"
                to="Orders"
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: 'rgba(255,255,255,.12)',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                }}
              >
                <Icon name="receipt" size={21} />
              </Tap>
              <Box
                style={{
                  backgroundColor: 'rgba(255,255,255,.1)',
                  borderRadius: 24,
                  padding: 2,
                  flexDirection: 'row',
                  flexShrink: 1,
                }}
              >
                <Tap
                  onPress={goUp}
                  style={{
                    height: 44,
                    width: 100,
                    borderRadius: 22,
                    backgroundColor: 'rgba(255,255,255,.22)',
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
                    Upcoming
                  </T>
                </Tap>
                <Tap
                  onPress={goPast}
                  style={{
                    height: 44,
                    width: 100,
                    borderRadius: 22,
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <T
                    style={{
                      color: '#C8C8C8',
                      fontSize: 15,
                      fontWeight: '600',
                    }}
                  >
                    Past
                  </T>
                </Tap>
              </Box>
              <Tap
                label="Notifications"
                to="Notifications"
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: 'rgba(255,255,255,.12)',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                }}
              >
                <Icon name="bell" size={21} />
              </Tap>
            </Box>
            {hasUp ? (
              <>
                {mine.map((t: Sample, i: Sample) => (
                  <Tap
                    key={i}
                    label={t.lab}
                    onPress={t.open}
                    style={{
                      width: '100%',
                      height: 190,
                      borderRadius: 26,
                      animation: 'rise5 .45s cubic-bezier(.2,.8,.2,1) backwards',
                      overflow: 'hidden',
                      backgroundColor: '#111',
                      justifyContent: 'center',
                    }}
                  >
                    <Img
                      src={t.img}
                      at={t.pos}
                      style={{
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                      }}
                    />
                    <Box
                      style={{
                        position: 'absolute',
                        inset: 0,
                        background:
                          'linear-gradient(90deg,rgba(0,0,0,.6),rgba(0,0,0,.1) 60%),linear-gradient(180deg,rgba(0,0,0,0) 45%,rgba(0,0,0,.8))',
                      }}
                    />
                    <Box
                      style={{
                        position: 'absolute',
                        top: 18,
                        right: 24,
                        bottom: 18,
                        left: 24,
                        justifyContent: 'space-between',
                      }}
                    >
                      <Box
                        style={{
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          flexDirection: 'row',
                        }}
                      >
                        <T
                          style={{
                            flexShrink: 1,
                            color: '#fff',
                            textAlign: 'left',
                            ...lettering(t.tf),
                          }}
                        >
                          {t.title}
                        </T>
                        <Box
                          style={{
                            height: 30,
                            paddingRight: 12,
                            paddingLeft: 10,
                            borderRadius: 15,
                            background: t.bg,
                            alignItems: 'center',
                            gap: 5,
                            flexDirection: 'row',
                            boxSizing: 'content-box',
                            flexShrink: 1,
                          }}
                        >
                          <Svg
                            width={14}
                            height={14}
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={2.6}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            color={t.fg}
                          >
                            <Path d={t.ic} />
                          </Svg>
                          <T
                            lines={1}
                            style={{
                              color: t.fg,
                              textAlign: 'left',
                              fontSize: 13,
                              fontWeight: '600',
                              flexShrink: 1,
                            }}
                          >
                            {t.st}
                          </T>
                        </Box>
                      </Box>
                      <Box
                        style={{
                          justifyContent: 'space-between',
                          alignItems: 'flex-end',
                          flexDirection: 'row',
                        }}
                      >
                        <T
                          style={{
                            flexShrink: 1,
                            color: '#fff',
                            textAlign: 'left',
                            fontSize: 15,
                            lineHeight: 20.3,
                            fontWeight: '600',
                          }}
                        >
                          {t.date}
                          {'\n'}
                          {t.venue}
                        </T>
                        <T
                          style={{
                            flexShrink: 1,
                            color: '#fff',
                            textAlign: 'left',
                            fontSize: 15,
                            lineHeight: 20.3,
                            fontWeight: '600',
                          }}
                        >
                          {t.sub}
                        </T>
                      </Box>
                    </Box>
                    <Box
                      style={{
                        position: 'absolute',
                        left: -11,
                        top: 84,
                        width: 22,
                        height: 22,
                        borderRadius: '50%',
                        backgroundColor: '#000',
                      }}
                    />
                    <Box
                      style={{
                        position: 'absolute',
                        right: -11,
                        top: 84,
                        width: 22,
                        height: 22,
                        borderRadius: '50%',
                        backgroundColor: '#000',
                      }}
                    />
                  </Tap>
                ))}
              </>
            ) : null}
            {noUp ? (
              <Box
                style={{
                  paddingTop: 8,
                }}
              >
                <EmptyState
                  kind="tickets"
                  head="No upcoming tickets"
                  text="Events you book will appear here, ready to scan at the door."
                  cta="Browse events"
                  href="Explore"
                  sugs={no}
                />
              </Box>
            ) : null}
          </Box>
        ) : null}
        {past ? (
          <Box
            style={{
              paddingTop: safeTop(56),
              paddingHorizontal: 16,
              paddingBottom: 114,
              gap: 12,
            }}
          >
            <Box
              style={{
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 8,
                flexDirection: 'row',
              }}
            >
              <Tap
                label="Order history"
                to="Orders"
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: 'rgba(255,255,255,.12)',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                }}
              >
                <Icon name="receipt" size={21} />
              </Tap>
              <Box
                style={{
                  backgroundColor: 'rgba(255,255,255,.1)',
                  borderRadius: 24,
                  padding: 2,
                  flexDirection: 'row',
                  flexShrink: 1,
                }}
              >
                <Tap
                  onPress={goUp}
                  style={{
                    height: 44,
                    width: 100,
                    borderRadius: 22,
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <T
                    style={{
                      color: '#C8C8C8',
                      fontSize: 15,
                      fontWeight: '600',
                    }}
                  >
                    Upcoming
                  </T>
                </Tap>
                <Tap
                  onPress={goPast}
                  style={{
                    height: 44,
                    width: 100,
                    borderRadius: 22,
                    backgroundColor: 'rgba(255,255,255,.22)',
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
                    Past
                  </T>
                </Tap>
              </Box>
              <Tap
                label="Notifications"
                to="Notifications"
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: 'rgba(255,255,255,.12)',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                }}
              >
                <Icon name="bell" size={21} />
              </Tap>
            </Box>
            {hasPast ? (
              <>
                <Box
                  style={{
                    height: 190,
                    borderRadius: 26,
                    animation: 'rise5 .45s cubic-bezier(.2,.8,.2,1) 0ms backwards',
                    overflow: 'hidden',
                  }}
                >
                  <Img
                    src="img/poster-blue-hour.jpg"
                    at="50% 55%"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background:
                        'linear-gradient(90deg,rgba(0,0,0,.6),rgba(0,0,0,.1) 60%),linear-gradient(180deg,rgba(0,0,0,0) 45%,rgba(0,0,0,.75))',
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      top: 18,
                      right: 24,
                      bottom: 18,
                      left: 24,
                      justifyContent: 'space-between',
                    }}
                  >
                    <Box
                      style={{
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        flexDirection: 'row',
                      }}
                    >
                      <T
                        label="Blue Hour"
                        style={{
                          flexShrink: 1,
                          color: '#E4F6FF',
                          fontFamily: 'InstrumentSerif',
                          fontSize: 58,
                          lineHeight: 45.2,
                          fontStyle: 'italic',
                        }}
                      >
                        Blue
                        {'\n'}
                        Hour
                      </T>
                      <Box
                        style={{
                          height: 30,
                          paddingRight: 12,
                          paddingLeft: 10,
                          borderRadius: 15,
                          backgroundColor: '#333333',
                          alignItems: 'center',
                          gap: 5,
                          flexDirection: 'row',
                          boxSizing: 'content-box',
                          flexShrink: 1,
                        }}
                      >
                        <Icon name="signOut" size={14} color="#E6E6E6" weight={2.4} />
                        <T
                          lines={1}
                          style={{
                            color: '#E6E6E6',
                            fontSize: 13,
                            fontWeight: '600',
                            flexShrink: 1,
                          }}
                        >
                          Checked in
                        </T>
                      </Box>
                    </Box>
                    <Box
                      style={{
                        justifyContent: 'space-between',
                        alignItems: 'flex-end',
                        flexDirection: 'row',
                      }}
                    >
                      <T
                        style={{
                          flexShrink: 1,
                          color: '#fff',
                          fontSize: 15,
                          lineHeight: 20.3,
                          fontWeight: '600',
                        }}
                      >
                        Sat, 28 Nov
                        {'\n'}
                        Riverside Deck
                      </T>
                      <T
                        style={{
                          flexShrink: 1,
                          color: '#fff',
                          fontSize: 15,
                          lineHeight: 20.3,
                          fontWeight: '600',
                        }}
                      >
                        2 passes
                      </T>
                    </Box>
                  </Box>
                  <Box
                    style={{
                      position: 'absolute',
                      left: -11,
                      top: 84,
                      width: 22,
                      height: 22,
                      borderRadius: '50%',
                      backgroundColor: '#000',
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      right: -11,
                      top: 84,
                      width: 22,
                      height: 22,
                      borderRadius: '50%',
                      backgroundColor: '#000',
                    }}
                  />
                </Box>
                <Box
                  style={{
                    height: 190,
                    borderRadius: 26,
                    animation: 'rise5 .45s cubic-bezier(.2,.8,.2,1) 70ms backwards',
                    overflow: 'hidden',
                  }}
                >
                  <Img
                    src="img/poster-after-hours.jpg"
                    at="50% 55%"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background:
                        'linear-gradient(90deg,rgba(0,0,0,.6),rgba(0,0,0,.1) 60%),linear-gradient(180deg,rgba(0,0,0,0) 45%,rgba(0,0,0,.75))',
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      top: 18,
                      right: 24,
                      bottom: 18,
                      left: 24,
                      justifyContent: 'space-between',
                    }}
                  >
                    <Box
                      style={{
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        flexDirection: 'row',
                      }}
                    >
                      <T
                        label="After Hours"
                        style={{
                          flexShrink: 1,
                          color: '#FFD0A6',
                          fontFamily: 'RubikGlitch',
                          fontSize: 36,
                          lineHeight: 34.2,
                        }}
                      >
                        AFTER
                        {'\n'}
                        HOURS
                      </T>
                      <Box
                        style={{
                          height: 30,
                          paddingRight: 12,
                          paddingLeft: 10,
                          borderRadius: 15,
                          backgroundColor: '#333333',
                          alignItems: 'center',
                          gap: 5,
                          flexDirection: 'row',
                          boxSizing: 'content-box',
                          flexShrink: 1,
                        }}
                      >
                        <Icon name="signOut" size={14} color="#E6E6E6" weight={2.4} />
                        <T
                          lines={1}
                          style={{
                            color: '#E6E6E6',
                            fontSize: 13,
                            fontWeight: '600',
                            flexShrink: 1,
                          }}
                        >
                          Checked in
                        </T>
                      </Box>
                    </Box>
                    <Box
                      style={{
                        justifyContent: 'space-between',
                        alignItems: 'flex-end',
                        flexDirection: 'row',
                      }}
                    >
                      <T
                        style={{
                          flexShrink: 1,
                          color: '#fff',
                          fontSize: 15,
                          lineHeight: 20.3,
                          fontWeight: '600',
                        }}
                      >
                        Sat, 14 Nov
                        {'\n'}
                        The Basement
                      </T>
                      <T
                        style={{
                          flexShrink: 1,
                          color: '#fff',
                          fontSize: 15,
                          lineHeight: 20.3,
                          fontWeight: '600',
                        }}
                      >
                        1 pass
                      </T>
                    </Box>
                  </Box>
                  <Box
                    style={{
                      position: 'absolute',
                      left: -11,
                      top: 84,
                      width: 22,
                      height: 22,
                      borderRadius: '50%',
                      backgroundColor: '#000',
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      right: -11,
                      top: 84,
                      width: 22,
                      height: 22,
                      borderRadius: '50%',
                      backgroundColor: '#000',
                    }}
                  />
                </Box>
              </>
            ) : null}
            {noPast ? (
              <Box
                style={{
                  paddingTop: 20,
                }}
              >
                <EmptyState
                  kind="past"
                  head="No past events"
                  text="Events you’ve been to will be kept here."
                  cta="Browse events"
                  href="Explore"
                />
              </Box>
            ) : null}
          </Box>
        ) : null}
      </Page>
    );
  }
}
