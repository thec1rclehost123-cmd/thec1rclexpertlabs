import { demo } from '@/data/demo';
import { Event } from '@/screens/Event';
import { Screen } from '@/screens/Screen';
import { Box, Grid, Icon, Img, Page, T, Tap, lettering, safeTop } from '@/ui';
import { EmptyState } from '@/ui/EmptyState';

import type { Sample } from '@/data/demo';

/** 22 Saved events */
export class Saved extends Screen {
  _keep: Sample;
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
    past: false,
    gone: {},
  };
  _rv0() {
    const ALL = [
      {
        id: 'laser',
        n: 'Laser Church',
        d: 18,
        date: 'Fri, 18 Dec',
        venue: 'Bunker X',
        price: '₹799',
        card: 'img/poster-laser-church.jpg',
        cpos: '50% 60%',
        ch: '100%',
        t: 'Laser\nChurch',
        cs: "font-family:'Jacquard 24';font-size:30cqw;color:#C9FFD3;line-height:.74;text-shadow:0 0 22px #00C94B;top:29cqw",
        go: false,
        stay: true,
      },
      {
        id: 'redroom',
        n: 'Red Room',
        d: 18,
        date: 'Fri, 18 Dec',
        venue: 'Substation',
        price: '₹799',
        card: 'img/poster-red-room.jpg',
        cpos: '50% 0',
        ch: 'auto',
        t: '',
        cs: '',
        go: false,
        stay: true,
      },
      {
        id: 'lamp',
        n: 'Red Lamp',
        d: 19,
        date: 'Sat, 19 Dec',
        venue: 'The Basement',
        price: '₹899',
        card: 'img/poster-red-lamp.jpg',
        cpos: '50% 0',
        ch: '100%',
        t: 'RED LAMP',
        cs: "font-family:'Six Caps';font-size:47cqw;color:#FFE3DB;line-height:1;transform:scaleY(1.12);transform-origin:50% 0;white-space:nowrap;text-shadow:0 0 7px rgba(255,60,60,.8);top:28cqw",
        go: false,
        stay: true,
      },
      {
        id: 'midnight',
        n: 'Midnight Club',
        d: 19,
        date: 'Sat, 19 Dec',
        venue: 'District Club',
        price: '₹699',
        card: 'img/poster-midnight-club-wide.jpg',
        cpos: '50% 0',
        ch: 'auto',
        t: '',
        cs: '',
        go: false,
        stay: true,
      },
      {
        id: 'gold',
        n: 'Gold Rush',
        d: 20,
        date: 'Sun, 20 Dec',
        venue: 'Kila Hall',
        price: 'Guestlist',
        card: 'img/poster-gold-rush.jpg',
        cpos: '50% 50%',
        ch: '100%',
        t: 'Gold\nRush',
        cs: "font-family:'Gravitas One';font-size:25cqw;color:#FFE39A;line-height:.92;top:31cqw",
        go: false,
        stay: true,
      },
      {
        id: 'nosig',
        n: 'No Signal',
        d: 20,
        date: 'Sun, 20 Dec',
        venue: 'Substation',
        price: '₹1,299',
        card: 'img/poster-no-signal.jpg',
        cpos: '50% 0',
        ch: 'auto',
        t: '',
        cs: '',
        go: false,
        stay: true,
      },
      {
        id: 'afro',
        n: 'House of Afro',
        d: 25,
        date: 'Fri, 25 Dec',
        venue: 'The Basement',
        price: '₹599',
        card: 'img/poster-house-of-afro-wide.jpg',
        cpos: '50% 0',
        ch: 'auto',
        t: '',
        cs: '',
        go: false,
        stay: true,
      },
      {
        id: 'eclipse',
        n: 'Eclipse',
        d: 26,
        date: 'Sat, 26 Dec',
        venue: 'Kila Hall',
        price: '₹499',
        card: 'img/poster-eclipse.jpg',
        cpos: '50% 0',
        ch: 'auto',
        t: '',
        cs: '',
        go: false,
        stay: true,
      },
      {
        id: 'aqua',
        n: 'Aqua Sundays',
        d: 27,
        date: 'Sun, 27 Dec',
        venue: 'The Pool Deck',
        price: 'Free',
        card: 'img/poster-aqua-sundays-wide.jpg',
        cpos: '50% 0',
        ch: 'auto',
        t: '',
        cs: '',
        go: false,
        stay: true,
      },
      {
        id: 'disco',
        n: 'Disco Inferno',
        d: 31,
        date: 'Thu, 31 Dec',
        venue: 'Glasshouse',
        price: '₹1,999',
        card: 'img/poster-disco-inferno.jpg',
        cpos: '30% 0',
        ch: '100%',
        t: 'DISCO\nINFERNO',
        cs: "font-family:'Monoton';font-size:16cqw;color:#FFC2EC;line-height:1.05;text-shadow:0 0 9px #FF3FB4;top:36cqw",
        go: false,
        stay: true,
      },
      {
        id: 'neon',
        n: 'Neon District',
        d: 31,
        date: 'Thu, 31 Dec',
        venue: 'District Club',
        price: '₹1,999',
        card: 'img/poster-neon-district.jpg',
        cpos: '50% 0',
        ch: 'auto',
        t: '',
        cs: '',
        go: false,
        stay: true,
      },
    ];
    const KEEP = this._keep || (this._keep = demo.saved());
    const SOON = ALL.filter((e) => e.d <= 20 && KEEP.includes(e.id));
    const LATER = ALL.filter((e) => e.d > 20 && KEEP.includes(e.id));
    const PAST = [
      {
        n: 'Night School',
        date: 'Fri, 20 Nov',
        venue: 'The Basement',
        card: 'img/poster-night-school.jpg',
        cpos: '40% 40%',
        ch: '100%',
        t: 'NIGHT\nSCHOOL',
        cs: "font-family:'Rampart One';font-size:20.7cqw;line-height:1;color:#E6FF4F;top:34cqw",
      },
      {
        n: 'Eclipse',
        date: 'Sat, 7 Nov',
        venue: 'Kila Hall',
        card: 'img/poster-eclipse.jpg',
        cpos: '50% 0',
        ch: 'auto',
        t: '',
        cs: '',
      },
    ];
    const { past, gone }: Sample = this.state;
    const wire = (e: Sample, k: Sample) => ({
      ...e,
      dl: Math.min(k, 6) * 70 + 'ms',
      kept: !gone[e.id],
      gone: !!gone[e.id],
      off: 'Remove ' + e.n + ' from saved',
      undo: 'Save ' + e.n + ' again',
      tog: () => {
        demo.save(e.id, !!gone[e.id]);
        this.setState({
          gone: {
            ...gone,
            [e.id]: !gone[e.id],
          },
        });
      },
    });
    const em = !!this.props.empty || (!past && !SOON.length && !LATER.length);
    return {
      showU: !past && !em,
      showP: past && !em,
      emptyU: !past && em,
      emptyP: past && em,
      isU: !past,
      isP: past,
      thumb: past ? 100 : 0,
      cu: past ? '#C8C8C8' : '#000',
      cp: past ? '#000' : '#C8C8C8',
      goU: () =>
        this.setState({
          past: false,
        }),
      goP: () =>
        this.setState({
          past: true,
        }),
      soon: SOON.map(wire),
      later: LATER.map((e, k) => wire(e, k + 2)),
      past: PAST,
    };
  }
  override render() {
    const {
      cp,
      cu,
      emptyP,
      emptyU,
      evBack,
      evId,
      evOn,
      goP,
      goU,
      isP,
      isU,
      later,
      openEv,
      past,
      showP,
      showU,
      soon,
      thumb,
    }: Sample = {
      ...this.props,
      ...this.renderVals(),
    };
    return (
      <Page
        scroll
        pinned={
          evOn ? (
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
          ) : null
        }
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
          <Tap
            label="Back to Explore"
            to="Explore"
            back
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'rgba(255,255,255,.12)',
              flexDirection: 'row',
            }}
          >
            <Icon name="back" size={22} />
          </Tap>
          <Box
            style={{
              padding: 3,
              borderRadius: 25,
              backgroundColor: 'rgba(255,255,255,.1)',
              boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.12)',
              flexDirection: 'row',
              flexShrink: 1,
            }}
          >
            <Box
              quiet
              style={{
                position: 'absolute',
                left: 3,
                top: 3,
                width: 100,
                height: 44,
                borderRadius: 22,
                backgroundColor: '#fff',
                transform: `translateX(${thumb}px)`,
                transition: 'transform .34s cubic-bezier(.2,.9,.25,1)',
              }}
            />
            <Tap
              onPress={goU}
              on={isU}
              style={{
                width: 100,
                height: 44,
                borderRadius: 22,
                transition: 'color .25s',
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <T
                style={{
                  color: cu,
                  fontSize: 15,
                  fontWeight: '600',
                  letterSpacing: -0.06,
                }}
              >
                Upcoming
              </T>
            </Tap>
            <Tap
              onPress={goP}
              on={isP}
              style={{
                width: 100,
                height: 44,
                borderRadius: 22,
                transition: 'color .25s',
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <T
                style={{
                  color: cp,
                  fontSize: 15,
                  fontWeight: '600',
                  letterSpacing: -0.06,
                }}
              >
                Past
              </T>
            </Tap>
          </Box>
          <Tap
            label="Open the map"
            to="Map"
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'rgba(255,255,255,.12)',
              flexDirection: 'row',
            }}
          >
            <Icon name="map" size={22} />
          </Tap>
        </Box>
        {showU ? (
          <Box
            style={{
              paddingTop: 26,
              paddingHorizontal: 16,
              paddingBottom: 44,
              gap: 30,
            }}
          >
            <Box>
              <Box
                style={{
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  minHeight: 44,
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
              </Box>
              <Grid
                cols={2}
                gap={10}
                style={{
                  marginTop: 10,
                }}
              >
                {soon.map((e: Sample, i: Sample) => (
                  <Box
                    key={i}
                    style={{
                      animation: `rise2 .5s cubic-bezier(.2,.8,.2,1) ${e.dl} backwards`,
                    }}
                  >
                    {e.go ? (
                      <Tap
                        to="Event"
                        style={{
                          height: 236,
                          borderRadius: 24,
                          overflow: 'hidden',
                          backgroundColor: '#0B0B0B',
                        }}
                      >
                        <Box
                          measure
                          style={{
                            position: 'absolute',
                            inset: 0,
                          }}
                        >
                          <Img
                            src={e.card}
                            at={e.cpos}
                            style={{
                              position: 'absolute',
                              left: 0,
                              top: 0,
                              width: '100%',
                              height: e.ch,
                            }}
                          />
                          {e.t ? (
                            <T
                              quiet
                              style={{
                                position: 'absolute',
                                left: 0,
                                right: 0,
                                color: '#fff',
                                textAlign: 'center',
                                ...lettering(e.cs),
                              }}
                            >
                              {e.t}
                            </T>
                          ) : null}
                        </Box>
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
                            {e.date}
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
                            {e.n}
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
                            {e.venue}, Pune
                          </T>
                          <T
                            style={{
                              marginTop: 6,
                              color: '#FF4400',
                              fontSize: 16,
                              fontWeight: '600',
                            }}
                          >
                            {e.price}
                          </T>
                        </Box>
                      </Tap>
                    ) : null}
                    {e.stay ? (
                      <Box
                        style={{
                          height: 236,
                          borderRadius: 24,
                          overflow: 'hidden',
                          backgroundColor: '#0B0B0B',
                        }}
                      >
                        <Box
                          measure
                          style={{
                            position: 'absolute',
                            inset: 0,
                          }}
                        >
                          <Img
                            src={e.card}
                            at={e.cpos}
                            style={{
                              position: 'absolute',
                              left: 0,
                              top: 0,
                              width: '100%',
                              height: e.ch,
                            }}
                          />
                          {e.t ? (
                            <T
                              quiet
                              style={{
                                position: 'absolute',
                                left: 0,
                                right: 0,
                                color: '#fff',
                                textAlign: 'center',
                                ...lettering(e.cs),
                              }}
                            >
                              {e.t}
                            </T>
                          ) : null}
                        </Box>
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
                            {e.date}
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
                            {e.n}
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
                            {e.venue}, Pune
                          </T>
                          <T
                            style={{
                              marginTop: 6,
                              color: '#FF4400',
                              fontSize: 16,
                              fontWeight: '600',
                            }}
                          >
                            {e.price}
                          </T>
                        </Box>
                        <Tap
                          label={`Open ${e.n}`}
                          onPress={() => openEv(e.id)}
                          style={{
                            position: 'absolute',
                            inset: 0,
                            zIndex: 3,
                            borderRadius: 'inherit',
                            justifyContent: 'center',
                            alignItems: 'center',
                          }}
                        />
                      </Box>
                    ) : null}
                    {e.kept ? (
                      <Tap
                        label={e.off}
                        onPress={e.tog}
                        style={{
                          zIndex: 4,
                          position: 'absolute',
                          right: 5,
                          top: 8,
                          width: 44,
                          height: 44,
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexDirection: 'row',
                        }}
                      >
                        <Box
                          style={{
                            width: 36,
                            height: 36,
                            borderRadius: '50%',
                            backgroundColor: '#0B0B0B',
                            alignItems: 'center',
                            justifyContent: 'center',
                            animation: 'pop3 .5s ease-out',
                            flexDirection: 'row',
                          }}
                        >
                          <Icon name="heart" size={19} color="#FF4400" fill="#FF4400" />
                        </Box>
                      </Tap>
                    ) : null}
                    {e.gone ? (
                      <Box
                        style={{
                          position: 'absolute',
                          inset: 0,
                          zIndex: 4,
                          borderRadius: 24,
                          backgroundColor: 'rgba(0,0,0,.74)',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 14,
                        }}
                      >
                        <T
                          style={{
                            color: '#fff',
                            fontSize: 16,
                            fontWeight: '600',
                          }}
                        >
                          Removed
                        </T>
                        <Tap
                          label={e.undo}
                          onPress={e.tog}
                          style={{
                            zIndex: 4,
                            height: 44,
                            paddingHorizontal: 22,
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
                            Undo
                          </T>
                        </Tap>
                      </Box>
                    ) : null}
                  </Box>
                ))}
              </Grid>
            </Box>
            <Box>
              <Box
                style={{
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  minHeight: 44,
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
                    Later{' '}
                    <T
                      style={{
                        color: '#FF4400',
                      }}
                    >
                      on
                    </T>
                  </T>
                </Box>
              </Box>
              <Grid
                cols={2}
                gap={10}
                style={{
                  marginTop: 10,
                }}
              >
                {later.map((e: Sample, i: Sample) => (
                  <Box
                    key={i}
                    style={{
                      animation: `rise2 .5s cubic-bezier(.2,.8,.2,1) ${e.dl} backwards`,
                    }}
                  >
                    {e.go ? (
                      <Tap
                        to="Event"
                        style={{
                          height: 236,
                          borderRadius: 24,
                          overflow: 'hidden',
                          backgroundColor: '#0B0B0B',
                        }}
                      >
                        <Box
                          measure
                          style={{
                            position: 'absolute',
                            inset: 0,
                          }}
                        >
                          <Img
                            src={e.card}
                            at={e.cpos}
                            style={{
                              position: 'absolute',
                              left: 0,
                              top: 0,
                              width: '100%',
                              height: e.ch,
                            }}
                          />
                          {e.t ? (
                            <T
                              quiet
                              style={{
                                position: 'absolute',
                                left: 0,
                                right: 0,
                                color: '#fff',
                                textAlign: 'center',
                                ...lettering(e.cs),
                              }}
                            >
                              {e.t}
                            </T>
                          ) : null}
                        </Box>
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
                            {e.date}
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
                            {e.n}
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
                            {e.venue}, Pune
                          </T>
                          <T
                            style={{
                              marginTop: 6,
                              color: '#FF4400',
                              fontSize: 16,
                              fontWeight: '600',
                            }}
                          >
                            {e.price}
                          </T>
                        </Box>
                      </Tap>
                    ) : null}
                    {e.stay ? (
                      <Box
                        style={{
                          height: 236,
                          borderRadius: 24,
                          overflow: 'hidden',
                          backgroundColor: '#0B0B0B',
                        }}
                      >
                        <Box
                          measure
                          style={{
                            position: 'absolute',
                            inset: 0,
                          }}
                        >
                          <Img
                            src={e.card}
                            at={e.cpos}
                            style={{
                              position: 'absolute',
                              left: 0,
                              top: 0,
                              width: '100%',
                              height: e.ch,
                            }}
                          />
                          {e.t ? (
                            <T
                              quiet
                              style={{
                                position: 'absolute',
                                left: 0,
                                right: 0,
                                color: '#fff',
                                textAlign: 'center',
                                ...lettering(e.cs),
                              }}
                            >
                              {e.t}
                            </T>
                          ) : null}
                        </Box>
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
                            {e.date}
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
                            {e.n}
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
                            {e.venue}, Pune
                          </T>
                          <T
                            style={{
                              marginTop: 6,
                              color: '#FF4400',
                              fontSize: 16,
                              fontWeight: '600',
                            }}
                          >
                            {e.price}
                          </T>
                        </Box>
                        <Tap
                          label={`Open ${e.n}`}
                          onPress={() => openEv(e.id)}
                          style={{
                            position: 'absolute',
                            inset: 0,
                            zIndex: 3,
                            borderRadius: 'inherit',
                            justifyContent: 'center',
                            alignItems: 'center',
                          }}
                        />
                      </Box>
                    ) : null}
                    {e.kept ? (
                      <Tap
                        label={e.off}
                        onPress={e.tog}
                        style={{
                          zIndex: 4,
                          position: 'absolute',
                          right: 5,
                          top: 8,
                          width: 44,
                          height: 44,
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexDirection: 'row',
                        }}
                      >
                        <Box
                          style={{
                            width: 36,
                            height: 36,
                            borderRadius: '50%',
                            backgroundColor: '#0B0B0B',
                            alignItems: 'center',
                            justifyContent: 'center',
                            animation: 'pop3 .5s ease-out',
                            flexDirection: 'row',
                          }}
                        >
                          <Icon name="heart" size={19} color="#FF4400" fill="#FF4400" />
                        </Box>
                      </Tap>
                    ) : null}
                    {e.gone ? (
                      <Box
                        style={{
                          position: 'absolute',
                          inset: 0,
                          zIndex: 4,
                          borderRadius: 24,
                          backgroundColor: 'rgba(0,0,0,.74)',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 14,
                        }}
                      >
                        <T
                          style={{
                            color: '#fff',
                            fontSize: 16,
                            fontWeight: '600',
                          }}
                        >
                          Removed
                        </T>
                        <Tap
                          label={e.undo}
                          onPress={e.tog}
                          style={{
                            zIndex: 4,
                            height: 44,
                            paddingHorizontal: 22,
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
                            Undo
                          </T>
                        </Tap>
                      </Box>
                    ) : null}
                  </Box>
                ))}
              </Grid>
            </Box>
          </Box>
        ) : null}
        {emptyU ? (
          <Box
            style={{
              paddingTop: 16,
            }}
          >
            <EmptyState
              kind="saved"
              head="No saved events"
              text="Tap the heart on any event to keep it here for later."
              cta="Browse events"
              href="Explore"
              open={openEv}
            />
          </Box>
        ) : null}
        {emptyP ? (
          <Box
            style={{
              paddingTop: 120,
              paddingHorizontal: 28,
              animation: 'rise2 .45s cubic-bezier(.2,.8,.2,1) backwards',
            }}
          >
            <Box
              quiet
              style={{
                width: 76,
                height: 76,
                borderRadius: 38,
                backgroundColor: 'rgba(255,255,255,.08)',
                alignItems: 'center',
                justifyContent: 'center',
                marginHorizontal: 'auto',
                flexDirection: 'row',
              }}
            >
              <Icon name="clock" size={34} color="#FF4400" weight={1.6} />
            </Box>
            <T
              heading
              style={{
                marginTop: 20,
                color: '#fff',
                textAlign: 'center',
                fontSize: 28,
                lineHeight: 31.4,
                fontWeight: '600',
                letterSpacing: -0.39,
              }}
            >
              No past saves
            </T>
            <T
              style={{
                marginTop: 10,
                color: '#C8C8C8',
                textAlign: 'center',
                fontSize: 17,
                lineHeight: 24.7,
              }}
            >
              Saved events you didn’t go to end up here.
            </T>
          </Box>
        ) : null}
        {showP ? (
          <Box
            style={{
              paddingTop: 26,
              paddingHorizontal: 16,
              paddingBottom: 44,
            }}
          >
            <Box>
              <Box
                style={{
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  minHeight: 44,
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
                    Nights you{' '}
                    <T
                      style={{
                        color: '#FF4400',
                      }}
                    >
                      missed
                    </T>
                  </T>
                </Box>
              </Box>
              <Grid
                cols={2}
                gap={10}
                style={{
                  marginTop: 10,
                }}
              >
                {past.map((e: Sample, i: Sample) => (
                  <Box
                    key={i}
                    style={{
                      height: 236,
                      borderRadius: 24,
                      overflow: 'hidden',
                      backgroundColor: '#0B0B0B',
                    }}
                  >
                    <Box
                      measure
                      style={{
                        position: 'absolute',
                        inset: 0,
                        filter: 'grayscale(1) brightness(.8)',
                      }}
                    >
                      <Img
                        src={e.card}
                        at={e.cpos}
                        style={{
                          position: 'absolute',
                          left: 0,
                          top: 0,
                          width: '100%',
                          height: e.ch,
                        }}
                      />
                      {e.t ? (
                        <T
                          quiet
                          style={{
                            position: 'absolute',
                            left: 0,
                            right: 0,
                            color: '#fff',
                            textAlign: 'center',
                            ...lettering(e.cs),
                          }}
                        >
                          {e.t}
                        </T>
                      ) : null}
                    </Box>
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
                        {e.date}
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
                        {e.n}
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
                        {e.venue}, Pune
                      </T>
                      <T
                        style={{
                          marginTop: 7,
                          color: '#C8C8C8',
                          fontSize: 15,
                          fontWeight: '600',
                        }}
                      >
                        Ended
                      </T>
                    </Box>
                  </Box>
                ))}
              </Grid>
            </Box>
          </Box>
        ) : null}
      </Page>
    );
  }
}
