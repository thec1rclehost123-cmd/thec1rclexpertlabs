import { default as Svg, Rect, Path, Circle, G } from 'react-native-svg';

import { demo } from '@/data/demo';
import { Event } from '@/screens/Event';
import { Screen } from '@/screens/Screen';
import { Search } from '@/screens/Search';
import {
  Box,
  Dash,
  Deck,
  Grid,
  Icon,
  Img,
  Page,
  Scroll,
  Shade,
  T,
  Tap,
  safeBottom,
  safeTop,
  vh,
  screenWidth,
} from '@/ui';
import { EmptyState } from '@/ui/EmptyState';

import type { Sample } from '@/data/demo';

/** 1 Explore */
export class Explore extends Screen {
  renderVals() {
    const v: Sample = this._rv0() || {};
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
  override state: Sample = {
    i: 1,
    open: false,
    fixed: false,
  };
  _rv0() {
    const { i } = this.state;
    const v: Sample = { i };
    v.go = (n: number) => {
      this.setState({ i: n });
    };
    // The deck goes round and round, so find the turn of the card nearest to the one in front.
    [0, 1, 2, 3].forEach((n) => {
      const step = ((((n - i + 1) % 4) + 4) % 4) - 1; // -1 left, 0 middle, 1 right, 2 out of sight
      v['on' + n] = step === 0;
      v['off' + n] = step !== 0;
      v['go' + n] = () => {
        v.go(i + step);
      };
    });
    const CP = this.state.cityPick;
    const CN = CP || (this.props.mode === 'empty' ? 'Nashik' : 'Pune');
    const md = CP ? (CP === 'Pune' ? '' : 'empty') : this.state.fixed ? '' : this.props.mode || '';
    const MDS: Sample = {
      offline: {
        h: 'You\u2019re offline',
        t: 'Connect to the internet to see events. Your tickets still work without a connection.',
        d: 'M2 8.5a15 15 0 0 1 20 0M5 12a10 10 0 0 1 14 0M8.5 15.5a5 5 0 0 1 7 0M12 19h.01M3 3l18 18',
      },
      error: {
        h: 'Couldn\u2019t load events',
        t: 'Something went wrong on our end. Please try again.',
        d: 'M12 3l9.5 16.5h-19zM12 10v4M12 17h.01',
      },
      empty: {
        h: 'Not in ' + CN + ' yet',
        t: 'THE C1RCLE isn\u2019t live in ' + CN + ' yet. We\u2019ll let you know when it is.',
        d: 'M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11zM12 7.5v3M12 13h.01',
      },
    };
    const MD = MDS[md];
    const ld = md === 'loading';
    Object.assign(v, {
      loading: ld,
      live: !MD && !ld,
      stOn: !!MD,
      rootH: MD || ld || this.props.short ? vh(100) : 2632,
      city: md === 'empty' ? CN : 'Pune',
      stHead: MD ? MD.h : '',
      stText: MD ? MD.t : '',
      stIcon: MD ? MD.d : '',
      stRetry: md === 'offline' || md === 'error',
      stTickets: md === 'offline',
      stCity: md === 'empty',
      isOff: md === 'offline',
      isErr: md === 'error',
      isCity: md === 'empty',
      retry: () =>
        this.setState({
          fixed: true,
          cityPick: CP ? 'Pune' : CP,
        }),
    });
    const S: Sample = this.state;
    const chip = S.chip || 'All';
    const rs = (x: Sample) => (x ? '₹' + x.toLocaleString('en-IN') : 'Free');
    const D: Sample = {
      eclipse: ['Eclipse', 'Sat, 26 Dec', 'Kila Hall', 499, 'img/poster-eclipse.jpg'],
      neon: ['Neon District', 'Thu, 31 Dec', 'District Club', 1999, 'img/poster-neon-district.jpg'],
      afro: [
        'House of Afro',
        'Fri, 25 Dec',
        'The Basement',
        599,
        'img/poster-house-of-afro-wide.jpg',
      ],
      aqua: ['Aqua Sundays', 'Sun, 27 Dec', 'The Pool Deck', 0, 'img/poster-aqua-sundays-wide.jpg'],
      room: ['Red Room', 'Fri, 18 Dec', 'Substation', 799, 'img/poster-red-room.jpg'],
      midnight: [
        'Midnight Club',
        'Sat, 19 Dec',
        'District Club',
        699,
        'img/poster-midnight-club-wide.jpg',
      ],
      signal: ['No Signal', 'Sun, 20 Dec', 'Substation', 1299, 'img/poster-no-signal.jpg'],
      laser: ['Laser Church', 'Fri, 18 Dec', 'Bunker X', 799, 'img/poster-laser-church.jpg', 1],
      gold: ['Gold Rush', 'Sun, 20 Dec', 'Kila Hall', 0, 'img/poster-gold-rush.jpg', 1],
    };
    const FY: Sample = {
      All: ['eclipse', 'neon', 'afro', 'aqua'],
      Free: ['aqua', 'gold'],
      Tonight: [],
      Trending: ['neon', 'eclipse', 'signal', 'laser'],
      Weekend: ['room', 'laser', 'midnight', 'signal', 'gold'],
    };
    v.featureDisplay = chip === 'All' ? 'block' : 'none';
    v.sceneDisplay = chip === 'All' ? 'flex' : 'none';
    v.fy = FY[chip].map((k: Sample, n: Sample) => {
      const d = D[k];
      return {
        id: k,
        name: d[0],
        date: d[1],
        venue: d[2],
        p: rs(d[3]),
        img: d[4],
        h: d[5] ? '64%' : 'auto',
        pos: d[5] ? '50% 40%' : '50% 0',
        dl: n * 60 + 'ms',
      };
    });
    v.fyAny = v.fy.length > 0;
    v.fyNone = !v.fyAny;
    v.fyDay = demo.today.label;
    v.fyHead = 'Nothing on tonight';
    v.fyText =
      demo.today.dow < 4
        ? 'It’s a ' + demo.today.day + '. The weekend starts Friday with Red Room and Laser Church.'
        : 'Next up is Friday, with Red Room and Laser Church.';
    v.fyBtn = 'See the weekend';
    v.fyGo = () =>
      this.setState({
        chip: 'Weekend',
      });
    v.chips = ['All', 'Free', 'Tonight', 'Trending', 'Weekend'].map((n) => ({
      n,
      sel: n === chip ? 'true' : 'false',
      bg: n === chip ? '#FF6B3F' : 'rgba(255,255,255,.12)',
      c: n === chip ? '#000' : '#fff',
      go: () =>
        this.setState({
          chip: n,
        }),
    }));
    v.cityOpen = !!S.cityOpen;
    v.openCity = () =>
      this.setState({
        cityOpen: true,
      });
    v.shutCity = () =>
      this.setState({
        cityOpen: false,
      });
    v.cities = [
      ['Pune', '31 nights this month', 1],
      ['Mumbai', 'Coming soon', 0],
      ['Bengaluru', 'Coming soon', 0],
      ['Goa', 'Coming soon', 0],
      ['Nashik', 'Coming soon', 0],
    ].map(([n, t, live]) => ({
      n,
      t,
      live: !!live,
      soon: !live,
      on: n === CN,
      mark: n === CN ? 'true' : 'false',
      go: () =>
        this.setState({
          cityPick: n,
          cityOpen: false,
          fixed: n === 'Pune',
        }),
    }));
    v.sceneOn = !!S.scene;
    v.sceneQ = S.scene || '';
    v.openScene = (id: Sample) =>
      this.setState({
        scene: id,
      });
    v.shutScene = () =>
      this.setState({
        scene: '',
      });
    return v;
  }
  override render() {
    const {
      i,
      go,
      chips,
      cities,
      city,
      cityOpen,
      evBack,
      evId,
      evOn,
      fy,
      fyAny,
      fyBtn,
      fyDay,
      fyGo,
      fyHead,
      fyNone,
      fyText,
      go0,
      go1,
      go2,
      go3,
      isCity,
      isErr,
      isOff,
      live,
      loading,
      off0,
      off1,
      off2,
      off3,
      on0,
      on1,
      on2,
      on3,
      openCity,
      openEv,
      openScene,
      retry,
      sceneOn,
      sceneQ,
      shutCity,
      shutScene,
      stHead,
      stOn,
      stText,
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
                  backgroundColor: 'rgba(255,255,255,.18)',
                }}
              >
                <Icon name="compass" size={22} color="#FF4400" weight={2} />
                <T
                  style={{
                    color: '#fff',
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
            {cityOpen ? (
              <Box
                style={{
                  position: 'absolute',
                  inset: 0,
                  zIndex: 250,
                }}
              >
                <Shade
                  onPress={shutCity}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    backgroundColor: 'rgba(0,0,0,.62)',
                    animation: 'fade .25s ease-out',
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                />
                <Box
                  label="Choose your city"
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
                    animation: 'sheet .38s cubic-bezier(.2,.8,.2,1)',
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
                      marginBottom: 4,
                      color: '#fff',
                      fontSize: 22,
                      fontWeight: '600',
                      letterSpacing: -0.26,
                    }}
                  >
                    Choose your city
                  </T>
                  <T
                    style={{
                      marginHorizontal: 4,
                      marginBottom: 14,
                      color: '#A8A8A8',
                      fontSize: 15,
                    }}
                  >
                    We’re live in Pune. More cities are on the way.
                  </T>
                  <Box
                    style={{
                      borderRadius: 20,
                      backgroundColor: '#1C1C1C',
                      overflow: 'hidden',
                    }}
                  >
                    {cities.map((c: Sample, i: Sample) => (
                      <Tap
                        key={i}
                        onPress={c.go}
                        on={c.mark}
                        style={{
                          width: '100%',
                          minHeight: 62,
                          alignItems: 'center',
                          gap: 14,
                          paddingHorizontal: 16,
                          borderBottomWidth: 1,
                          borderBottomColor: 'rgba(255,255,255,.07)',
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
                              fontWeight: '600',
                            }}
                          >
                            {c.n}
                          </T>
                          <T
                            style={{
                              marginTop: 2,
                              color: '#A8A8A8',
                              textAlign: 'left',
                              fontSize: 14,
                            }}
                          >
                            {c.t}
                          </T>
                        </Box>
                        {c.live ? (
                          <Box
                            style={{
                              height: 26,
                              paddingHorizontal: 10,
                              borderRadius: 13,
                              backgroundColor: 'rgba(61,220,151,.16)',
                              alignItems: 'center',
                              flexDirection: 'row',
                              boxSizing: 'content-box',
                              flexShrink: 1,
                            }}
                          >
                            <T
                              style={{
                                color: '#3DDC97',
                                textAlign: 'left',
                                fontSize: 13,
                                fontWeight: '600',
                                flexShrink: 1,
                              }}
                            >
                              Live
                            </T>
                          </Box>
                        ) : null}
                        {c.on ? <Icon name="check" size={22} color="#FF4400" weight={2.4} /> : null}
                      </Tap>
                    ))}
                  </Box>
                </Box>
              </Box>
            ) : null}
            {sceneOn ? (
              <Box
                style={{
                  position: 'absolute',
                  inset: 0,
                  zIndex: 260,
                  backgroundColor: '#000',
                  animation: 'fade .28s ease-out',
                }}
              >
                <Search q={sceneQ} back={shutScene} />
              </Box>
            ) : null}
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
            height: 820,
            background:
              'radial-gradient(120% 62% at 50% 46%,rgba(255,68,0,.42),rgba(0,0,0,0) 100%)',
          }}
        />
        <Box
          style={{
            paddingTop: safeTop(58),
            gap: 16,
          }}
        >
          <Box
            style={{
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: 16,
              flexDirection: 'row',
            }}
          >
            <Box
              style={{
                flexShrink: 1,
              }}
            >
              <T
                style={{
                  color: '#C8C8C8',
                  fontSize: 14,
                }}
              >
                Evening, Aayush
              </T>
              <Tap
                label={`City, ${city}. Change city`}
                onPress={openCity}
                style={{
                  paddingVertical: 2,
                  alignItems: 'center',
                  gap: 6,
                  flexDirection: 'row',
                  alignSelf: 'flex-start',
                }}
              >
                <Icon name="pin" size={22} color="#FF4400" weight={2.2} />
                <T
                  style={{
                    color: '#fff',
                    fontSize: 28,
                    lineHeight: 30.8,
                    fontWeight: '600',
                    letterSpacing: -0.39,
                    flexShrink: 1,
                  }}
                >
                  {city}
                </T>
                <Icon name="down" size={18} color="#C8C8C8" weight={2.4} />
              </Tap>
            </Box>
            <Box
              style={{
                gap: 8,
                flexDirection: 'row',
                flexShrink: 1,
              }}
            >
              <Tap
                label="Saved events"
                to="Saved"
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
                <Icon name="heart" size={21} />
              </Tap>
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
          </Box>
          <Box
            style={{
              marginHorizontal: 16,
              height: 50,
              borderRadius: 25,
              backgroundColor: 'rgba(255,255,255,.12)',
              alignItems: 'center',
              paddingRight: 3,
              paddingLeft: 17,
              gap: 10,
              flexDirection: 'row',
              boxSizing: 'content-box',
            }}
          >
            <Icon name="search" size={20} color="#C8C8C8" />
            <Tap
              to="Search"
              style={{
                flex: 1,
                height: 50,
                alignItems: 'center',
                flexDirection: 'row',
              }}
            >
              <T
                style={{
                  color: '#A8A8A8',
                  fontSize: 16,
                  flexShrink: 1,
                }}
              >
                What are you in the mood for?
              </T>
            </Tap>
            <Tap
              label="Filters"
              to="Filters"
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row',
              }}
            >
              <Icon name="filters" size={21} />
            </Tap>
          </Box>
          {live ? (
            <>
              <Scroll
                label="Quick filters"
                across
                style={{
                  marginTop: -14,
                  marginBottom: -26,
                }}
                inside={{
                  gap: 8,
                  paddingTop: 14,
                  paddingHorizontal: 16,
                  paddingBottom: 26,
                  flexDirection: 'row',
                }}
              >
                {chips.map((k: Sample, i: Sample) => (
                  <Tap
                    key={i}
                    onPress={k.go}
                    on={k.sel}
                    role="tab"
                    style={{
                      height: 40,
                      paddingHorizontal: 16,
                      borderRadius: 20,
                      background: k.bg,
                      transition: 'background .2s,color .2s',
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}
                  >
                    <T
                      lines={1}
                      style={{
                        color: k.c,
                        fontSize: 14,
                        fontWeight: '600',
                      }}
                    >
                      {k.n}
                    </T>
                  </Tap>
                ))}
              </Scroll>
              <Deck index={i} onIndex={go} round fan top={10}>
                <>
                  <Img
                    src="img/poster-laser-church.jpg"
                    at="50% 60%"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                    }}
                  />
                  <T
                    quiet
                    style={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      top: 78,
                      color: '#C9FFD3',
                      fontFamily: 'Jacquard24',
                      fontSize: 91,
                      lineHeight: 67.3,
                      textAlign: 'center',
                      textShadow: '0 0 22px #00C94B',
                    }}
                  >
                    Laser
                    {'\n'}
                    Church
                  </T>
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background:
                        'linear-gradient(180deg,rgba(0,0,0,.25),rgba(0,0,0,0) 25%,rgba(0,0,0,0) 52%,rgba(0,0,0,.94) 82%)',
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      left: 14,
                      top: 14,
                      height: 32,
                      paddingHorizontal: 13,
                      borderRadius: 16,
                      backgroundColor: 'rgba(0,0,0,.72)',
                      alignItems: 'center',
                      flexDirection: 'row',
                      boxSizing: 'content-box',
                    }}
                  >
                    <T
                      style={{
                        color: '#fff',
                        fontSize: 13,
                        fontWeight: '600',
                        flexShrink: 1,
                      }}
                    >
                      Fri, 18 Dec
                    </T>
                  </Box>
                  <Box
                    style={{
                      position: 'absolute',
                      left: 18,
                      right: 18,
                      bottom: 18,
                      alignItems: 'flex-end',
                      justifyContent: 'space-between',
                      flexDirection: 'row',
                    }}
                  >
                    <Box
                      style={{
                        flexShrink: 1,
                      }}
                    >
                      <T
                        style={{
                          color: '#fff',
                          fontSize: 23,
                          lineHeight: 25.3,
                          fontWeight: '600',
                          letterSpacing: -0.28,
                        }}
                      >
                        Laser Church
                      </T>
                      <T
                        style={{
                          marginTop: 5,
                          color: '#D6D6D6',
                          fontSize: 14,
                        }}
                      >
                        Bunker X, Pune
                      </T>
                      <T
                        style={{
                          marginTop: 9,
                          color: '#FF4400',
                          fontSize: 16,
                          fontWeight: '600',
                        }}
                      >
                        ₹799
                      </T>
                    </Box>
                    <Box
                      style={{
                        flexDirection: 'row',
                        flexShrink: 1,
                      }}
                    >
                      <Box
                        style={{
                          width: 30,
                          height: 30,
                          borderRadius: '50%',
                          overflow: 'hidden',
                          marginLeft: 0,
                          boxShadow: '0 0 0 2px #0B0B0B',
                          zIndex: 9,
                        }}
                      >
                        <Box
                          style={{
                            filter: 'grayscale(1) contrast(1.3) brightness(1.15)',
                          }}
                        >
                          <Box
                            style={{
                              width: 30,
                              height: 30,
                              borderRadius: '50%',
                              overflow: 'hidden',
                            }}
                          >
                            <Svg width={30} height={30} viewBox="0 0 100 100" color="#fff">
                              <Rect width={100} height={100} fill="#F4F4F4" />
                              <Path d="M10 104C12 80 34 77 50 77S88 80 90 104Z" fill="#141414" />
                              <Path d="M42 62H58V78C58 84 42 84 42 78Z" fill="#E0A77E" />
                              <Path
                                d="M42 66C46 70 54 70 58 66V71C54 74 46 74 42 71Z"
                                fill="#000"
                                opacity={0.18}
                              />
                              <Rect x={30} y={24} width={40} height={46} rx={20} fill="#E0A77E" />
                              <Path d="M28 38C28 13 72 13 72 38Z" fill="#141414" />
                              <Rect x={24} y={35} width={40} height={7} rx={3.5} fill="#141414" />
                              <Circle cx={50} cy={28} r={5} fill="#FF4400" />
                              <Circle cx={42} cy={47} r={2.6} fill="#140B08" />
                              <Circle cx={58} cy={47} r={2.6} fill="#140B08" />
                              <Path
                                d="M44 59C47 63 53 63 56 59"
                                fill="none"
                                stroke="#3A1510"
                                strokeWidth={2.4}
                                strokeLinecap="round"
                              />
                            </Svg>
                          </Box>
                        </Box>
                        <Box
                          style={{
                            position: 'absolute',
                            inset: 0,
                            backgroundColor: '#FFFFFF',
                            mixBlendMode: 'multiply',
                          }}
                        />
                      </Box>
                      <Box
                        style={{
                          width: 30,
                          height: 30,
                          borderRadius: '50%',
                          overflow: 'hidden',
                          marginLeft: -8,
                          boxShadow: '0 0 0 2px #0B0B0B',
                          zIndex: 8,
                        }}
                      >
                        <Box
                          style={{
                            filter: 'grayscale(1) contrast(1.3) brightness(1.15)',
                          }}
                        >
                          <Box
                            style={{
                              width: 30,
                              height: 30,
                              borderRadius: '50%',
                              overflow: 'hidden',
                            }}
                          >
                            <Svg width={30} height={30} viewBox="0 0 100 100" color="#fff">
                              <Rect width={100} height={100} fill="#F4F4F4" />
                              <Path d="M10 104C12 80 34 77 50 77S88 80 90 104Z" fill="#0F8A5F" />
                              <Path d="M42 62H58V78C58 84 42 84 42 78Z" fill="#B5764C" />
                              <Path
                                d="M42 66C46 70 54 70 58 66V71C54 74 46 74 42 71Z"
                                fill="#000"
                                opacity={0.18}
                              />
                              <Rect x={30} y={24} width={40} height={46} rx={20} fill="#B5764C" />
                              <Path
                                d="M29 43C24 14 60 12 68 22C75 26 72 36 71 43C68 34 62 31 52 32C42 33 33 33 29 43Z"
                                fill="#15100E"
                              />
                              <Circle cx={42} cy={47} r={2.6} fill="#140B08" />
                              <Circle cx={58} cy={47} r={2.6} fill="#140B08" />
                              <G fill="none" stroke="#0A0A0A" strokeWidth={2.2}>
                                <Circle cx={41} cy={47} r={7} />
                                <Circle cx={59} cy={47} r={7} />
                                <Path d="M48 47h4" />
                              </G>
                              <Path d="M43 59C46 65 54 65 57 59Z" fill="#fff" />
                            </Svg>
                          </Box>
                        </Box>
                        <Box
                          style={{
                            position: 'absolute',
                            inset: 0,
                            backgroundColor: '#FF4400',
                            mixBlendMode: 'multiply',
                          }}
                        />
                      </Box>
                    </Box>
                  </Box>
                  {on0 ? (
                    <Tap
                      label="Open Laser Church"
                      onPress={() => openEv('laser')}
                      style={{
                        position: 'absolute',
                        inset: 0,
                        zIndex: 4,
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}
                    />
                  ) : null}
                  {off0 ? (
                    <Tap
                      label="Show Laser Church"
                      onPress={go0}
                      style={{
                        position: 'absolute',
                        inset: 0,
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}
                    />
                  ) : null}
                </>
                <>
                  <Img
                    src="img/poster-red-lamp.jpg"
                    at="50% 0%"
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
                      top: 117,
                      transform: 'scaleY(1.12)',
                      transformOrigin: '50% 0',
                      color: '#FFE3DB',
                      fontFamily: 'SixCaps',
                      fontSize: 145,
                      lineHeight: 145,
                      textAlign: 'center',
                      textShadow: '0 0 24px rgba(255,60,60,.8)',
                    }}
                  >
                    RED LAMP
                  </T>
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background:
                        'linear-gradient(180deg,rgba(0,0,0,.25),rgba(0,0,0,0) 25%,rgba(0,0,0,0) 52%,rgba(0,0,0,.94) 82%)',
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      left: 14,
                      top: 14,
                      height: 32,
                      paddingHorizontal: 13,
                      borderRadius: 16,
                      backgroundColor: 'rgba(0,0,0,.72)',
                      alignItems: 'center',
                      flexDirection: 'row',
                      boxSizing: 'content-box',
                    }}
                  >
                    <T
                      style={{
                        color: '#fff',
                        fontSize: 13,
                        fontWeight: '600',
                        flexShrink: 1,
                      }}
                    >
                      Sat, 19 Dec
                    </T>
                  </Box>
                  <Box
                    style={{
                      position: 'absolute',
                      left: 18,
                      right: 18,
                      bottom: 18,
                      alignItems: 'flex-end',
                      justifyContent: 'space-between',
                      flexDirection: 'row',
                    }}
                  >
                    <Box
                      style={{
                        flexShrink: 1,
                      }}
                    >
                      <T
                        style={{
                          color: '#fff',
                          fontSize: 23,
                          lineHeight: 25.3,
                          fontWeight: '600',
                          letterSpacing: -0.28,
                        }}
                      >
                        Red Lamp
                      </T>
                      <T
                        style={{
                          marginTop: 5,
                          color: '#D6D6D6',
                          fontSize: 14,
                        }}
                      >
                        The Basement, Pune
                      </T>
                      <T
                        style={{
                          marginTop: 9,
                          color: '#FF4400',
                          fontSize: 16,
                          fontWeight: '600',
                        }}
                      >
                        ₹899
                      </T>
                    </Box>
                    <Box
                      style={{
                        flexDirection: 'row',
                        flexShrink: 1,
                      }}
                    >
                      <Box
                        style={{
                          width: 30,
                          height: 30,
                          borderRadius: '50%',
                          overflow: 'hidden',
                          marginLeft: 0,
                          boxShadow: '0 0 0 2px #0B0B0B',
                          zIndex: 9,
                        }}
                      >
                        <Box
                          style={{
                            filter: 'grayscale(1) contrast(1.3) brightness(1.15)',
                          }}
                        >
                          <Box
                            style={{
                              width: 30,
                              height: 30,
                              borderRadius: '50%',
                              overflow: 'hidden',
                            }}
                          >
                            <Svg width={30} height={30} viewBox="0 0 100 100" color="#fff">
                              <Rect width={100} height={100} fill="#F4F4F4" />
                              <Path d="M24 46C22 14 78 14 76 46L80 84H20Z" fill="#1B0F0C" />
                              <Path d="M10 104C12 80 34 77 50 77S88 80 90 104Z" fill="#FFF0D9" />
                              <Path d="M42 62H58V78C58 84 42 84 42 78Z" fill="#9A5B3A" />
                              <Path
                                d="M42 66C46 70 54 70 58 66V71C54 74 46 74 42 71Z"
                                fill="#000"
                                opacity={0.18}
                              />
                              <Rect x={30} y={24} width={40} height={46} rx={20} fill="#9A5B3A" />
                              <Path
                                d="M29 46C30 34 42 32 52 25C58 32 70 34 71 46C76 12 24 12 29 46Z"
                                fill="#1B0F0C"
                              />
                              <Path
                                d="M31 42H69V46C69 54 54 54 52 46H48C46 54 31 54 31 46Z"
                                fill="#0A0A0A"
                              />
                              <Path
                                d="M35 45l6 0M56 45l6 0"
                                stroke="#fff"
                                strokeWidth={2}
                                strokeLinecap="round"
                                opacity={0.8}
                              />
                              <Path d="M43 59C46 65 54 65 57 59Z" fill="#fff" />
                            </Svg>
                          </Box>
                        </Box>
                        <Box
                          style={{
                            position: 'absolute',
                            inset: 0,
                            backgroundColor: '#FF4400',
                            mixBlendMode: 'multiply',
                          }}
                        />
                      </Box>
                      <Box
                        style={{
                          width: 30,
                          height: 30,
                          borderRadius: '50%',
                          overflow: 'hidden',
                          marginLeft: -8,
                          boxShadow: '0 0 0 2px #0B0B0B',
                          zIndex: 8,
                        }}
                      >
                        <Box
                          style={{
                            filter: 'grayscale(1) contrast(1.3) brightness(1.15)',
                          }}
                        >
                          <Box
                            style={{
                              width: 30,
                              height: 30,
                              borderRadius: '50%',
                              overflow: 'hidden',
                            }}
                          >
                            <Svg width={30} height={30} viewBox="0 0 100 100" color="#fff">
                              <Rect width={100} height={100} fill="#F4F4F4" />
                              <Path d="M10 104C12 80 34 77 50 77S88 80 90 104Z" fill="#1B2BD6" />
                              <Path d="M42 62H58V78C58 84 42 84 42 78Z" fill="#C98A5E" />
                              <Path
                                d="M42 66C46 70 54 70 58 66V71C54 74 46 74 42 71Z"
                                fill="#000"
                                opacity={0.18}
                              />
                              <Rect x={30} y={24} width={40} height={46} rx={20} fill="#C98A5E" />
                              <Circle cx={28} cy={36} r={9.5} fill="#2A1710" />
                              <Circle cx={33} cy={25} r={9.5} fill="#2A1710" />
                              <Circle cx={43} cy={19} r={9.5} fill="#2A1710" />
                              <Circle cx={55} cy={18} r={9.5} fill="#2A1710" />
                              <Circle cx={66} cy={24} r={9.5} fill="#2A1710" />
                              <Circle cx={72} cy={35} r={9.5} fill="#2A1710" />
                              <Circle cx={48} cy={27} r={9.5} fill="#2A1710" />
                              <Circle cx={60} cy={28} r={9.5} fill="#2A1710" />
                              <Circle cx={37} cy={32} r={9.5} fill="#2A1710" />
                              <Circle cx={42} cy={47} r={2.6} fill="#140B08" />
                              <Circle cx={58} cy={47} r={2.6} fill="#140B08" />
                              <Path
                                d="M44 59C47 63 53 63 56 59"
                                fill="none"
                                stroke="#3A1510"
                                strokeWidth={2.4}
                                strokeLinecap="round"
                              />
                              <Path
                                d="M27 46C25 8 75 8 73 46"
                                fill="none"
                                stroke="#F4F4F4"
                                strokeWidth={5}
                              />
                              <Rect x={21} y={40} width={10} height={18} rx={5} fill="#FF4400" />
                              <Rect x={69} y={40} width={10} height={18} rx={5} fill="#FF4400" />
                            </Svg>
                          </Box>
                        </Box>
                        <Box
                          style={{
                            position: 'absolute',
                            inset: 0,
                            backgroundColor: '#FFFFFF',
                            mixBlendMode: 'multiply',
                          }}
                        />
                      </Box>
                      <Box
                        style={{
                          width: 30,
                          height: 30,
                          borderRadius: '50%',
                          overflow: 'hidden',
                          marginLeft: -8,
                          boxShadow: '0 0 0 2px #0B0B0B',
                          zIndex: 7,
                        }}
                      >
                        <Box
                          style={{
                            filter: 'grayscale(1) contrast(1.3) brightness(1.15)',
                          }}
                        >
                          <Box
                            style={{
                              width: 30,
                              height: 30,
                              borderRadius: '50%',
                              overflow: 'hidden',
                            }}
                          >
                            <Svg width={30} height={30} viewBox="0 0 100 100" color="#fff">
                              <Rect width={100} height={100} fill="#F4F4F4" />
                              <Circle cx={50} cy={13} r={11} fill="#100B0B" />
                              <Path d="M10 104C12 80 34 77 50 77S88 80 90 104Z" fill="#FF3B8D" />
                              <Path d="M42 62H58V78C58 84 42 84 42 78Z" fill="#7A4630" />
                              <Path
                                d="M42 66C46 70 54 70 58 66V71C54 74 46 74 42 71Z"
                                fill="#000"
                                opacity={0.18}
                              />
                              <Rect x={30} y={24} width={40} height={46} rx={20} fill="#7A4630" />
                              <Path
                                d="M29 44C26 14 74 14 71 44C66 31 34 31 29 44Z"
                                fill="#100B0B"
                              />
                              <Circle cx={42} cy={47} r={2.6} fill="#140B08" />
                              <Circle cx={58} cy={47} r={2.6} fill="#140B08" />
                              <Path d="M43 59C46 65 54 65 57 59Z" fill="#fff" />
                              <G fill="none" stroke="#FFD34D" strokeWidth={2.4}>
                                <Circle cx={29} cy={59} r={5} />
                                <Circle cx={71} cy={59} r={5} />
                              </G>
                            </Svg>
                          </Box>
                        </Box>
                        <Box
                          style={{
                            position: 'absolute',
                            inset: 0,
                            backgroundColor: '#FF8A5C',
                            mixBlendMode: 'multiply',
                          }}
                        />
                      </Box>
                    </Box>
                  </Box>
                  {on1 ? (
                    <Tap
                      label="Open Red Lamp"
                      to="Event"
                      style={{
                        position: 'absolute',
                        inset: 0,
                      }}
                    />
                  ) : null}
                  {off1 ? (
                    <Tap
                      label="Show Red Lamp"
                      onPress={go1}
                      style={{
                        position: 'absolute',
                        inset: 0,
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}
                    />
                  ) : null}
                </>
                <>
                  <Img
                    src="img/poster-gold-rush.jpg"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                    }}
                  />
                  <T
                    quiet
                    style={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      top: 156,
                      color: '#FFE39A',
                      fontFamily: 'GravitasOne',
                      fontSize: 70,
                      lineHeight: 64.4,
                      textAlign: 'center',
                    }}
                  >
                    Gold
                    {'\n'}
                    Rush
                  </T>
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background:
                        'linear-gradient(180deg,rgba(0,0,0,.25),rgba(0,0,0,0) 25%,rgba(0,0,0,0) 52%,rgba(0,0,0,.94) 82%)',
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      left: 14,
                      top: 14,
                      height: 32,
                      paddingHorizontal: 13,
                      borderRadius: 16,
                      backgroundColor: 'rgba(0,0,0,.72)',
                      alignItems: 'center',
                      flexDirection: 'row',
                      boxSizing: 'content-box',
                    }}
                  >
                    <T
                      style={{
                        color: '#fff',
                        fontSize: 13,
                        fontWeight: '600',
                        flexShrink: 1,
                      }}
                    >
                      Sun, 20 Dec
                    </T>
                  </Box>
                  <Box
                    style={{
                      position: 'absolute',
                      left: 18,
                      right: 18,
                      bottom: 18,
                      alignItems: 'flex-end',
                      justifyContent: 'space-between',
                      flexDirection: 'row',
                    }}
                  >
                    <Box
                      style={{
                        flexShrink: 1,
                      }}
                    >
                      <T
                        style={{
                          color: '#fff',
                          fontSize: 23,
                          lineHeight: 25.3,
                          fontWeight: '600',
                          letterSpacing: -0.28,
                        }}
                      >
                        Gold Rush
                      </T>
                      <T
                        style={{
                          marginTop: 5,
                          color: '#D6D6D6',
                          fontSize: 14,
                        }}
                      >
                        Kila Hall, Pune
                      </T>
                      <T
                        style={{
                          marginTop: 9,
                          color: '#FF4400',
                          fontSize: 16,
                          fontWeight: '600',
                        }}
                      >
                        Guestlist
                      </T>
                    </Box>
                    <Box
                      style={{
                        flexDirection: 'row',
                        flexShrink: 1,
                      }}
                    >
                      <Box
                        style={{
                          width: 30,
                          height: 30,
                          borderRadius: '50%',
                          overflow: 'hidden',
                          marginLeft: 0,
                          boxShadow: '0 0 0 2px #0B0B0B',
                          zIndex: 9,
                        }}
                      >
                        <Box
                          style={{
                            filter: 'grayscale(1) contrast(1.3) brightness(1.15)',
                          }}
                        >
                          <Box
                            style={{
                              width: 30,
                              height: 30,
                              borderRadius: '50%',
                              overflow: 'hidden',
                            }}
                          >
                            <Svg width={30} height={30} viewBox="0 0 100 100" color="#fff">
                              <Rect width={100} height={100} fill="#F4F4F4" />
                              <Path d="M10 104C12 80 34 77 50 77S88 80 90 104Z" fill="#141414" />
                              <Path d="M42 62H58V78C58 84 42 84 42 78Z" fill="#E0A77E" />
                              <Path
                                d="M42 66C46 70 54 70 58 66V71C54 74 46 74 42 71Z"
                                fill="#000"
                                opacity={0.18}
                              />
                              <Rect x={30} y={24} width={40} height={46} rx={20} fill="#E0A77E" />
                              <Path d="M28 38C28 13 72 13 72 38Z" fill="#141414" />
                              <Rect x={24} y={35} width={40} height={7} rx={3.5} fill="#141414" />
                              <Circle cx={50} cy={28} r={5} fill="#FF4400" />
                              <Circle cx={42} cy={47} r={2.6} fill="#140B08" />
                              <Circle cx={58} cy={47} r={2.6} fill="#140B08" />
                              <Path
                                d="M44 59C47 63 53 63 56 59"
                                fill="none"
                                stroke="#3A1510"
                                strokeWidth={2.4}
                                strokeLinecap="round"
                              />
                            </Svg>
                          </Box>
                        </Box>
                        <Box
                          style={{
                            position: 'absolute',
                            inset: 0,
                            backgroundColor: '#FFFFFF',
                            mixBlendMode: 'multiply',
                          }}
                        />
                      </Box>
                      <Box
                        style={{
                          width: 30,
                          height: 30,
                          borderRadius: '50%',
                          overflow: 'hidden',
                          marginLeft: -8,
                          boxShadow: '0 0 0 2px #0B0B0B',
                          zIndex: 8,
                        }}
                      >
                        <Box
                          style={{
                            filter: 'grayscale(1) contrast(1.3) brightness(1.15)',
                          }}
                        >
                          <Box
                            style={{
                              width: 30,
                              height: 30,
                              borderRadius: '50%',
                              overflow: 'hidden',
                            }}
                          >
                            <Svg width={30} height={30} viewBox="0 0 100 100" color="#fff">
                              <Rect width={100} height={100} fill="#F4F4F4" />
                              <Path d="M10 104C12 80 34 77 50 77S88 80 90 104Z" fill="#0F8A5F" />
                              <Path d="M42 62H58V78C58 84 42 84 42 78Z" fill="#B5764C" />
                              <Path
                                d="M42 66C46 70 54 70 58 66V71C54 74 46 74 42 71Z"
                                fill="#000"
                                opacity={0.18}
                              />
                              <Rect x={30} y={24} width={40} height={46} rx={20} fill="#B5764C" />
                              <Path
                                d="M29 43C24 14 60 12 68 22C75 26 72 36 71 43C68 34 62 31 52 32C42 33 33 33 29 43Z"
                                fill="#15100E"
                              />
                              <Circle cx={42} cy={47} r={2.6} fill="#140B08" />
                              <Circle cx={58} cy={47} r={2.6} fill="#140B08" />
                              <G fill="none" stroke="#0A0A0A" strokeWidth={2.2}>
                                <Circle cx={41} cy={47} r={7} />
                                <Circle cx={59} cy={47} r={7} />
                                <Path d="M48 47h4" />
                              </G>
                              <Path d="M43 59C46 65 54 65 57 59Z" fill="#fff" />
                            </Svg>
                          </Box>
                        </Box>
                        <Box
                          style={{
                            position: 'absolute',
                            inset: 0,
                            backgroundColor: '#FF4400',
                            mixBlendMode: 'multiply',
                          }}
                        />
                      </Box>
                    </Box>
                  </Box>
                  {on2 ? (
                    <Tap
                      label="Open Gold Rush"
                      onPress={() => openEv('gold')}
                      style={{
                        position: 'absolute',
                        inset: 0,
                        zIndex: 4,
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}
                    />
                  ) : null}
                  {off2 ? (
                    <Tap
                      label="Show Gold Rush"
                      onPress={go2}
                      style={{
                        position: 'absolute',
                        inset: 0,
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}
                    />
                  ) : null}
                </>
                <>
                  <Img
                    src="img/poster-disco-inferno.jpg"
                    at="30% 0%"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                    }}
                  />
                  <T
                    quiet
                    style={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      top: 94,
                      color: '#FFC2EC',
                      fontFamily: 'Monoton',
                      fontSize: 45,
                      lineHeight: 47.3,
                      textAlign: 'center',
                      textShadow: '0 0 18px #FF3FB4',
                    }}
                  >
                    DISCO
                    {'\n'}
                    INFERNO
                  </T>
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background:
                        'linear-gradient(180deg,rgba(0,0,0,.25),rgba(0,0,0,0) 25%,rgba(0,0,0,0) 52%,rgba(0,0,0,.94) 82%)',
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      left: 14,
                      top: 14,
                      height: 32,
                      paddingHorizontal: 13,
                      borderRadius: 16,
                      backgroundColor: 'rgba(0,0,0,.72)',
                      alignItems: 'center',
                      flexDirection: 'row',
                      boxSizing: 'content-box',
                    }}
                  >
                    <T
                      style={{
                        color: '#fff',
                        fontSize: 13,
                        fontWeight: '600',
                        flexShrink: 1,
                      }}
                    >
                      Thu, 31 Dec
                    </T>
                  </Box>
                  <Box
                    style={{
                      position: 'absolute',
                      left: 18,
                      right: 18,
                      bottom: 18,
                      alignItems: 'flex-end',
                      justifyContent: 'space-between',
                      flexDirection: 'row',
                    }}
                  >
                    <Box
                      style={{
                        flexShrink: 1,
                      }}
                    >
                      <T
                        style={{
                          color: '#fff',
                          fontSize: 23,
                          lineHeight: 25.3,
                          fontWeight: '600',
                          letterSpacing: -0.28,
                        }}
                      >
                        Disco Inferno
                      </T>
                      <T
                        style={{
                          marginTop: 5,
                          color: '#D6D6D6',
                          fontSize: 14,
                        }}
                      >
                        Glasshouse, Pune
                      </T>
                      <T
                        style={{
                          marginTop: 9,
                          color: '#FF4400',
                          fontSize: 16,
                          fontWeight: '600',
                        }}
                      >
                        ₹1,999
                      </T>
                    </Box>
                    <Box
                      style={{
                        flexDirection: 'row',
                        flexShrink: 1,
                      }}
                    >
                      <Box
                        style={{
                          width: 30,
                          height: 30,
                          borderRadius: '50%',
                          overflow: 'hidden',
                          marginLeft: 0,
                          boxShadow: '0 0 0 2px #0B0B0B',
                          zIndex: 9,
                        }}
                      >
                        <Box
                          style={{
                            filter: 'grayscale(1) contrast(1.3) brightness(1.15)',
                          }}
                        >
                          <Box
                            style={{
                              width: 30,
                              height: 30,
                              borderRadius: '50%',
                              overflow: 'hidden',
                            }}
                          >
                            <Svg width={30} height={30} viewBox="0 0 100 100" color="#fff">
                              <Rect width={100} height={100} fill="#F4F4F4" />
                              <Path d="M24 46C22 14 78 14 76 46L80 84H20Z" fill="#1B0F0C" />
                              <Path d="M10 104C12 80 34 77 50 77S88 80 90 104Z" fill="#FFF0D9" />
                              <Path d="M42 62H58V78C58 84 42 84 42 78Z" fill="#9A5B3A" />
                              <Path
                                d="M42 66C46 70 54 70 58 66V71C54 74 46 74 42 71Z"
                                fill="#000"
                                opacity={0.18}
                              />
                              <Rect x={30} y={24} width={40} height={46} rx={20} fill="#9A5B3A" />
                              <Path
                                d="M29 46C30 34 42 32 52 25C58 32 70 34 71 46C76 12 24 12 29 46Z"
                                fill="#1B0F0C"
                              />
                              <Path
                                d="M31 42H69V46C69 54 54 54 52 46H48C46 54 31 54 31 46Z"
                                fill="#0A0A0A"
                              />
                              <Path
                                d="M35 45l6 0M56 45l6 0"
                                stroke="#fff"
                                strokeWidth={2}
                                strokeLinecap="round"
                                opacity={0.8}
                              />
                              <Path d="M43 59C46 65 54 65 57 59Z" fill="#fff" />
                            </Svg>
                          </Box>
                        </Box>
                        <Box
                          style={{
                            position: 'absolute',
                            inset: 0,
                            backgroundColor: '#FF4400',
                            mixBlendMode: 'multiply',
                          }}
                        />
                      </Box>
                      <Box
                        style={{
                          width: 30,
                          height: 30,
                          borderRadius: '50%',
                          overflow: 'hidden',
                          marginLeft: -8,
                          boxShadow: '0 0 0 2px #0B0B0B',
                          zIndex: 8,
                        }}
                      >
                        <Box
                          style={{
                            filter: 'grayscale(1) contrast(1.3) brightness(1.15)',
                          }}
                        >
                          <Box
                            style={{
                              width: 30,
                              height: 30,
                              borderRadius: '50%',
                              overflow: 'hidden',
                            }}
                          >
                            <Svg width={30} height={30} viewBox="0 0 100 100" color="#fff">
                              <Rect width={100} height={100} fill="#F4F4F4" />
                              <Path d="M10 104C12 80 34 77 50 77S88 80 90 104Z" fill="#1B2BD6" />
                              <Path d="M42 62H58V78C58 84 42 84 42 78Z" fill="#C98A5E" />
                              <Path
                                d="M42 66C46 70 54 70 58 66V71C54 74 46 74 42 71Z"
                                fill="#000"
                                opacity={0.18}
                              />
                              <Rect x={30} y={24} width={40} height={46} rx={20} fill="#C98A5E" />
                              <Circle cx={28} cy={36} r={9.5} fill="#2A1710" />
                              <Circle cx={33} cy={25} r={9.5} fill="#2A1710" />
                              <Circle cx={43} cy={19} r={9.5} fill="#2A1710" />
                              <Circle cx={55} cy={18} r={9.5} fill="#2A1710" />
                              <Circle cx={66} cy={24} r={9.5} fill="#2A1710" />
                              <Circle cx={72} cy={35} r={9.5} fill="#2A1710" />
                              <Circle cx={48} cy={27} r={9.5} fill="#2A1710" />
                              <Circle cx={60} cy={28} r={9.5} fill="#2A1710" />
                              <Circle cx={37} cy={32} r={9.5} fill="#2A1710" />
                              <Circle cx={42} cy={47} r={2.6} fill="#140B08" />
                              <Circle cx={58} cy={47} r={2.6} fill="#140B08" />
                              <Path
                                d="M44 59C47 63 53 63 56 59"
                                fill="none"
                                stroke="#3A1510"
                                strokeWidth={2.4}
                                strokeLinecap="round"
                              />
                              <Path
                                d="M27 46C25 8 75 8 73 46"
                                fill="none"
                                stroke="#F4F4F4"
                                strokeWidth={5}
                              />
                              <Rect x={21} y={40} width={10} height={18} rx={5} fill="#FF4400" />
                              <Rect x={69} y={40} width={10} height={18} rx={5} fill="#FF4400" />
                            </Svg>
                          </Box>
                        </Box>
                        <Box
                          style={{
                            position: 'absolute',
                            inset: 0,
                            backgroundColor: '#FFFFFF',
                            mixBlendMode: 'multiply',
                          }}
                        />
                      </Box>
                      <Box
                        style={{
                          width: 30,
                          height: 30,
                          borderRadius: '50%',
                          overflow: 'hidden',
                          marginLeft: -8,
                          boxShadow: '0 0 0 2px #0B0B0B',
                          zIndex: 7,
                        }}
                      >
                        <Box
                          style={{
                            filter: 'grayscale(1) contrast(1.3) brightness(1.15)',
                          }}
                        >
                          <Box
                            style={{
                              width: 30,
                              height: 30,
                              borderRadius: '50%',
                              overflow: 'hidden',
                            }}
                          >
                            <Svg width={30} height={30} viewBox="0 0 100 100" color="#fff">
                              <Rect width={100} height={100} fill="#F4F4F4" />
                              <Circle cx={50} cy={13} r={11} fill="#100B0B" />
                              <Path d="M10 104C12 80 34 77 50 77S88 80 90 104Z" fill="#FF3B8D" />
                              <Path d="M42 62H58V78C58 84 42 84 42 78Z" fill="#7A4630" />
                              <Path
                                d="M42 66C46 70 54 70 58 66V71C54 74 46 74 42 71Z"
                                fill="#000"
                                opacity={0.18}
                              />
                              <Rect x={30} y={24} width={40} height={46} rx={20} fill="#7A4630" />
                              <Path
                                d="M29 44C26 14 74 14 71 44C66 31 34 31 29 44Z"
                                fill="#100B0B"
                              />
                              <Circle cx={42} cy={47} r={2.6} fill="#140B08" />
                              <Circle cx={58} cy={47} r={2.6} fill="#140B08" />
                              <Path d="M43 59C46 65 54 65 57 59Z" fill="#fff" />
                              <G fill="none" stroke="#FFD34D" strokeWidth={2.4}>
                                <Circle cx={29} cy={59} r={5} />
                                <Circle cx={71} cy={59} r={5} />
                              </G>
                            </Svg>
                          </Box>
                        </Box>
                        <Box
                          style={{
                            position: 'absolute',
                            inset: 0,
                            backgroundColor: '#FF8A5C',
                            mixBlendMode: 'multiply',
                          }}
                        />
                      </Box>
                    </Box>
                  </Box>
                  {on3 ? (
                    <Tap
                      label="Open Disco Inferno"
                      onPress={() => openEv('disco')}
                      style={{
                        position: 'absolute',
                        inset: 0,
                        zIndex: 4,
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}
                    />
                  ) : null}
                  {off3 ? (
                    <Tap
                      label="Show Disco Inferno"
                      onPress={go3}
                      style={{
                        position: 'absolute',
                        inset: 0,
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}
                    />
                  ) : null}
                </>
              </Deck>
            </>
          ) : null}
        </Box>
        {loading ? (
          <Box
            label="Loading tonight’s events"
            role="status"
            style={{
              marginTop: 14,
            }}
          >
            <Box
              style={{
                gap: 8,
                paddingLeft: 16,
                flexDirection: 'row',
              }}
            >
              <Box
                wait
                style={{
                  width: 62,
                  height: 44,
                  borderRadius: 22,
                }}
              />
              <Box
                wait
                style={{
                  width: 70,
                  height: 44,
                  borderRadius: 22,
                }}
              />
              <Box
                wait
                style={{
                  width: 92,
                  height: 44,
                  borderRadius: 22,
                }}
              />
              <Box
                wait
                style={{
                  width: 96,
                  height: 44,
                  borderRadius: 22,
                }}
              />
            </Box>
            <Box
              style={{
                height: 392,
                marginTop: 10,
              }}
            >
              <Box
                wait
                style={{
                  position: 'absolute',
                  left: -176,
                  top: 27,
                  width: 278,
                  height: 338,
                  borderRadius: 26,
                  opacity: 0.5,
                }}
              />
              <Box
                wait
                style={{
                  position: 'absolute',
                  left: 56,
                  top: 0,
                  width: 278,
                  height: 392,
                  borderRadius: 26,
                }}
              />
              <Box
                wait
                style={{
                  position: 'absolute',
                  left: 288,
                  top: 27,
                  width: 278,
                  height: 338,
                  borderRadius: 26,
                  opacity: 0.5,
                }}
              />
            </Box>
            <Box
              style={{
                paddingTop: 46,
                paddingHorizontal: 16,
              }}
            >
              <Box
                wait
                style={{
                  width: 180,
                  height: 26,
                  borderRadius: 8,
                }}
              />
              <Box
                style={{
                  gap: 12,
                  marginTop: 14,
                  flexDirection: 'row',
                }}
              >
                <Box
                  wait
                  style={{
                    width: 174,
                    height: 236,
                    borderRadius: 24,
                  }}
                />
                <Box
                  wait
                  style={{
                    width: 174,
                    height: 236,
                    borderRadius: 24,
                  }}
                />
              </Box>
            </Box>
          </Box>
        ) : null}
        {stOn ? (
          <Box
            role="status"
            style={{
              marginTop: 34,
            }}
          >
            {isOff ? (
              <EmptyState
                kind="offline"
                head="You’re offline"
                text="Connect to the internet to see events. Your tickets still work without a connection."
                cta="Try again"
                go={retry}
                cta2="Open tickets"
                href2="Tickets"
              />
            ) : null}
            {isErr ? (
              <EmptyState
                kind="error"
                head="Couldn’t load events"
                text="Something went wrong on our end. Please try again."
                cta="Try again"
                go={retry}
              />
            ) : null}
            {isCity ? (
              <EmptyState
                kind="city"
                head={stHead}
                text={stText}
                cta="See events in Pune"
                go={retry}
                cta2="Change city"
                go2={openCity}
              />
            ) : null}
          </Box>
        ) : null}
        {live ? (
          <Box
            style={{
              marginTop: 46,
              gap: 40,
            }}
          >
            <Box
              style={{
                gap: 10,
              }}
            >
              <Box
                style={{
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingHorizontal: 16,
                  flexDirection: 'row',
                }}
              >
                <Box
                  style={{
                    alignItems: 'center',
                    gap: 10,
                    flexDirection: 'row',
                    flexShrink: 1,
                  }}
                >
                  <Box
                    quiet
                    style={{
                      width: 4,
                      height: 22,
                      borderRadius: 2,
                      backgroundColor: '#FF4400',
                      boxShadow: '0 0 12px rgba(255,68,0,.8)',
                    }}
                  />
                  <T
                    style={{
                      flexShrink: 1,
                      color: '#fff',
                      fontSize: 24,
                      lineHeight: 27.6,
                      fontWeight: '600',
                      letterSpacing: -0.29,
                    }}
                  >
                    Choose your{' '}
                    <T
                      style={{
                        color: '#FF4400',
                      }}
                    >
                      scene
                    </T>
                  </T>
                </Box>
                <Tap
                  to="Search"
                  style={{
                    alignItems: 'center',
                    height: 44,
                    flexDirection: 'row',
                    flexShrink: 1,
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
                    See all
                  </T>
                </Tap>
              </Box>
              <Grid
                cols={2}
                gap={10}
                style={{
                  paddingHorizontal: 16,
                }}
              >
                <Box span={99}>
                  <Tap
                    label="Bollywood"
                    onPress={() => openScene('Bollywood')}
                    style={{
                      width: screenWidth() - 32,
                      height: 148,
                      borderRadius: 24,
                      overflow: 'hidden',
                      backgroundColor: '#C4005F',
                      justifyContent: 'center',
                    }}
                  >
                    <Img
                      src="img/poster-disco-inferno.jpg"
                      at="50% 12%"
                      style={{
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                        filter: 'grayscale(1) contrast(1.25)',
                        mixBlendMode: 'luminosity',
                        opacity: 0.75,
                      }}
                    />
                    <Box
                      style={{
                        position: 'absolute',
                        inset: 0,
                        backgroundColor: '#C4005F',
                        mixBlendMode: 'color',
                      }}
                    />
                    <Box
                      style={{
                        position: 'absolute',
                        inset: 10,
                        borderRadius: 16,
                        borderWidth: 5,
                        borderColor: '#FFE08A',
                        borderStyle: 'dotted',
                        filter: 'drop-shadow(0 0 5px #FFB300)',
                      }}
                    />
                    <Box
                      style={{
                        position: 'absolute',
                        inset: 0,
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexDirection: 'row',
                      }}
                    >
                      <T
                        style={{
                          color: '#FFE9B0',
                          textAlign: 'left',
                          fontFamily: 'YatraOne',
                          fontSize: 66,
                          lineHeight: 62.7,
                          textShadow: '0 4px 0 #6B0034',
                          flexShrink: 1,
                        }}
                      >
                        Bollywood
                      </T>
                    </Box>
                  </Tap>
                </Box>
                <Tap
                  label="Techno"
                  onPress={() => openScene('Techno')}
                  style={{
                    width: (screenWidth() - 42) / 2,
                    height: 174,
                    borderRadius: 24,
                    overflow: 'hidden',
                    backgroundColor: '#00A63F',
                    justifyContent: 'center',
                  }}
                >
                  <Img
                    src="img/poster-laser-church.jpg"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      filter: 'grayscale(1) contrast(1.25)',
                      mixBlendMode: 'luminosity',
                      opacity: 0.75,
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                      backgroundColor: '#00A63F',
                      mixBlendMode: 'color',
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexDirection: 'row',
                    }}
                  >
                    <T
                      style={{
                        color: '#fff',
                        textAlign: 'left',
                        fontFamily: 'Syncopate',
                        fontSize: 27,
                        lineHeight: 25.7,
                        fontWeight: '700',
                        letterSpacing: -1.62,
                        flexShrink: 1,
                      }}
                    >
                      TECHNO
                    </T>
                  </Box>
                </Tap>
                <Tap
                  label="Hip-hop"
                  onPress={() => openScene('Hip-hop')}
                  style={{
                    width: (screenWidth() - 42) / 2,
                    height: 174,
                    borderRadius: 24,
                    overflow: 'hidden',
                    backgroundColor: '#7B2BFF',
                    justifyContent: 'center',
                  }}
                >
                  <Img
                    src="img/crowd.jpg"
                    at="50% 30%"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      filter: 'grayscale(1) contrast(1.25)',
                      mixBlendMode: 'luminosity',
                      opacity: 0.75,
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                      backgroundColor: '#7B2BFF',
                      mixBlendMode: 'color',
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                      alignItems: 'center',
                      justifyContent: 'center',
                      transform: 'rotate(-7deg)',
                      flexDirection: 'row',
                    }}
                  >
                    <T
                      style={{
                        color: '#fff',
                        textAlign: 'left',
                        fontFamily: 'SedgwickAveDisplay',
                        fontSize: 52,
                        lineHeight: 49.4,
                        flexShrink: 1,
                      }}
                    >
                      Hip-hop
                    </T>
                  </Box>
                </Tap>
                <Tap
                  label="Afrobeats"
                  onPress={() => openScene('Afrobeats')}
                  style={{
                    width: (screenWidth() - 42) / 2,
                    height: 174,
                    borderRadius: 24,
                    overflow: 'hidden',
                    backgroundColor: '#FF7A00',
                    justifyContent: 'center',
                  }}
                >
                  <Img
                    src="img/poster-gold-rush.jpg"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      filter: 'grayscale(1) contrast(1.25)',
                      mixBlendMode: 'luminosity',
                      opacity: 0.75,
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                      backgroundColor: '#FF7A00',
                      mixBlendMode: 'color',
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexDirection: 'column',
                    }}
                  >
                    <T
                      style={{
                        color: '#FFF3C9',
                        textAlign: 'center',
                        fontFamily: 'BagelFatOne',
                        fontSize: 48,
                        lineHeight: 40.8,
                        flexShrink: 1,
                      }}
                    >
                      Afro
                    </T>
                    <T
                      style={{
                        color: '#FFF3C9',
                        textAlign: 'center',
                        fontFamily: 'BagelFatOne',
                        fontSize: 48,
                        lineHeight: 40.8,
                        flexShrink: 1,
                      }}
                    >
                      beats
                    </T>
                  </Box>
                </Tap>
                <Tap
                  label="Live music"
                  onPress={() => openScene('Live')}
                  style={{
                    width: (screenWidth() - 42) / 2,
                    height: 174,
                    borderRadius: 24,
                    overflow: 'hidden',
                    backgroundColor: '#006BFF',
                    justifyContent: 'center',
                  }}
                >
                  <Img
                    src="img/poster-blue-hour.jpg"
                    at="50% 60%"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      filter: 'grayscale(1) contrast(1.25)',
                      mixBlendMode: 'luminosity',
                      opacity: 0.75,
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                      backgroundColor: '#006BFF',
                      mixBlendMode: 'color',
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                      alignItems: 'center',
                      justifyContent: 'center',
                      transform: 'scaleY(1.25)',
                      flexDirection: 'row',
                    }}
                  >
                    <T
                      style={{
                        color: '#D9F2FF',
                        textAlign: 'left',
                        fontFamily: 'Anton',
                        fontSize: 92,
                        lineHeight: 87.4,
                        flexShrink: 1,
                      }}
                    >
                      LIVE
                    </T>
                  </Box>
                </Tap>
              </Grid>
            </Box>
            <Box
              style={{
                gap: 10,
              }}
            >
              <Box
                style={{
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingHorizontal: 16,
                  flexDirection: 'row',
                }}
              >
                <Box
                  style={{
                    alignItems: 'center',
                    gap: 10,
                    flexDirection: 'row',
                    flexShrink: 1,
                  }}
                >
                  <Box
                    quiet
                    style={{
                      width: 4,
                      height: 22,
                      borderRadius: 2,
                      backgroundColor: '#FF4400',
                      boxShadow: '0 0 12px rgba(255,68,0,.8)',
                    }}
                  />
                  <T
                    style={{
                      flexShrink: 1,
                      color: '#fff',
                      fontSize: 24,
                      lineHeight: 27.6,
                      fontWeight: '600',
                      letterSpacing: -0.29,
                    }}
                  >
                    For{' '}
                    <T
                      style={{
                        color: '#FF4400',
                      }}
                    >
                      you
                    </T>
                  </T>
                </Box>
                <Tap
                  to="20"
                  style={{
                    alignItems: 'center',
                    height: 44,
                    flexDirection: 'row',
                    flexShrink: 1,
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
                    See all
                  </T>
                </Tap>
              </Box>
              {fyAny ? (
                <Scroll
                  across
                  inside={{
                    gap: 12,
                    paddingHorizontal: 16,
                    flexDirection: 'row',
                  }}
                >
                  {fy.map((c: Sample, i: Sample) => (
                    <Box
                      key={i}
                      style={{
                        width: 174,
                        height: 236,
                        borderRadius: 24,
                        overflow: 'hidden',
                        backgroundColor: '#0B0B0B',
                        boxShadow: 'inset 0 0 0 1px #000',
                        animation: 'rise2 .4s cubic-bezier(.2,.8,.2,1) backwards',
                        animationDelay: c.dl,
                      }}
                    >
                      <Img
                        src={c.img}
                        at={c.pos}
                        style={{
                          position: 'absolute',
                          left: 0,
                          top: 0,
                          width: '100%',
                          height: c.h,
                        }}
                      />
                      <Box
                        style={{
                          position: 'absolute',
                          inset: 0,
                          background:
                            'linear-gradient(180deg,rgba(11,11,11,0) 42%,rgba(11,11,11,.9) 61%,#0B0B0B 66%)',
                        }}
                      />
                      <Box
                        style={{
                          position: 'absolute',
                          left: 11,
                          top: 13,
                          minWidth: 112,
                          height: 34,
                          paddingHorizontal: 12,
                          borderRadius: 17,
                          backgroundColor: '#0B0B0B',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexDirection: 'row',
                        }}
                      >
                        <T
                          style={{
                            color: '#fff',
                            fontSize: 14,
                            fontWeight: '600',
                            flexShrink: 1,
                          }}
                        >
                          {c.date}
                        </T>
                      </Box>
                      <Box
                        style={{
                          position: 'absolute',
                          left: 14,
                          right: 10,
                          bottom: 14,
                        }}
                      >
                        <T
                          lines={1}
                          style={{
                            color: '#fff',
                            fontSize: 18,
                            lineHeight: 20.7,
                            fontWeight: '600',
                            letterSpacing: -0.18,
                          }}
                        >
                          {c.name}
                        </T>
                        <T
                          lines={1}
                          style={{
                            marginTop: 3,
                            color: '#D6D6D6',
                            fontSize: 14,
                            lineHeight: 18.2,
                          }}
                        >
                          {c.venue}, Pune
                        </T>
                        <T
                          style={{
                            marginTop: 6,
                            color: '#FF4400',
                            fontSize: 16,
                            fontWeight: '600',
                          }}
                        >
                          {c.p}
                        </T>
                      </Box>
                      <Tap
                        label={`Open ${c.name}`}
                        onPress={() => openEv(c.id)}
                        style={{
                          position: 'absolute',
                          inset: 0,
                          zIndex: 2,
                          borderRadius: 24,
                          justifyContent: 'center',
                          alignItems: 'center',
                        }}
                      />
                    </Box>
                  ))}
                </Scroll>
              ) : null}
              {fyNone ? (
                <Box
                  style={{
                    marginHorizontal: 16,
                    alignItems: 'center',
                    gap: 16,
                    height: 236,
                    paddingHorizontal: 20,
                    borderRadius: 24,
                    backgroundColor: '#0E0E0E',
                    overflow: 'hidden',
                    animation: 'rise2 .4s cubic-bezier(.2,.8,.2,1)',
                    flexDirection: 'row',
                  }}
                >
                  <Box
                    quiet
                    style={{
                      width: 96,
                      height: 150,
                      transform: 'rotate(-6deg)',
                    }}
                  >
                    <Box
                      notch={[8, 98]}
                      style={{
                        position: 'absolute',
                        inset: 0,
                        borderRadius: 12,
                        backgroundColor: '#F4EFE6',
                        boxShadow: '0 10px 24px rgba(0,0,0,.6)',
                      }}
                    />
                    <T
                      style={{
                        position: 'absolute',
                        left: 12,
                        right: 12,
                        top: 14,
                        color: '#000',
                        fontSize: 11,
                        fontWeight: '700',
                        letterSpacing: 1.54,
                      }}
                    >
                      ADMIT
                    </T>
                    <T
                      style={{
                        position: 'absolute',
                        left: 12,
                        right: 12,
                        top: 30,
                        color: '#FF4400',
                        fontSize: 34,
                        fontWeight: '700',
                        lineHeight: 30.6,
                        letterSpacing: -0.68,
                      }}
                    >
                      {fyDay}
                    </T>
                    <Box
                      style={{
                        position: 'absolute',
                        left: 10,
                        right: 10,
                        top: 98,
                      }}
                    >
                      <Dash edge="top" width={2} color="rgba(0,0,0,.25)" />
                    </Box>
                    <Box
                      style={{
                        position: 'absolute',
                        left: 12,
                        right: 12,
                        bottom: 14,
                        height: 22,
                        background:
                          'repeating-linear-gradient(90deg,#000 0 2px,transparent 2px 4px,#000 4px 5px,transparent 5px 8px)',
                        opacity: 0.18,
                      }}
                    />
                  </Box>
                  <Box
                    style={{
                      flexShrink: 1,
                    }}
                  >
                    <T
                      style={{
                        color: '#fff',
                        fontSize: 22,
                        lineHeight: 24.6,
                        fontWeight: '600',
                        letterSpacing: -0.26,
                      }}
                    >
                      {fyHead}
                    </T>
                    <T
                      style={{
                        marginTop: 8,
                        color: '#C8C8C8',
                        fontSize: 15,
                        lineHeight: 21,
                      }}
                    >
                      {fyText}
                    </T>
                    <Tap
                      onPress={fyGo}
                      style={{
                        marginTop: 14,
                        height: 44,
                        paddingHorizontal: 18,
                        borderRadius: 22,
                        backgroundColor: '#fff',
                        alignSelf: 'flex-start',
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
                        {fyBtn}
                      </T>
                    </Tap>
                  </Box>
                </Box>
              ) : null}
            </Box>
            <Box
              style={{
                gap: 10,
              }}
            >
              <Box
                style={{
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingHorizontal: 16,
                  flexDirection: 'row',
                }}
              >
                <Box
                  style={{
                    alignItems: 'center',
                    gap: 10,
                    flexDirection: 'row',
                    flexShrink: 1,
                  }}
                >
                  <Box
                    quiet
                    style={{
                      width: 4,
                      height: 22,
                      borderRadius: 2,
                      backgroundColor: '#FF4400',
                      boxShadow: '0 0 12px rgba(255,68,0,.8)',
                    }}
                  />
                  <T
                    style={{
                      flexShrink: 1,
                      color: '#fff',
                      fontSize: 24,
                      lineHeight: 27.6,
                      fontWeight: '600',
                      letterSpacing: -0.29,
                    }}
                  >
                    Top{' '}
                    <T
                      style={{
                        color: '#FF4400',
                      }}
                    >
                      venues
                    </T>
                  </T>
                </Box>
                <Tap
                  to="Hosts"
                  style={{
                    alignItems: 'center',
                    height: 44,
                    flexDirection: 'row',
                    flexShrink: 1,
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
                    See all
                  </T>
                </Tap>
              </Box>
              <Scroll
                across
                inside={{
                  gap: 18,
                  paddingVertical: 2,
                  paddingHorizontal: 16,
                  flexDirection: 'row',
                }}
              >
                <Tap
                  to="VenueBasement"
                  style={{
                    width: 112,
                  }}
                >
                  <Box
                    style={{
                      width: 112,
                      height: 112,
                      borderRadius: '50%',
                      overflow: 'hidden',
                      boxShadow: '0 0 0 1px rgba(255,255,255,.22)',
                    }}
                  >
                    <Img
                      src="img/poster-night-school.jpg"
                      at="60% 40%"
                      style={{
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                      }}
                    />
                  </Box>
                  <T
                    lines={1}
                    style={{
                      marginTop: 11,
                      color: '#fff',
                      textAlign: 'center',
                      fontSize: 16,
                      fontWeight: '600',
                      letterSpacing: -0.13,
                    }}
                  >
                    The Basement
                  </T>
                  <T
                    lines={1}
                    style={{
                      marginTop: 2,
                      color: '#B8B8B8',
                      textAlign: 'center',
                      fontSize: 14,
                    }}
                  >
                    Koregaon Park
                  </T>
                </Tap>
                <Tap
                  to="VenueKila"
                  style={{
                    width: 112,
                  }}
                >
                  <Box
                    style={{
                      width: 112,
                      height: 112,
                      borderRadius: '50%',
                      overflow: 'hidden',
                      boxShadow: '0 0 0 1px rgba(255,255,255,.22)',
                    }}
                  >
                    <Img
                      src="img/poster-gold-rush.jpg"
                      at="50% 30%"
                      style={{
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                      }}
                    />
                  </Box>
                  <T
                    lines={1}
                    style={{
                      marginTop: 11,
                      color: '#fff',
                      textAlign: 'center',
                      fontSize: 16,
                      fontWeight: '600',
                      letterSpacing: -0.13,
                    }}
                  >
                    Kila Hall
                  </T>
                  <T
                    lines={1}
                    style={{
                      marginTop: 2,
                      color: '#B8B8B8',
                      textAlign: 'center',
                      fontSize: 14,
                    }}
                  >
                    Camp
                  </T>
                </Tap>
                <Tap
                  to="VenueGlasshouse"
                  style={{
                    width: 112,
                  }}
                >
                  <Box
                    style={{
                      width: 112,
                      height: 112,
                      borderRadius: '50%',
                      overflow: 'hidden',
                      boxShadow: '0 0 0 1px rgba(255,255,255,.22)',
                    }}
                  >
                    <Img
                      src="img/poster-disco-inferno.jpg"
                      at="40% 0"
                      style={{
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                      }}
                    />
                  </Box>
                  <T
                    lines={1}
                    style={{
                      marginTop: 11,
                      color: '#fff',
                      textAlign: 'center',
                      fontSize: 16,
                      fontWeight: '600',
                      letterSpacing: -0.13,
                    }}
                  >
                    Glasshouse
                  </T>
                  <T
                    lines={1}
                    style={{
                      marginTop: 2,
                      color: '#B8B8B8',
                      textAlign: 'center',
                      fontSize: 14,
                    }}
                  >
                    Baner
                  </T>
                </Tap>
                <Tap
                  to="VenueSubstation"
                  style={{
                    width: 112,
                  }}
                >
                  <Box
                    style={{
                      width: 112,
                      height: 112,
                      borderRadius: '50%',
                      overflow: 'hidden',
                      boxShadow: '0 0 0 1px rgba(255,255,255,.22)',
                    }}
                  >
                    <Img
                      src="img/poster-laser-church.jpg"
                      at="50% 40%"
                      style={{
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                      }}
                    />
                  </Box>
                  <T
                    lines={1}
                    style={{
                      marginTop: 11,
                      color: '#fff',
                      textAlign: 'center',
                      fontSize: 16,
                      fontWeight: '600',
                      letterSpacing: -0.13,
                    }}
                  >
                    Substation
                  </T>
                  <T
                    lines={1}
                    style={{
                      marginTop: 2,
                      color: '#B8B8B8',
                      textAlign: 'center',
                      fontSize: 14,
                    }}
                  >
                    Mundhwa
                  </T>
                </Tap>
              </Scroll>
            </Box>
            <Box
              style={{
                gap: 10,
              }}
            >
              <Box
                style={{
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingHorizontal: 16,
                  flexDirection: 'row',
                }}
              >
                <Box
                  style={{
                    alignItems: 'center',
                    gap: 10,
                    flexDirection: 'row',
                    flexShrink: 1,
                  }}
                >
                  <Box
                    quiet
                    style={{
                      width: 4,
                      height: 22,
                      borderRadius: 2,
                      backgroundColor: '#FF4400',
                      boxShadow: '0 0 12px rgba(255,68,0,.8)',
                    }}
                  />
                  <T
                    style={{
                      flexShrink: 1,
                      color: '#fff',
                      fontSize: 24,
                      lineHeight: 27.6,
                      fontWeight: '600',
                      letterSpacing: -0.29,
                    }}
                  >
                    This{' '}
                    <T
                      style={{
                        color: '#FF4400',
                      }}
                    >
                      weekend
                    </T>
                  </T>
                </Box>
                <Tap
                  to="20"
                  style={{
                    alignItems: 'center',
                    height: 44,
                    flexDirection: 'row',
                    flexShrink: 1,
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
                    See all
                  </T>
                </Tap>
              </Box>
              <Scroll
                across
                inside={{
                  gap: 12,
                  paddingHorizontal: 16,
                  flexDirection: 'row',
                }}
              >
                <Box
                  style={{
                    width: 174,
                    height: 236,
                    borderRadius: 24,
                    overflow: 'hidden',
                    backgroundColor: '#0B0B0B',
                    boxShadow: 'inset 0 0 0 1px #000',
                  }}
                >
                  <Img
                    src="img/poster-red-room.jpg"
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: 0,
                      width: '100%',
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background:
                        'linear-gradient(180deg,rgba(11,11,11,0) 42%,rgba(11,11,11,.9) 61%,#0B0B0B 66%)',
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      left: 11,
                      top: 13,
                      minWidth: 112,
                      height: 34,
                      paddingHorizontal: 12,
                      borderRadius: 17,
                      backgroundColor: '#0B0B0B',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexDirection: 'row',
                    }}
                  >
                    <T
                      style={{
                        color: '#fff',
                        fontSize: 14,
                        fontWeight: '600',
                        flexShrink: 1,
                      }}
                    >
                      Fri, 18 Dec
                    </T>
                  </Box>
                  <Box
                    style={{
                      position: 'absolute',
                      left: 14,
                      right: 10,
                      bottom: 14,
                    }}
                  >
                    <T
                      lines={1}
                      style={{
                        color: '#fff',
                        fontSize: 18,
                        lineHeight: 20.7,
                        fontWeight: '600',
                        letterSpacing: -0.18,
                      }}
                    >
                      Red Room
                    </T>
                    <T
                      lines={1}
                      style={{
                        marginTop: 3,
                        color: '#D6D6D6',
                        fontSize: 14,
                        lineHeight: 18.2,
                      }}
                    >
                      Substation, Pune
                    </T>
                    <T
                      style={{
                        marginTop: 6,
                        color: '#FF4400',
                        fontSize: 16,
                        fontWeight: '600',
                      }}
                    >
                      ₹799
                    </T>
                  </Box>
                  <Tap
                    label="Open Red Room"
                    onPress={() => openEv('room')}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      zIndex: 2,
                      borderRadius: 24,
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}
                  />
                </Box>
                <Box
                  style={{
                    width: 174,
                    height: 236,
                    borderRadius: 24,
                    overflow: 'hidden',
                    backgroundColor: '#0B0B0B',
                    boxShadow: 'inset 0 0 0 1px #000',
                  }}
                >
                  <Img
                    src="img/poster-midnight-club-wide.jpg"
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: 0,
                      width: '100%',
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background:
                        'linear-gradient(180deg,rgba(11,11,11,0) 42%,rgba(11,11,11,.9) 61%,#0B0B0B 66%)',
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      left: 11,
                      top: 13,
                      minWidth: 112,
                      height: 34,
                      paddingHorizontal: 12,
                      borderRadius: 17,
                      backgroundColor: '#0B0B0B',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexDirection: 'row',
                    }}
                  >
                    <T
                      style={{
                        color: '#fff',
                        fontSize: 14,
                        fontWeight: '600',
                        flexShrink: 1,
                      }}
                    >
                      Sat, 19 Dec
                    </T>
                  </Box>
                  <Box
                    style={{
                      position: 'absolute',
                      left: 14,
                      right: 10,
                      bottom: 14,
                    }}
                  >
                    <T
                      lines={1}
                      style={{
                        color: '#fff',
                        fontSize: 18,
                        lineHeight: 20.7,
                        fontWeight: '600',
                        letterSpacing: -0.18,
                      }}
                    >
                      Midnight Club
                    </T>
                    <T
                      lines={1}
                      style={{
                        marginTop: 3,
                        color: '#D6D6D6',
                        fontSize: 14,
                        lineHeight: 18.2,
                      }}
                    >
                      District Club, Pune
                    </T>
                    <T
                      style={{
                        marginTop: 6,
                        color: '#FF4400',
                        fontSize: 16,
                        fontWeight: '600',
                      }}
                    >
                      ₹699
                    </T>
                  </Box>
                  <Tap
                    label="Open Midnight Club"
                    onPress={() => openEv('midnight')}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      zIndex: 2,
                      borderRadius: 24,
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}
                  />
                </Box>
                <Box
                  style={{
                    width: 174,
                    height: 236,
                    borderRadius: 24,
                    overflow: 'hidden',
                    backgroundColor: '#0B0B0B',
                    boxShadow: 'inset 0 0 0 1px #000',
                  }}
                >
                  <Img
                    src="img/poster-no-signal.jpg"
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: 0,
                      width: '100%',
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background:
                        'linear-gradient(180deg,rgba(11,11,11,0) 42%,rgba(11,11,11,.9) 61%,#0B0B0B 66%)',
                    }}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      left: 11,
                      top: 13,
                      minWidth: 112,
                      height: 34,
                      paddingHorizontal: 12,
                      borderRadius: 17,
                      backgroundColor: '#0B0B0B',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexDirection: 'row',
                    }}
                  >
                    <T
                      style={{
                        color: '#fff',
                        fontSize: 14,
                        fontWeight: '600',
                        flexShrink: 1,
                      }}
                    >
                      Sun, 20 Dec
                    </T>
                  </Box>
                  <Box
                    style={{
                      position: 'absolute',
                      left: 14,
                      right: 10,
                      bottom: 14,
                    }}
                  >
                    <T
                      lines={1}
                      style={{
                        color: '#fff',
                        fontSize: 18,
                        lineHeight: 20.7,
                        fontWeight: '600',
                        letterSpacing: -0.18,
                      }}
                    >
                      No Signal
                    </T>
                    <T
                      lines={1}
                      style={{
                        marginTop: 3,
                        color: '#D6D6D6',
                        fontSize: 14,
                        lineHeight: 18.2,
                      }}
                    >
                      Substation, Pune
                    </T>
                    <T
                      style={{
                        marginTop: 6,
                        color: '#FF4400',
                        fontSize: 16,
                        fontWeight: '600',
                      }}
                    >
                      ₹1,299
                    </T>
                  </Box>
                  <Tap
                    label="Open No Signal"
                    onPress={() => openEv('signal')}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      zIndex: 2,
                      borderRadius: 24,
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}
                  />
                </Box>
              </Scroll>
            </Box>
            <Box
              style={{
                gap: 10,
              }}
            >
              <Box
                style={{
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingHorizontal: 16,
                  flexDirection: 'row',
                }}
              >
                <Box
                  style={{
                    alignItems: 'center',
                    gap: 10,
                    flexDirection: 'row',
                    flexShrink: 1,
                  }}
                >
                  <Box
                    quiet
                    style={{
                      width: 4,
                      height: 22,
                      borderRadius: 2,
                      backgroundColor: '#FF4400',
                      boxShadow: '0 0 12px rgba(255,68,0,.8)',
                    }}
                  />
                  <T
                    style={{
                      flexShrink: 1,
                      color: '#fff',
                      fontSize: 24,
                      lineHeight: 27.6,
                      fontWeight: '600',
                      letterSpacing: -0.29,
                    }}
                  >
                    Near{' '}
                    <T
                      style={{
                        color: '#FF4400',
                      }}
                    >
                      you
                    </T>
                  </T>
                </Box>
                <Tap
                  to="Map"
                  style={{
                    alignItems: 'center',
                    height: 44,
                    flexDirection: 'row',
                    flexShrink: 1,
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
                    Open map
                  </T>
                </Tap>
              </Box>
              <Box
                style={{
                  marginHorizontal: 16,
                  height: 216,
                  borderRadius: 26,
                  overflow: 'hidden',
                  backgroundColor: '#131313',
                }}
              >
                <Svg
                  width={358}
                  height={220}
                  viewBox="0 0 358 220"
                  fill="none"
                  color="#fff"
                  style={{
                    position: 'absolute',
                    inset: 0,
                  }}
                >
                  <G stroke="#2E2E2E" strokeWidth={3}>
                    <Path d="M-10 60C80 40 130 110 220 80S330 20 370 40" />
                    <Path d="M-10 190C60 150 130 180 190 130S300 150 370 110" />
                    <Path d="M60-10C70 60 40 120 80 230" />
                    <Path d="M140-10C160 50 120 130 160 230" />
                    <Path d="M250-10C230 60 290 130 260 230" />
                    <Path d="M320-10C300 70 340 140 330 230" />
                    <Path d="M-10 120L370 200" />
                    <Path d="M0 20L200 230" />
                    <Path d="M180 0L360 180" />
                  </G>
                  <Path
                    d="M-10 150C70 120 110 60 190 70S290 130 370 70"
                    stroke="#222222"
                    strokeWidth={13}
                  />
                  <Circle cx={176} cy={92} r={26} fill="#FF4400" opacity={0.25} />
                  <Circle cx={176} cy={92} r={8} fill="#fff" stroke="#FF4400" strokeWidth={4} />
                </Svg>
                <Box
                  style={{
                    position: 'absolute',
                    left: 38,
                    top: 34,
                    width: 56,
                    height: 70,
                    borderRadius: 13,
                    overflow: 'hidden',
                    transform: 'rotate(-8deg)',
                    boxShadow: '0 0 0 3px #fff,0 8px 20px #000',
                  }}
                >
                  <Img
                    src="img/poster-laser-church.jpg"
                    at="50% 60%"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                    }}
                  />
                  <T
                    quiet
                    style={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      top: 14,
                      color: '#C9FFD3',
                      fontFamily: 'Jacquard24',
                      fontSize: 18,
                      lineHeight: 13.3,
                      textAlign: 'center',
                      textShadow: '0 0 22px #00C94B',
                    }}
                  >
                    Laser
                    {'\n'}
                    Church
                  </T>
                </Box>
                <Box
                  style={{
                    position: 'absolute',
                    left: 266,
                    top: 24,
                    width: 56,
                    height: 70,
                    borderRadius: 13,
                    overflow: 'hidden',
                    transform: 'rotate(8deg)',
                    boxShadow: '0 0 0 3px #fff,0 8px 20px #000',
                  }}
                >
                  <Img
                    src="img/poster-red-lamp.jpg"
                    at="50% 0%"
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
                      top: 21,
                      transform: 'scaleY(1.12)',
                      transformOrigin: '50% 0',
                      color: '#FFE3DB',
                      fontFamily: 'SixCaps',
                      fontSize: 29,
                      lineHeight: 29,
                      textAlign: 'center',
                      textShadow: '0 0 24px rgba(255,60,60,.8)',
                    }}
                  >
                    RED LAMP
                  </T>
                </Box>
                <Box
                  style={{
                    position: 'absolute',
                    left: 236,
                    top: 122,
                    width: 50,
                    height: 62,
                    borderRadius: 13,
                    overflow: 'hidden',
                    transform: 'rotate(-5deg)',
                    boxShadow: '0 0 0 3px #fff,0 8px 20px #000',
                  }}
                >
                  <Img
                    src="img/poster-gold-rush.jpg"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                    }}
                  />
                  <T
                    quiet
                    style={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      top: 24,
                      color: '#FFE39A',
                      fontFamily: 'GravitasOne',
                      fontSize: 12,
                      lineHeight: 11,
                      textAlign: 'center',
                    }}
                  >
                    Gold
                    {'\n'}
                    Rush
                  </T>
                </Box>
                <Tap
                  to="Map"
                  style={{
                    position: 'absolute',
                    left: 14,
                    bottom: 14,
                    height: 44,
                    paddingHorizontal: 18,
                    borderRadius: 22,
                    backgroundColor: '#fff',
                    alignItems: 'center',
                    gap: 8,
                    flexDirection: 'row',
                    boxSizing: 'content-box',
                  }}
                >
                  <T
                    style={{
                      color: '#000',
                      fontSize: 15,
                      fontWeight: '600',
                      flexShrink: 1,
                    }}
                  >
                    31+ events nearby{' '}
                  </T>
                  <Icon name="arrow" size={18} color="#000" />
                </Tap>
              </Box>
            </Box>
          </Box>
        ) : null}
      </Page>
    );
  }
}
