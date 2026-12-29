import { demo } from '@/data/demo';
import { Screen } from '@/screens/Screen';
import {
  Box,
  Grid,
  Icon,
  Img,
  Page,
  Scroll,
  ShareSheet,
  T,
  Tap,
  Toast,
  lettering,
  safeTop,
  openLink,
} from '@/ui';

import type { Sample } from '@/data/demo';

/** 61 Artist page */
const LAMP =
  "position:absolute;left:0;right:0;top:26px;font-family:'Six Caps';font-size:44px;color:#FFE3DB;line-height:1;transform:scaleY(1.12);transform-origin:50% 0;text-align:center;white-space:nowrap;text-shadow:0 0 6px rgba(255,60,60,.8)";
const DISCO =
  "position:absolute;left:0;right:0;top:30px;font-family:'Monoton';font-size:17px;color:#FFC2EC;line-height:1.1;text-align:center;white-space:pre-line;text-shadow:0 0 10px #FF3FB4";
const N: Sample = {
  lamp: {
    name: 'Red Lamp',
    date: 'Sat, 19 Dec',
    venue: 'The Basement',
    price: '₹899',
    img: 'img/poster-red-lamp.jpg',
    ov: true,
    ovT: 'RED LAMP',
    ovs: LAMP,
  },
  afro: {
    name: 'House of Afro',
    date: 'Fri, 25 Dec',
    venue: 'The Basement',
    price: '₹599',
    img: 'img/poster-house-of-afro.jpg',
    ov: false,
  },
  disco: {
    name: 'Disco Inferno',
    date: 'Thu, 31 Dec',
    venue: 'Glasshouse',
    price: '₹1,999',
    img: 'img/poster-disco-inferno.jpg',
    ov: true,
    ovT: 'DISCO\nINFERNO',
    ovs: DISCO,
  },
};
const P: Sample = {
  room: {
    img: 'img/poster-red-room.jpg',
    alt: 'Red Room',
    pos: '50% 0',
  },
  signal: {
    img: 'img/poster-no-signal.jpg',
    alt: 'No Signal',
    pos: '50% 0',
  },
  eclipse: {
    img: 'img/poster-eclipse.jpg',
    alt: 'Eclipse',
    pos: '50% 0',
  },
  school: {
    img: 'img/poster-night-school.jpg',
    alt: 'Night School',
    pos: '40% 40%',
    ov: true,
    ovT: 'NIGHT\nSCHOOL',
    ovs: "position:absolute;left:0;right:0;text-align:center;top:86px;font-family:'Rampart One';font-size:27px;line-height:1;color:#E6FF4F;white-space:pre-line",
  },
  neon: {
    img: 'img/poster-neon-district.jpg',
    alt: 'Neon District',
    pos: '50% 0',
  },
  hours: {
    img: 'img/poster-after-hours.jpg',
    alt: 'After Hours',
    pos: '50% 40%',
    ov: true,
    ovT: 'AFTER\nHOURS',
    ovs: "position:absolute;left:0;right:0;text-align:center;top:52px;font-family:'Rubik Glitch';font-size:27px;line-height:.95;color:#FFD0A6;white-space:pre-line",
  },
  afro: {
    img: 'img/poster-house-of-afro.jpg',
    alt: 'House of Afro',
    pos: '50% 0',
  },
  aqua: {
    img: 'img/poster-aqua-sundays.jpg',
    alt: 'Aqua Sundays',
    pos: '50% 0',
  },
  gold: {
    img: 'img/poster-gold-rush.jpg',
    alt: 'Gold Rush',
    pos: '50% 50%',
    ov: true,
    ovT: 'Gold\nRush',
    ovs: "position:absolute;left:0;right:0;text-align:center;top:44px;font-family:'Gravitas One';font-size:30px;line-height:.92;color:#FFE39A;white-space:pre-line",
  },
};
const A: Sample = {
  kaveh: {
    id: 'kaveh',
    name: 'Kaveh',
    city: 'Pune',
    img: 'img/artist-2.jpg',
    pos: '50% 30%',
    tags: 'House · Deep house · Pune',
    bio: 'Plays house to the end of the night. Resident at The Basement.',
    nights: '38',
    fol: '4.1K',
    cities: '3',
    friends: 'Kabir, Tara and 4 more friends follow',
    next: [
      ['lamp', '12:30 AM'],
      ['afro', '11 PM'],
    ],
    past: ['room', 'signal', 'eclipse', 'school', 'neon', 'hours'],
  },
  ishaan: {
    id: 'ishaan',
    name: 'Ishaan V',
    city: 'Pune',
    img: 'img/artist-1.jpg',
    pos: '50% 30%',
    tags: 'Disco · House · Pune',
    bio: 'Slow disco and edits for the first hours of the night.',
    nights: '21',
    fol: '1.8K',
    cities: '2',
    friends: 'Kabir and 2 more friends follow',
    next: [
      ['lamp', '10 PM'],
      ['disco', '9 PM'],
    ],
    past: ['room', 'eclipse', 'aqua'],
  },
  subrosa: {
    id: 'subrosa',
    name: 'Sub Rosa',
    city: 'Mumbai',
    img: 'img/artist-3.jpg',
    pos: '50% 30%',
    tags: 'Afro house · Amapiano · Mumbai',
    bio: 'A Mumbai duo playing Afro house with live percussion.',
    nights: '27',
    fol: '3.3K',
    cities: '5',
    friends: 'Tara and 1 more friend follow',
    next: [],
    past: ['afro', 'aqua', 'gold'],
  },
};
export class Artist extends Screen {
  override state = {
    on: false,
    quiet: false,
    rang: false,
    menu: false,
  };
  override componentWillUnmount() {
    clearTimeout(this._tt);
  }
  ext = (url: Sample, t: Sample) => () => {
    openLink(url);
    this.toast(t);
  };
  renderVals() {
    const p: Sample = this.props;
    const a = A[p.artist] || A.kaveh;
    const s: Sample = {
      ...this.state,
      on: demo.following('artist:' + a.id),
    };
    const inside = !!p.back;
    const loud = s.on && !s.quiet;
    const next = a.next.map(([k, set]: Sample) => ({
      ...N[k],
      set,
      link: !inside && !p.open && k === 'lamp',
      btn: !(!inside && !p.open && k === 'lamp'),
      go: () => {
        if (p.open) return p.open(k);
        if (k === 'lamp' && inside) return p.back();
        demo.go('Event', {
          ev: k,
        });
      },
    }));
    return {
      a,
      inside,
      alone: !inside,
      goBack: p.back,
      fresh: !s.on,
      on: s.on,
      loud: loud ? 'true' : 'false',
      bellC: loud ? '#FF6A33' : '#6A6A6A',
      bellA: s.rang ? 'Artist-ring .6s ease-out' : 'none',
      follow: () => {
        const on = !s.on;
        demo.follow('artist:' + a.id, on);
        this.setState({
          on,
          quiet: false,
          rang: false,
        });
        this.toast(
          on
            ? 'Following ' + a.name + '. We’ll tell you when a night is announced'
            : 'Unfollowed ' + a.name,
        );
      },
      bell: () => {
        const q = !s.quiet;
        this.setState({
          quiet: q,
          rang: !q,
        });
        this.toast(q ? 'Alerts off for ' + a.name : 'Alerts on for ' + a.name);
      },
      insta: this.ext('https://www.instagram.com/', 'Opening Instagram'),
      l_spot: this.ext('https://open.spotify.com/', 'Opening Spotify'),
      l_cloud: this.ext('https://soundcloud.com/', 'Opening SoundCloud'),
      l_yt: this.ext('https://www.youtube.com/', 'Opening YouTube'),
      next,
      hasNext: next.length > 0,
      noNext: next.length === 0,
      emptyLine: 'Follow ' + a.name + ' and you’ll hear the moment a new night is announced.',
      past: a.past.map((k: Sample) => ({
        ov: false,
        ...P[k],
      })),
      menu: s.menu,
      toggleMenu: () =>
        this.setState({
          menu: !s.menu,
        }),
      ...this.shareVals('thec1rcle.app/a/' + a.id),
      toastOn: !!s.toastT,
      toastT: s.toastT || '',
      toastKey: 't' + (s.toastN || 0),
    };
  }
  override render() {
    const v = this.renderVals();
    const {
      a,
      alone,
      bell,
      bellA,
      bellC,
      emptyLine,
      follow,
      fresh,
      goBack,
      hasNext,
      inside,
      insta,
      l_cloud,
      l_spot,
      l_yt,
      loud,
      menu,
      next,
      noNext,
      on,
      openShare,
      past,
      sharing,
      toastKey,
      toastOn,
      toastT,
      toggleMenu,
    } = {
      ...this.props,
      ...v,
    };
    return (
      <Page>
        <Scroll style={{ position: 'absolute', inset: 0 }}>
          <Box
            style={{
              paddingBottom: 44,
            }}
          >
            <Box
              style={{
                position: 'absolute',
                top: 0,
                right: 0,
                left: 0,
                height: 480,
                overflow: 'hidden',
              }}
            >
              <Img
                src={a.img}
                at={a.pos}
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  animation: 'settle 1.1s cubic-bezier(.2,.8,.2,1) both',
                }}
              />
              <Box
                style={{
                  position: 'absolute',
                  inset: 0,
                  background:
                    'linear-gradient(180deg,rgba(0,0,0,.42),rgba(0,0,0,0) 24%,rgba(0,0,0,0) 40%,rgba(0,0,0,.78) 78%,#000)',
                }}
              />
            </Box>
            <Box
              style={{
                position: 'absolute',
                left: 16,
                right: 16,
                top: safeTop(54),
                alignItems: 'center',
                gap: 8,
                zIndex: 6,
                flexDirection: 'row',
              }}
            >
              {alone ? (
                <Tap
                  label="Back"
                  to="Event"
                  back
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
                  <Icon name="back" size={22} />
                </Tap>
              ) : null}
              {inside ? (
                <Tap
                  label="Back"
                  onPress={goBack}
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
                  <Icon name="back" size={22} />
                </Tap>
              ) : null}
              <Box
                style={{
                  flex: 1,
                }}
              />
              <Tap
                label="Share"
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
                <Icon name="share" size={22} />
              </Tap>
              <Tap
                label="More options"
                onPress={toggleMenu}
                expanded={menu}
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
                <Icon name="more" size={22} />
              </Tap>
            </Box>
            {menu ? (
              <>
                <Tap
                  label="Close menu"
                  onPress={toggleMenu}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    zIndex: 8,
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                />
                <Box
                  style={{
                    position: 'absolute',
                    right: 16,
                    top: 106,
                    zIndex: 9,
                    minWidth: 200,
                    backgroundColor: '#1F1F1F',
                    borderRadius: 20,
                    overflow: 'hidden',
                    boxShadow: '0 0 0 1px rgba(255,255,255,.14),0 18px 50px rgba(0,0,0,.6)',
                    transformOrigin: 'calc(100% - 22px) -12px',
                    animation: 'menu .22s cubic-bezier(.2,.9,.3,1.1) both',
                  }}
                >
                  <Tap
                    to="35B"
                    style={{
                      alignItems: 'center',
                      gap: 12,
                      height: 52,
                      paddingHorizontal: 18,
                      flexDirection: 'row',
                      boxSizing: 'content-box',
                    }}
                  >
                    <Icon name="flag" size={21} />
                    <T
                      style={{
                        color: '#fff',
                        fontSize: 16,
                        fontWeight: '600',
                        flexShrink: 1,
                      }}
                    >
                      Report {a.name}
                    </T>
                  </Tap>
                </Box>
              </>
            ) : null}
            <Box
              style={{
                paddingHorizontal: 16,
              }}
            >
              <Box
                style={{
                  height: 446,
                  justifyContent: 'flex-end',
                }}
              >
                <Box
                  style={{
                    alignItems: 'center',
                    gap: 10,
                    flexDirection: 'row',
                  }}
                >
                  <T
                    heading
                    style={{
                      flexShrink: 1,
                      color: '#fff',
                      fontSize: 56,
                      lineHeight: 56,
                      fontWeight: '600',
                      letterSpacing: -1.01,
                    }}
                  >
                    {a.name}
                  </T>
                  <Box
                    label="Verified artist"
                    role="img"
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: '50%',
                      backgroundColor: '#FF4400',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginTop: 6,
                      flexDirection: 'row',
                    }}
                  >
                    <Icon name="check" size={15} color="#000" weight={3} />
                  </Box>
                </Box>
                <T
                  style={{
                    marginTop: 10,
                    color: '#C8C8C8',
                    fontSize: 16,
                    lineHeight: 20.8,
                    fontWeight: '500',
                  }}
                >
                  {a.tags}
                </T>
                <T
                  style={{
                    marginTop: 8,
                    color: '#fff',
                    fontSize: 16,
                    lineHeight: 22.4,
                  }}
                >
                  {a.bio}
                </T>
              </Box>
              <Box
                style={{
                  gap: 30,
                  marginTop: 20,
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
                      fontSize: 20,
                      fontWeight: '600',
                      letterSpacing: -0.16,
                      fontVariant: ['tabular-nums'],
                    }}
                  >
                    {a.nights}
                  </T>
                  <T
                    style={{
                      marginTop: 2,
                      color: '#C8C8C8',
                      fontSize: 14,
                    }}
                  >
                    Nights
                  </T>
                </Box>
                <Box
                  style={{
                    flexShrink: 1,
                  }}
                >
                  <T
                    style={{
                      color: '#fff',
                      fontSize: 20,
                      fontWeight: '600',
                      letterSpacing: -0.16,
                      fontVariant: ['tabular-nums'],
                    }}
                  >
                    {a.fol}
                  </T>
                  <T
                    style={{
                      marginTop: 2,
                      color: '#C8C8C8',
                      fontSize: 14,
                    }}
                  >
                    Followers
                  </T>
                </Box>
                <Box
                  style={{
                    flexShrink: 1,
                  }}
                >
                  <T
                    style={{
                      color: '#fff',
                      fontSize: 20,
                      fontWeight: '600',
                      letterSpacing: -0.16,
                      fontVariant: ['tabular-nums'],
                    }}
                  >
                    {a.cities}
                  </T>
                  <T
                    style={{
                      marginTop: 2,
                      color: '#C8C8C8',
                      fontSize: 14,
                    }}
                  >
                    Cities
                  </T>
                </Box>
              </Box>
              <Box
                style={{
                  gap: 10,
                  marginTop: 20,
                  flexDirection: 'row',
                }}
              >
                {fresh ? (
                  <Tap
                    onPress={follow}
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
                        fontSize: 18,
                        fontWeight: '600',
                        letterSpacing: -0.14,
                      }}
                    >
                      Follow
                    </T>
                  </Tap>
                ) : null}
                {on ? (
                  <>
                    <Tap
                      onPress={follow}
                      on
                      style={{
                        flex: 1,
                        height: 56,
                        borderRadius: 28,
                        backgroundColor: '#1F1F1F',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 10,
                        flexDirection: 'row',
                      }}
                    >
                      <Box
                        style={{
                          animation: 'pop .28s ease-out',
                          flexDirection: 'row',
                        }}
                      >
                        <Icon name="check" size={22} color="#FF4400" />
                      </Box>
                      <T
                        style={{
                          color: '#fff',
                          fontSize: 18,
                          fontWeight: '600',
                          letterSpacing: -0.14,
                          flexShrink: 1,
                        }}
                      >
                        Following
                      </T>
                    </Tap>
                    <Tap
                      label={`Tell me when ${a.name} announces a night`}
                      onPress={bell}
                      on={loud}
                      role="switch"
                      style={{
                        width: 56,
                        height: 56,
                        borderRadius: 28,
                        backgroundColor: '#1F1F1F',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'color .2s',
                        flexDirection: 'row',
                      }}
                    >
                      <Box
                        style={{
                          transformOrigin: '50% 10%',
                          animation: bellA,
                          flexDirection: 'row',
                        }}
                      >
                        <Icon name="bellRing" size={22} color={bellC} />
                      </Box>
                    </Tap>
                  </>
                ) : null}
                <Tap
                  label={`${a.name} on Instagram`}
                  onPress={insta}
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 28,
                    backgroundColor: '#1F1F1F',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexDirection: 'row',
                  }}
                >
                  <Icon name="instagram" size={22} />
                </Tap>
              </Box>
              <Box
                style={{
                  alignItems: 'center',
                  gap: 12,
                  marginTop: 18,
                  flexDirection: 'row',
                }}
              >
                <Box
                  style={{
                    flexDirection: 'row',
                    flexShrink: 1,
                  }}
                >
                  <Img
                    src="img/person-kabir.jpg"
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: '50%',
                      boxShadow: '0 0 0 2px #000',
                      zIndex: 9,
                    }}
                  />
                  <Img
                    src="img/person-tara.jpg"
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: '50%',
                      marginLeft: -10,
                      boxShadow: '0 0 0 2px #000',
                      zIndex: 8,
                    }}
                  />
                  <Img
                    src="img/person-arya.jpg"
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: '50%',
                      marginLeft: -10,
                      boxShadow: '0 0 0 2px #000',
                      zIndex: 7,
                    }}
                  />
                </Box>
                <T
                  style={{
                    flexShrink: 1,
                    color: '#fff',
                    fontSize: 15,
                    lineHeight: 20.3,
                  }}
                >
                  {a.friends}
                </T>
              </Box>
              <T
                heading
                style={{
                  marginTop: 38,
                  color: '#fff',
                  fontSize: 24,
                  lineHeight: 27.6,
                  fontWeight: '600',
                  letterSpacing: -0.29,
                }}
              >
                Listen
              </T>
              <Box style={{ marginTop: 14, flexDirection: 'row', gap: 6 }}>
                <Tap
                  onPress={l_spot}
                  style={{
                    height: 52,
                    flexGrow: 1,
                    paddingHorizontal: 11,
                    borderRadius: 26,
                    backgroundColor: '#1A1A1A',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    flexDirection: 'row',
                  }}
                >
                  <Icon name="spotify" size={18} />
                  <T
                    oneLine
                    style={{
                      color: '#fff',
                      fontSize: 14,
                      fontWeight: '600',
                      flexShrink: 1,
                    }}
                  >
                    Spotify
                  </T>
                </Tap>
                <Tap
                  onPress={l_cloud}
                  style={{
                    height: 52,
                    flexGrow: 1,
                    paddingHorizontal: 11,
                    borderRadius: 26,
                    backgroundColor: '#1A1A1A',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    flexDirection: 'row',
                  }}
                >
                  <Icon name="soundcloud" size={18} />
                  <T
                    oneLine
                    style={{
                      color: '#fff',
                      fontSize: 14,
                      fontWeight: '600',
                      flexShrink: 1,
                    }}
                  >
                    SoundCloud
                  </T>
                </Tap>
                <Tap
                  onPress={l_yt}
                  style={{
                    height: 52,
                    flexGrow: 1,
                    paddingHorizontal: 11,
                    borderRadius: 26,
                    backgroundColor: '#1A1A1A',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    flexDirection: 'row',
                  }}
                >
                  <Icon name="youtube" size={18} />
                  <T
                    oneLine
                    style={{
                      color: '#fff',
                      fontSize: 14,
                      fontWeight: '600',
                      flexShrink: 1,
                    }}
                  >
                    YouTube
                  </T>
                </Tap>
              </Box>
              <T
                heading
                style={{
                  marginTop: 38,
                  color: '#fff',
                  fontSize: 24,
                  lineHeight: 27.6,
                  fontWeight: '600',
                  letterSpacing: -0.29,
                }}
              >
                Next nights
              </T>
              {hasNext ? (
                <Box
                  style={{
                    gap: 12,
                    marginTop: 14,
                  }}
                >
                  {next.map((n: Sample, i: Sample) => (
                    <Box key={i}>
                      {n.btn ? (
                        <Tap
                          label={`${n.name}, ${n.date}, ${n.venue}`}
                          onPress={n.go}
                          style={{
                            alignItems: 'center',
                            gap: 16,
                            backgroundColor: '#1A1A1A',
                            borderRadius: 24,
                            padding: 12,
                            width: '100%',
                            flexDirection: 'row',
                          }}
                        >
                          <Box
                            style={{
                              width: 84,
                              height: 104,
                              borderRadius: 14,
                              overflow: 'hidden',
                              backgroundColor: '#0B0B0B',
                            }}
                          >
                            <Img
                              src={n.img}
                              at="50% 0"
                              style={{
                                position: 'absolute',
                                inset: 0,
                                width: '100%',
                                height: '100%',
                              }}
                            />
                            {n.ov ? (
                              <T
                                quiet
                                style={{
                                  color: '#fff',
                                  textAlign: 'left',
                                  ...lettering(n.ovs),
                                }}
                              >
                                {n.ovT}
                              </T>
                            ) : null}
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
                                fontSize: 20,
                                fontWeight: '600',
                                letterSpacing: -0.2,
                              }}
                            >
                              {n.name}
                            </T>
                            <T
                              style={{
                                marginTop: 4,
                                color: '#C8C8C8',
                                textAlign: 'left',
                                fontSize: 15,
                                lineHeight: 21,
                              }}
                            >
                              {n.date}, plays {n.set}
                            </T>
                            <T
                              style={{
                                color: '#C8C8C8',
                                textAlign: 'left',
                                fontSize: 15,
                                lineHeight: 21,
                              }}
                            >
                              {n.venue}
                            </T>
                            <T
                              style={{
                                marginTop: 6,
                                color: '#FF6A33',
                                textAlign: 'left',
                                fontSize: 15,
                                fontWeight: '600',
                              }}
                            >
                              Get tickets, {n.price}
                            </T>
                          </Box>
                        </Tap>
                      ) : null}
                      {n.link ? (
                        <Tap
                          label={`${n.name}, ${n.date}, ${n.venue}`}
                          to="Event"
                          style={{
                            alignItems: 'center',
                            gap: 16,
                            backgroundColor: '#1A1A1A',
                            borderRadius: 24,
                            padding: 12,
                            flexDirection: 'row',
                          }}
                        >
                          <Box
                            style={{
                              width: 84,
                              height: 104,
                              borderRadius: 14,
                              overflow: 'hidden',
                              backgroundColor: '#0B0B0B',
                            }}
                          >
                            <Img
                              src={n.img}
                              at="50% 0"
                              style={{
                                position: 'absolute',
                                inset: 0,
                                width: '100%',
                                height: '100%',
                              }}
                            />
                            {n.ov ? (
                              <T
                                quiet
                                style={{
                                  color: '#fff',
                                  textAlign: 'left',
                                  ...lettering(n.ovs),
                                }}
                              >
                                {n.ovT}
                              </T>
                            ) : null}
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
                                fontSize: 20,
                                fontWeight: '600',
                                letterSpacing: -0.2,
                              }}
                            >
                              {n.name}
                            </T>
                            <T
                              style={{
                                marginTop: 4,
                                color: '#C8C8C8',
                                textAlign: 'left',
                                fontSize: 15,
                                lineHeight: 21,
                              }}
                            >
                              {n.date}, plays {n.set}
                            </T>
                            <T
                              style={{
                                color: '#C8C8C8',
                                textAlign: 'left',
                                fontSize: 15,
                                lineHeight: 21,
                              }}
                            >
                              {n.venue}
                            </T>
                            <T
                              style={{
                                marginTop: 6,
                                color: '#FF6A33',
                                textAlign: 'left',
                                fontSize: 15,
                                fontWeight: '600',
                              }}
                            >
                              Get tickets, {n.price}
                            </T>
                          </Box>
                        </Tap>
                      ) : null}
                    </Box>
                  ))}
                </Box>
              ) : null}
              {noNext ? (
                <Box
                  style={{
                    height: 200,
                    marginTop: 14,
                  }}
                >
                  <Box
                    quiet
                    fade="linear-gradient(180deg,#000 0,rgba(0,0,0,.35) 60%,transparent 100%)"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      gap: 12,
                    }}
                  >
                    <Box
                      style={{
                        height: 94,
                        borderRadius: 24,
                        boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.1)',
                        alignItems: 'center',
                        gap: 16,
                        paddingHorizontal: 12,
                        flexDirection: 'row',
                        boxSizing: 'content-box',
                      }}
                    >
                      <Box
                        style={{
                          width: 56,
                          height: 70,
                          borderRadius: 12,
                          boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.1)',
                        }}
                      />
                      <Box
                        style={{
                          gap: 10,
                          flexShrink: 1,
                        }}
                      >
                        <Box
                          style={{
                            width: 150,
                            height: 12,
                            borderRadius: 6,
                            backgroundColor: 'rgba(255,255,255,.07)',
                          }}
                        />
                        <Box
                          style={{
                            width: 96,
                            height: 10,
                            borderRadius: 5,
                            backgroundColor: 'rgba(255,255,255,.05)',
                          }}
                        />
                      </Box>
                    </Box>
                    <Box
                      style={{
                        height: 94,
                        borderRadius: 24,
                        boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.1)',
                      }}
                    />
                  </Box>
                  <Box
                    style={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      top: 56,
                    }}
                  >
                    <T
                      style={{
                        color: '#fff',
                        textAlign: 'center',
                        fontSize: 20,
                        fontWeight: '600',
                        letterSpacing: -0.2,
                      }}
                    >
                      No upcoming nights
                    </T>
                    <T
                      style={{
                        marginTop: 6,
                        marginHorizontal: 'auto',
                        maxWidth: 290,
                        color: '#B8B8B8',
                        textAlign: 'center',
                        fontSize: 15,
                        lineHeight: 21,
                      }}
                    >
                      {emptyLine}
                    </T>
                  </Box>
                </Box>
              ) : null}
              <T
                heading
                style={{
                  marginTop: 38,
                  color: '#fff',
                  fontSize: 24,
                  lineHeight: 27.6,
                  fontWeight: '600',
                  letterSpacing: -0.29,
                }}
              >
                Past nights
              </T>
            </Box>
            <Grid
              cols={3}
              style={{
                marginTop: 14,
              }}
            >
              {past.map((p: Sample, i: Sample) => (
                <Box
                  key={i}
                  style={{
                    height: 163,
                    overflow: 'hidden',
                    backgroundColor: '#0B0B0B',
                  }}
                >
                  <Img
                    src={p.img}
                    label={p.alt}
                    at={p.pos}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                    }}
                  />
                  {p.ov ? (
                    <T
                      label={p.alt}
                      style={{
                        color: '#fff',
                        ...lettering(p.ovs),
                      }}
                    >
                      {p.ovT}
                    </T>
                  ) : null}
                </Box>
              ))}
            </Grid>
          </Box>
        </Scroll>
        {sharing ? (
          <ShareSheet
            share={v}
            title={`Share ${a.name}`}
            name={a.name}
            about={`Artist · ${a.city}`}
            img={a.img}
          />
        ) : null}
        {toastOn ? <Toast key={toastKey} text={toastT} /> : null}
      </Page>
    );
  }
}
